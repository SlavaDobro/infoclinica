/**
 * Только для локальной разработки. Прокси к демо-серверу Инфоклиники.
 *
 * Зачем: демо отдаёт куки SameSite=Lax, и в iframe на чужом домене браузер их
 * не передаёт. Через прокси сайт (localhost:9005) и ЛК (localhost:9006)
 * оказываются на одном домене, как на проде: клиника.ru и lk.клиника.ru.
 * Ещё прокси повторяет запрос, если связь с .ru нестабильна.
 */
import http from 'node:http';
import https from 'node:https';
import tls from 'node:tls';

const TARGET = new URL(process.env.IC_TARGET ?? 'https://demo.infoclinica.ru');
const PORT = 9006;
const LOCAL = `http://localhost:${PORT}`;

/** Статика виджета весит около 6 МБ, держим её в памяти */
const cache = new Map();
const isStatic = (req) => req.method === 'GET' && /^\/(assets|customer-assets)\//.test(req.url);

// Связь с .ru может терять большую часть подключений. Открываем сразу
// несколько и берём первое, которое установилось.
class RacingAgent extends https.Agent {
  createConnection(options, callback) {
    const sockets = new Set();
    let settled = false;
    let rounds = 0;
    const finish = (error, socket) => {
      if (settled) return;
      settled = true;
      clearInterval(timer);
      for (const other of sockets) if (other !== socket) other.destroy();
      callback(error, socket);
    };
    const launch = () => {
      rounds += 1;
      if (rounds > 12) {
        finish(new Error('сервер Инфоклиники не отвечает'));
        return;
      }
      for (let i = 0; i < 5; i++) {
        const socket = tls.connect({ ...options, servername: TARGET.hostname, host: TARGET.hostname, port: 443 });
        sockets.add(socket);
        const drop = () => sockets.delete(socket);
        socket.once('error', drop);
        socket.once('secureConnect', () => {
          if (settled) {
            socket.destroy();
            return;
          }
          socket.off('error', drop);
          finish(null, socket);
        });
      }
    };
    const timer = setInterval(launch, 2500);
    launch();
  }
}

const agent = new RacingAgent({ keepAlive: true, maxSockets: 8, timeout: 60_000 });

function send(options, body, retry = true) {
  return new Promise((resolve, reject) => {
    const req = https.request({ ...options, agent }, resolve);
    req.on('error', (error) => {
      // Записи пациентов не повторяем, чтобы не создать дубль
      const safe = options.method === 'GET' || options.method === 'OPTIONS' || options.path === '/embedded';
      if (retry && safe) resolve(send(options, body, false));
      else reject(error);
    });
    req.end(body);
  });
}

http
  .createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);

    // _dc в адресе меняется при каждой загрузке, поэтому в ключ не входит
    const key = req.url.split('?')[0];
    const hit = isStatic(req) && cache.get(key);
    if (hit) {
      res.writeHead(200, hit.headers);
      res.end(hit.body);
      return;
    }

    const headers = { ...req.headers, host: TARGET.host, 'accept-encoding': 'identity' };
    delete headers.connection;
    delete headers['if-none-match'];
    delete headers['if-modified-since'];
    if (headers.origin === LOCAL) headers.origin = TARGET.origin;
    if (headers.referer?.startsWith(LOCAL)) headers.referer = headers.referer.replace(LOCAL, TARGET.origin);

    try {
      const upstream = await send(
        { hostname: TARGET.hostname, port: 443, path: req.url, method: req.method, headers },
        Buffer.concat(chunks),
      );
      const out = { ...upstream.headers };
      delete out['strict-transport-security'];
      if (out.location) out.location = out.location.replace(TARGET.origin, LOCAL);
      if (out['set-cookie']) out['set-cookie'] = out['set-cookie'].map((c) => c.replace(/; ?Domain=[^;]+/i, ''));

      const type = out['content-type'] ?? '';
      if (!/html|javascript|css|json/.test(type)) {
        res.writeHead(upstream.statusCode, out);
        upstream.pipe(res);
        return;
      }
      const parts = [];
      for await (const chunk of upstream) parts.push(chunk);
      const body = Buffer.concat(parts).toString('utf8').replaceAll(TARGET.origin, LOCAL);
      delete out['transfer-encoding'];
      out['content-length'] = Buffer.byteLength(body);
      if (isStatic(req) && upstream.statusCode === 200) cache.set(key, { headers: out, body });
      res.writeHead(upstream.statusCode, out);
      res.end(body);
    } catch (error) {
      console.error(req.method, req.url.split('?')[0], error.message);
      if (!res.headersSent) res.writeHead(502);
      res.end();
    }
  })
  .listen(PORT, '127.0.0.1', () => console.log(`Инфоклиника: ${LOCAL} -> ${TARGET.origin}`));
