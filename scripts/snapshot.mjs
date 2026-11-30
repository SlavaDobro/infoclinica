/**
 * Снимок открытых данных портала: клиники, отделения, врачи, цены, акции, вопросы, фотографии.
 * Нужен, пока сайт работает без подключения к серверу Инфоклиники.
 *
 *   npm run proxy        (в другом терминале)
 *   node scripts/snapshot.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const API = process.env.IC_API ?? 'http://localhost:9006';
const OUT = new URL('../src/portal/data/', import.meta.url);
const IMG = new URL('../public/media/', import.meta.url);

async function load(path, attempt = 1) {
  try {
    const response = await fetch(API + path);
    const body = await response.json();
    if (!body.success) throw new Error(body.data);
    return body.data;
  } catch (error) {
    if (attempt < 4) return load(path, attempt + 1);
    throw new Error(`${path}: ${error.message}`);
  }
}

/** Текст из редактора портала: оставляем только абзацы, без чужих стилей */
const text = (value) =>
  (value ?? '')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<\s*(br|\/p|\/div|\/li|\/h\d)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&[a-z]+;|&#\d+;/g, ' ')
    .replace(/[ \t ​]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();

const media = new Set();
const pic = (id) => {
  if (id) media.add(id);
  return id ?? null;
};

const filials = (await load('/api/reservation/filials?all=true')).map((f) => ({
  key: `${f.id}-${f.cashId ?? 0}`,
  id: f.id,
  cashId: f.cashId ?? null,
  name: f.name,
  address: f.address ?? '',
  phone: f.phone ?? '',
  email: f.email ?? '',
  hours: f.workHours ?? '',
  lat: f.latitude ?? null,
  lon: f.longitude ?? null,
  media: pic(f.mediaId),
}));
for (const f of filials) {
  const info = f.media ? await load(`/media/${f.media}`).catch(() => null) : null;
  f.about = text(info?.attributes?.description);
}

const departments = (await load('/specialists/departments')).map((d) => ({
  id: d.id,
  name: d.name,
  group: d.groupName ?? '',
  media: pic(d.mediaId),
  doctors: d.doctCount ?? 0,
  online: d.onlineMode === 1,
  note: text(d.checkData?.text),
  badge: d.checkData?.label?.[0] ?? '',
  closed: /запрещена/i.test(d.checkData?.text ?? ''),
}));

const raw = await load('/specialists/doctors?firstrow=1&lastrow=500');
const online = new Set((await load('/api/reservation/doctors?f=1&onlineMode=1')).map((d) => d.dcode));
const doctors = new Map();
for (const d of raw) {
  const doctor = doctors.get(d.dcode) ?? {
    dcode: d.dcode,
    name: d.name.replace(/\s+/g, ' ').trim(),
    media: pic(d.mediaId),
    about: text(d.comment),
    online: online.has(d.dcode) || d.onlineMode === 1,
    rating: d.rateInfo?.rateValue ?? null,
    marks: d.rateInfo?.markNumber ?? 0,
    places: [],
  };
  doctor.places.push({
    department: d.departmentId,
    departmentName: d.departmentName,
    filial: `${d.filialId}-${d.cashId ?? 0}`,
    price: d.priceInfo?.price ?? null,
    service: d.priceInfo?.schname ?? '',
    badge: d.checkData?.label?.[0] ?? '',
    note: text(d.checkData?.text),
  });
  doctors.set(d.dcode, doctor);
}

const priceDepartments = (await load('/pricelist/departments')).filter((d) => !/тест|запрещ/i.test(d.name));
const prices = [];
for (const d of priceDepartments) {
  const list = await load(`/pricelist/list?depnum=${d.id}&firstrow=1&lastrow=100`).catch(() => []);
  const seen = new Set();
  const services = list
    .map((s) => ({ id: s.priceInfo?.schid ?? 0, code: s.kodoper ?? '', name: s.schname?.trim() ?? '', price: s.priceInfo?.price ?? null }))
    .filter((s) => s.name && !seen.has(s.name) && seen.add(s.name));
  if (services.length) prices.push({ id: d.id, name: d.name, media: pic(d.mediaId), services });
}

const offers = (await load('/offers?json=1')).map((o, i) => ({ ...o, _i: i }));
const faq = (await load('/faqs')).children.map((group) => ({
  title: group.text,
  items: group.children.map((q) => ({ q: q.text, a: text(q.answer) })),
}));

const cleanOffers = offers.map((o) => ({
  id: o.priceInfo?.schid ?? o._i + 1,
  title: o.schname?.trim() ?? '',
  text: /^https?:/.test(o.comment ?? '') ? '' : text(o.comment),
  about: text(o.description ?? o.schname_alt),
  price: o.priceInfo?.price || null,
  department: o.specname?.replace(/^\d+\s*/, '') ?? '',
  media: pic(o.mediaId),
}));

await mkdir(OUT, { recursive: true });
await mkdir(IMG, { recursive: true });
const got = [];
for (const id of media) {
  try {
    const response = await fetch(`${API}/customer-assets/media/${id}/medium`);
    const type = response.headers.get('content-type') ?? '';
    if (!response.ok || !/image/.test(type)) continue;
    const buffer = Buffer.from(await response.arrayBuffer());
    if (/svg/.test(type)) continue;
    await sharp(buffer).resize(800, 800, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(fileURLToPath(new URL(`${id}.webp`, IMG)));
    got.push(id);
  } catch (error) {
    console.error(id, error.message);
  }
}
const has = new Set(got);
const strip = (list) => list.forEach((item) => item.media && !has.has(item.media) && (item.media = null));
strip(filials); strip(departments); strip([...doctors.values()]); strip(prices); strip(cleanOffers);

const save = (name, value) => writeFile(new URL(`${name}.json`, OUT), JSON.stringify(value, null, 1) + '\n');
await Promise.all([save('filials', filials), save('departments', departments), save('doctors', [...doctors.values()]), save('prices', prices), save('offers', cleanOffers), save('faq', faq)]);
console.log({ filials: filials.length, departments: departments.length, doctors: doctors.size, prices: prices.length, services: prices.reduce((n, d) => n + d.services.length, 0), offers: cleanOffers.length, images: got.length, of: media.size });
