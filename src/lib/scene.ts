import * as THREE from 'three';
import { studies, type Study } from '../data/studies';
import { url } from './url';

/**
 * Сцена «срез»: прозрачное тело с органами, из которого вынимается УЗ-снимок.
 * Тело: MakeHuman (CC0). Снимки хранятся в координатах луча: u поперёк, v вглубь.
 */

const ACCENT = new THREE.Color('#2f66dc');
const SKY = new THREE.Color('#8fb6ff');
const BONE = new THREE.Color('#e9f1ff');

/** Цвет органа, когда он выбран */
const TINT: Record<string, string> = {
  liver: '#a83a40',
  gallbladder: '#4f9a58',
  stomach: '#dd8a78',
  pancreas: '#e2b078',
  spleen: '#84466f',
  kidneys: '#b4473c',
  bladder: '#e6b54e',
  uterus: '#d56a86',
  heart: '#b92f3a',
  thyroid: '#c9573f',
  trachea: '#a9cbe0',
  carotids: '#d0303a',
  aorta: '#d0303a',
  jugular: '#4470c4',
  venacava: '#4470c4',
  breasts: '#eeb4bc',
  ducts: '#c9566c',
};

/** Сосуды уходят за край снимаемой области и растворяются, а не обрываются */
const VESSELS = new Set(['carotids', 'jugular', 'aorta', 'venacava']);

/** Где часть растворяется по высоте, когда выбрана: снизу от и до, сверху от и до */
type Fade = [number, number, number, number];
const FADE: Record<string, Fade> = {
  trachea: [-0.5, 0.15, 6.1, 6.38],
  aorta: [-0.5, 0.15, 2.3, 2.75],
  venacava: [-0.5, 0.15, 2.3, 2.75],
  carotids: [4.3, 4.8, 6.45, 6.9],
  jugular: [4.3, 4.8, 6.45, 6.9],
};
const WHOLE: Fade = [-0.5, 0.15, 6.45, 6.9];
/** У сердца видны только дуга аорты и полая вена */
const HEART_FADE: Fade = [3.4, 3.6, 4.55, 4.86];

/** Какие органы светятся, куда смотрит камера: точка, расстояние, поворот */
const VIEW: Record<string, { organs: string[]; target: [number, number, number]; distance: number; yaw: number; from: [number, number, number] }> = {
  abdomen: { organs: ['liver', 'gallbladder', 'stomach', 'pancreas', 'spleen'], target: [0, 2.7, 0.2], distance: 13, yaw: 0.22, from: [-0.45, 2.45, 0.95] },
  thyroid: { organs: ['thyroid', 'trachea'], target: [0, 5.6, 0.2], distance: 9.5, yaw: 0.24, from: [0, 5.85, 0.62] },
  kidneys: { organs: ['kidneys', 'bladder', 'aorta', 'venacava'], target: [0, 1.8, 0], distance: 13, yaw: -0.3, from: [-0.56, 1.94, 0.15] },
  heart: { organs: ['heart', 'carotids', 'jugular'], target: [0.1, 3.9, 0.2], distance: 11, yaw: 0.28, from: [0.25, 3.75, 0.9] },
  neck: { organs: ['carotids', 'jugular'], target: [0.1, 5.7, 0.1], distance: 10, yaw: 0.45, from: [0.28, 6.2, 0.3] },
  pelvis: { organs: ['uterus', 'bladder'], target: [0, 1.0, 0.1], distance: 11.5, yaw: 0.3, from: [0, 0.9, 0.5] },
  breast: { organs: ['breasts', 'ducts'], target: [0, 3.95, 0.4], distance: 11.5, yaw: 0.35, from: [0.84, 4.0, 1.3] },
};

interface Part {
  name: string;
  verts: number;
  indices: number;
  pos: number;
  nor: number;
  idx: number;
  lo: number[];
  hi: number[];
}

async function loadAnatomy(): Promise<Map<string, THREE.BufferGeometry>> {
  const response = await fetch(url('/scene/anatomy.bin'));
  if (!response.ok || !response.body) throw new Error('Модель не загрузилась');
  const bytes = new Uint8Array(await response.arrayBuffer());
  // Сервер может распаковать gzip сам, поэтому смотрим на подпись файла
  const zipped = bytes[0] === 0x1f && bytes[1] === 0x8b;
  const raw = zipped
    ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : bytes.buffer;

  const headLength = new DataView(raw).getUint32(0, true);
  const parts: Part[] = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, headLength)));
  const base = 4 + headLength;
  const out = new Map<string, THREE.BufferGeometry>();
  for (const part of parts) {
    const q = new Uint16Array(raw, base + part.pos, part.verts * 3);
    const position = new Float32Array(part.verts * 3);
    for (let i = 0; i < position.length; i++) {
      const k = i % 3;
      position[i] = part.lo[k] + (q[i] / 65535) * (part.hi[k] - part.lo[k]);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    // x, y, z нормали и затенение в четвёртом байте
    geometry.setAttribute('aNorm', new THREE.BufferAttribute(new Int8Array(raw, base + part.nor, part.verts * 4), 4, true));
    geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(raw, base + part.idx, part.indices), 1));
    geometry.computeBoundingSphere();
    out.set(part.name, geometry);
  }
  return out;
}

const shellVertex = /* glsl */ `
  attribute vec4 aNorm;
  varying vec3 vNormal; varying vec3 vView; varying vec3 vPos; varying float vShade;
  void main() {
    vPos = position;
    vShade = aNorm.w;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * aNorm.xyz);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;

/** Стекло: плотнее по контуру, растворяется к рукам и бёдрам */
const bodyFragment = /* glsl */ `
  uniform vec3 uRim; uniform vec3 uFill; uniform float uPower; uniform float uGain; uniform float uBase;
  varying vec3 vNormal; varying vec3 vView; varying vec3 vPos;
  void main() {
    float f = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), uPower);
    float fade = smoothstep(-2.4, -0.2, vPos.y) * (1.0 - smoothstep(1.75, 2.75, abs(vPos.x)));
    gl_FragColor = vec4(mix(uFill, uRim, f), (uBase + f * uGain) * fade);
    #include <colorspace_fragment>
  }`;

/** Невыбранный орган: едва заметный силуэт */
const ghostFragment = /* glsl */ `
  uniform vec3 uIdle; uniform float uOn;
  varying vec3 vNormal; varying vec3 vView; varying vec3 vPos; varying float vShade;
  void main() {
    vec3 n = normalize(vNormal);
    float rim = pow(1.0 - max(dot(n, normalize(vView)), 0.0), 3.0);
    float wrap = clamp((dot(n, normalize(vec3(-0.5, 0.72, 0.62))) + 0.35) / 1.35, 0.0, 1.0);
    float ends = (1.0 - smoothstep(6.45, 6.9, vPos.y)) * smoothstep(-0.5, 0.15, vPos.y);
    float alpha = (0.07 + rim * 0.34) * ends * (1.0 - uOn);
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(mix(uIdle, vec3(1.0), 0.35 * wrap), alpha);
    #include <colorspace_fragment>
  }`;

/**
 * Выбранный орган проявляется волной от середины. Рисуется в два прохода: глубина, затем
 * цвет с прозрачностью. Порядок слоёв при этом не меняется, поэтому ничего не мигает.
 */
const organFragment = /* glsl */ `
  uniform vec3 uTint; uniform float uOn; uniform float uVessel; uniform vec4 uFade; uniform float uSolid;
  uniform vec3 uCenter; uniform float uRadius;
  varying vec3 vNormal; varying vec3 vView; varying vec3 vPos; varying float vShade;
  void main() {
    float far = clamp(distance(vPos, uCenter) / uRadius, 0.0, 1.0);
    float shown = smoothstep(0.0, 1.0, uOn * 1.7 - far * 0.7);
    float ends = smoothstep(uFade.x, uFade.y, vPos.y) * (1.0 - smoothstep(uFade.z, uFade.w, vPos.y)) * (1.0 - uVessel * smoothstep(0.85, 1.35, abs(vPos.x)));
    #ifdef DEPTH_ONLY
      if (shown * ends < 0.3) discard;
      gl_FragColor = vec4(0.0);
      return;
    #endif
    if (shown * ends < 0.004) discard;
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vView);
    vec3 key = normalize(vec3(-0.5, 0.72, 0.62));
    vec3 side = normalize(vec3(0.9, 0.1, 0.35));
    float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    float wrap = clamp((dot(n, key) + 0.35) / 1.35, 0.0, 1.0);
    float half_ = max(dot(n, normalize(key + v)), 0.0);
    float shade = mix(0.42, 1.0, vShade);
    // В тени ткань теплее и темнее, на свету светлее: похоже на живую, а не на пластик
    vec3 lit = mix(uTint * uTint * 0.9, uTint * 1.08, wrap) * shade;
    lit += uTint * vec3(0.55, 0.7, 1.0) * max(dot(n, side), 0.0) * 0.28 * shade;
    lit += vec3(1.0, 0.96, 0.95) * (pow(half_, 64.0) * 0.38 + pow(half_, 12.0) * 0.1) * shade;
    lit = mix(lit, vec3(0.72, 0.83, 1.0), rim * 0.38);
    // Кромка волны светлее, пока орган проявляется
    lit = mix(lit, vec3(0.62, 0.78, 1.0), (1.0 - shown) * 0.6);
    gl_FragColor = vec4(lit, (uSolid + (1.0 - uSolid) * rim) * ends * shown);
    #include <colorspace_fragment>
  }`;

const fanVertex = /* glsl */ `
  varying vec2 vXY;
  void main() { vXY = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** Снимок: сектор с чёткими краями, проход луча, дыхание ткани и живой спекл */
const fanFragment = /* glsl */ `
  uniform sampler2D uMap; uniform float uAngle; uniform float uRatio; uniform float uTop; uniform float uSweep;
  uniform float uTime; uniform float uAlpha; uniform float uColor; uniform float uFrames; uniform float uBreath; uniform float uPulse;
  varying vec2 vXY;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec3 tap(vec2 uv) {
    vec2 at = vec2(uv.x, 1.0 - uv.y);
    float frame = mod(floor(uTime * 16.0), uFrames);
    vec2 cell = vec2(mod(frame, 5.0), floor(frame / 5.0));
    vec2 inner = clamp(uv, 0.004, 0.996);
    if (uFrames > 1.5) at = vec2((cell.x + inner.x) / 5.0, 1.0 - (cell.y + inner.y) / 3.0);
    return texture2D(uMap, at).rgb;
  }
  void main() {
    vec2 p = vec2(vXY.x, uTop - vXY.y);
    float r = length(p), a = atan(p.x, p.y);
    float u = (a / uAngle + 1.0) * 0.5, v = (r - uRatio) / (1.0 - uRatio);
    float edge = min(min(u, 1.0 - u) * 2.0 * uAngle * r, min(r - uRatio, 1.0 - r));
    float aa = fwidth(edge);
    float inside = smoothstep(-aa, aa, edge);
    if (inside <= 0.0) discard;
    float beat = sin(uTime * 1.25) * uBreath;
    vec2 uv = vec2(u, v);
    uv.y += beat * 0.007 * sin(v * 3.1) + uPulse * 0.006 * max(0.0, sin(uTime * 6.6)) * sin(v * 6.28);
    uv.x += beat * 0.003 * sin(v * 5.0 + 1.0);
    uv = clamp(uv, 0.002, 0.998);
    vec3 c = tap(uv);
    float grain = hash(floor(vec2(u * 210.0, v * 300.0)) + floor(uTime * 14.0));
    float light = dot(c, vec3(0.333));
    c *= 1.0 + (grain - 0.5) * 0.3 * smoothstep(0.02, 0.3, light);
    c = mix(vec3(light), c, uColor);
    c = mix(c, c * vec3(0.9, 0.96, 1.08) + vec3(0.006, 0.012, 0.03), 1.0 - uColor * 0.5);
    float shown = smoothstep(uSweep + 0.004, uSweep - 0.004, u);
    float line = exp(-pow((u - uSweep) * 70.0, 2.0)) * step(0.001, uSweep) * step(uSweep, 0.999);
    vec3 dark = vec3(0.012, 0.022, 0.05);
    c = mix(dark, c, shown) + vec3(0.45, 0.66, 1.0) * line;
    c += vec3(0.35, 0.55, 1.0) * exp(-edge * 130.0) * 0.28;
    gl_FragColor = vec4(c, inside * uAlpha);
  }`;

const beamVertex = /* glsl */ `
  attribute float aFar; varying float vFar;
  void main() { vFar = aFar; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const beamFragment = /* glsl */ `
  uniform vec3 uColor; uniform float uAlpha; varying float vFar;
  void main() { gl_FragColor = vec4(uColor, mix(0.34, 0.07, vFar) * uAlpha);
    #include <colorspace_fragment>
  }`;

const shadowFragment = /* glsl */ `
  uniform float uAlpha; varying vec2 vXY;
  void main() { float d = length(vXY); gl_FragColor = vec4(0.1, 0.22, 0.55, 0.3 * uAlpha * smoothstep(1.0, 0.15, d));
    #include <colorspace_fragment>
  }`;

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const toward = (value: number, goal: number, step: number) => (value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step));

/** Критически затухающая пружина: мягко трогается и мягко останавливается */
class Spring {
  velocity = 0;
  constructor(
    public value: number,
    private time = 0.36,
  ) {}
  step(goal: number, dt: number) {
    const omega = 2 / this.time;
    const x = omega * dt;
    const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const change = this.value - goal;
    const temp = (this.velocity + omega * change) * dt;
    this.velocity = (this.velocity - omega * temp) * decay;
    this.value = goal + (change + temp) * decay;
    return this.value;
  }
}

export interface Callout {
  text: string;
  x: number;
  y: number;
}

/** Границы сектора на экране: вершина, высота нижних углов, полуширина на этой высоте */
export interface FanBox {
  middle: number;
  apex: number;
  corner: number;
  half: number;
  bottom: number;
}

export interface SceneOptions {
  canvas: HTMLCanvasElement;
  onPick: (id: string) => void;
  /** Подписи в пикселях холста, пустой список = спрятать */
  onCallouts: (list: Callout[], box: FanBox | null) => void;
  onReady: () => void;
  onError: () => void;
}

const BEAM_POINTS = 26;
const BONE_GAIN = 0.4;

interface Organ {
  name: string;
  lit: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** невидимый проход глубины */
  depth: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null;
  ghost: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** 0 скрыт, 1 показан; wait задерживает появление, чтобы органы шли друг за другом */
  shown: number;
  wait: number;
  fade: THREE.Vector4;
}

export class UziScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  private pivot = new THREE.Group();
  private organs = new Map<string, Organ>();
  private fan: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private beam: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private textures = new Map<string, THREE.Texture>();
  private study: Study = studies[0];
  private next: Study | null = null;
  private open = 0;
  private sweep = 0;
  private view = { x: new Spring(0), y: new Spring(2.7), distance: new Spring(15), yaw: new Spring(0.3, 0.44) };
  private goal = { target: new THREE.Vector3(0, 2.7, 0), distance: 13, yaw: 0.3 };
  private pointer = new THREE.Vector2();
  private sway = new THREE.Vector2();
  private raf = 0;
  private last = 0;
  private time = 0;
  private visible = true;
  private still: boolean;
  private ready = false;
  private disposed = false;
  private observers: { disconnect(): void }[] = [];
  private shownCallouts = false;
  private lastCallouts = '';
  private hovered = 0;
  private front = 0;
  private ribs: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  private slow = 0;

  constructor(private options: SceneOptions) {
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas: options.canvas, alpha: true, antialias: true, stencil: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.scene.add(this.pivot, this.camera);

    const plane = new THREE.PlaneGeometry(2, 2);
    this.shadow = new THREE.Mesh(
      plane,
      new THREE.ShaderMaterial({ vertexShader: fanVertex, fragmentShader: shadowFragment, uniforms: { uAlpha: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false }),
    );
    this.fan = new THREE.Mesh(
      plane,
      new THREE.ShaderMaterial({
        vertexShader: fanVertex,
        fragmentShader: fanFragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uMap: { value: null }, uAngle: { value: 0.5 }, uRatio: { value: 0.3 }, uTop: { value: 1 }, uSweep: { value: 0 }, uTime: { value: 0 },
          uAlpha: { value: 0 }, uColor: { value: 0 }, uFrames: { value: 1 }, uBreath: { value: 1 }, uPulse: { value: 0 },
        },
      }),
    );
    const beamGeometry = new THREE.BufferGeometry();
    beamGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((BEAM_POINTS + 1) * 3), 3));
    beamGeometry.setAttribute('aFar', new THREE.BufferAttribute(new Float32Array(BEAM_POINTS + 1).fill(1).map((v, i) => (i ? v : 0)), 1));
    beamGeometry.setIndex(Array.from({ length: BEAM_POINTS - 1 }, (_, i) => [0, i + 1, i + 2]).flat());
    this.beam = new THREE.Mesh(
      beamGeometry,
      new THREE.ShaderMaterial({ vertexShader: beamVertex, fragmentShader: beamFragment, uniforms: { uColor: { value: new THREE.Color('#4685ff') }, uAlpha: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.beam.frustumCulled = this.fan.frustumCulled = this.shadow.frustumCulled = false;
    this.beam.renderOrder = 20;
    this.shadow.renderOrder = 21;
    this.fan.renderOrder = 22;
    this.camera.add(this.beam, this.shadow, this.fan);

    const resize = new ResizeObserver(() => this.resize());
    resize.observe(options.canvas);
    const seen = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible) this.wake();
    });
    seen.observe(options.canvas);
    this.observers.push(resize, seen);
    options.canvas.addEventListener('pointermove', this.onMove);
    options.canvas.addEventListener('pointerleave', this.onLeave);
    options.canvas.addEventListener('click', this.onClick);
    this.resize();
    this.load().catch(() => {
      if (!this.disposed) options.onError();
    });
  }

  private async load() {
    const [parts] = await Promise.all([loadAnatomy(), this.texture(this.study)]);
    if (this.disposed) return;
    for (const [name, geometry] of parts) {
      if (name === 'body' || name === 'skeleton') {
        const bone = name === 'skeleton';
        const make = (side: THREE.Side, gain: number, order: number, over = false) => {
          const mesh = new THREE.Mesh(
            geometry,
            new THREE.ShaderMaterial({
              vertexShader: shellVertex,
              fragmentShader: bodyFragment,
              uniforms: { uRim: { value: bone ? SKY : ACCENT }, uFill: { value: bone ? BONE : SKY }, uPower: { value: bone ? 1.1 : 2.1 }, uGain: { value: gain }, uBase: { value: bone ? (over ? 0.04 : 0.1) : 0.03 } },
              transparent: true,
              depthWrite: false,
              side,
              stencilWrite: over,
              stencilFunc: over ? THREE.EqualStencilFunc : THREE.AlwaysStencilFunc,
              stencilRef: 1,
            }),
          );
          mesh.renderOrder = order;
          this.pivot.add(mesh);
          return mesh;
        };
        // Все кости лежат под органами, а передние рёбра повторяются поверх органа по его метке
        if (bone) {
          make(THREE.FrontSide, BONE_GAIN, 1.5);
          this.ribs = make(THREE.FrontSide, 0, 4, true);
        } else {
          make(THREE.BackSide, 0.28, 1);
          make(THREE.FrontSide, 0.95, 10);
        }
        continue;
      }
      const glass = name === 'breasts';
      const ball = geometry.boundingSphere!;
      const uniforms = {
        uTint: { value: new THREE.Color(TINT[name] ?? '#d8404e') },
        uOn: { value: 0 },
        uVessel: { value: VESSELS.has(name) ? 1 : 0 },
        uFade: { value: new THREE.Vector4(...(FADE[name] ?? WHOLE)) },
        uSolid: { value: glass ? 0.42 : 1 },
        uCenter: { value: ball.center },
        uRadius: { value: ball.radius },
      };
      // Ткань железы прозрачная: под ней видны протоки, глубину она не пишет
      const depth = glass
        ? null
        : new THREE.Mesh(
            geometry,
            new THREE.ShaderMaterial({ vertexShader: shellVertex, fragmentShader: organFragment, defines: { DEPTH_ONLY: '' }, uniforms, transparent: true, colorWrite: false }),
          );
      const lit = new THREE.Mesh(
        geometry,
        new THREE.ShaderMaterial({
          vertexShader: shellVertex,
          fragmentShader: organFragment,
          uniforms,
          transparent: true,
          depthWrite: false,
          stencilWrite: !glass, // по этой метке передние рёбра лягут поверх органа
          stencilRef: 1,
          stencilZPass: THREE.ReplaceStencilOp,
        }),
      );
      lit.name = name;
      lit.renderOrder = glass ? 5 : 3;
      lit.visible = false;
      if (depth) {
        depth.renderOrder = 2;
        depth.visible = false;
        this.pivot.add(depth);
      }
      const ghost = new THREE.Mesh(
        geometry,
        new THREE.ShaderMaterial({
          vertexShader: shellVertex,
          fragmentShader: ghostFragment,
          uniforms: { uIdle: { value: SKY }, uOn: { value: 0 } },
          transparent: true,
          depthWrite: false,
        }),
      );
      ghost.name = name;
      ghost.renderOrder = 1.6;
      this.organs.set(name, { name, lit, depth, ghost, shown: 0, wait: 0, fade: new THREE.Vector4(...(FADE[name] ?? WHOLE)) });
      this.pivot.add(lit, ghost);
    }
    this.ready = true;
    this.apply(this.study);
    this.light(this.study);
    // Шейдеры собираем заранее, иначе первый показ органа дёргается
    for (const organ of this.organs.values()) {
      organ.lit.visible = true;
      if (organ.depth) organ.depth.visible = true;
    }
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.disposed) return;
    for (const organ of this.organs.values()) organ.lit.visible = false;
    this.options.onReady();
    this.wake();
    // Остальные снимки догружаем в фоне, чтобы при выборе ничего не ждать
    for (const study of studies) {
      await this.texture(study).catch(() => undefined);
      if (this.disposed) return;
    }
  }

  private async texture(study: Study): Promise<void> {
    if (this.textures.has(study.id)) return;
    const texture = await new THREE.TextureLoader().loadAsync(url(`/scene/${study.id}.webp`));
    // Картинка уже в sRGB, шейдер выводит её без пересчёта
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = 4;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    this.textures.set(study.id, texture);
    this.renderer.initTexture(texture);
  }

  select(id: string) {
    const study = studies.find((item) => item.id === id);
    if (!study || study.id === (this.next ?? this.study).id) return;
    // Вернулись к тому, что ещё на экране: просто раскрываем снимок обратно
    this.next = study.id === this.study.id ? null : study;
    void this.texture(study).then(() => this.wake());
    this.aim(study);
    this.light(study);
    this.wake();
  }

  /** Очередь появления и границы растворения для нового выбора */
  private light(study: Study) {
    VIEW[study.id].organs.forEach((name, i) => {
      const organ = this.organs.get(name);
      if (!organ) return;
      organ.wait = organ.shown > 0.02 || this.still ? 0 : 0.12 + i * 0.09;
      const vessel = name === 'carotids' || name === 'jugular';
      organ.fade.set(...(vessel && study.id === 'heart' ? HEART_FADE : (FADE[name] ?? WHOLE)));
      // Орган ещё не виден: ставим границы сразу. Виден: они плавно доедут
      if (organ.shown < 0.02) organ.lit.material.uniforms.uFade.value.copy(organ.fade);
    });
  }

  private aim(study: Study) {
    const view = VIEW[study.id];
    this.goal.target.set(...view.target);
    this.goal.distance = view.distance;
    this.goal.yaw = view.yaw;
  }

  private apply(study: Study) {
    const texture = this.textures.get(study.id);
    if (!texture) return;
    this.study = study;
    this.next = null;
    this.sweep = this.still ? 1 : 0;
    this.aim(study);
    const { angle, ratio } = study.fan;
    const u = this.fan.material.uniforms;
    u.uMap.value = texture;
    u.uAngle.value = angle;
    u.uRatio.value = ratio;
    // Сектор по центру плоскости: верх дуги и низ одинаково отстоят от середины
    u.uTop.value = (1 + ratio * Math.cos(angle)) / 2;
    u.uColor.value = study.id === 'neck' ? 1 : 0;
    u.uFrames.value = study.id === 'heart' ? 15 : 1;
    u.uBreath.value = study.id === 'heart' || this.still ? 0 : 1;
    u.uPulse.value = (study.id === 'neck' || study.id === 'thyroid') && !this.still ? 1 : 0;
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.options.canvas;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.wake();
  }

  private onMove = (event: PointerEvent) => {
    const box = this.options.canvas.getBoundingClientRect();
    this.pointer.set(((event.clientX - box.left) / box.width) * 2 - 1, -(((event.clientY - box.top) / box.height) * 2 - 1));
    // Поиск органа под курсором дорогой: не чаще восьми раз в секунду и не во время перехода
    const now = performance.now();
    if (now - this.hovered > 120 && !this.next && this.open >= 1) {
      this.hovered = now;
      this.options.canvas.style.cursor = this.hit() ? 'pointer' : '';
    }
    this.wake();
  };
  private onLeave = () => {
    this.pointer.set(0, 0);
    this.wake();
  };
  private onClick = (event: MouseEvent) => {
    const box = this.options.canvas.getBoundingClientRect();
    this.pointer.set(((event.clientX - box.left) / box.width) * 2 - 1, -(((event.clientY - box.top) / box.height) * 2 - 1));
    const id = this.hit();
    if (id) this.options.onPick(id);
  };

  /** Орган под курсором -> исследование */
  private hit(): string | null {
    if (!this.ready) return null;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(this.pointer, this.camera);
    const found = ray.intersectObjects([...this.organs.values()].map((organ) => organ.ghost), false)[0];
    if (!found) return null;
    const current = VIEW[this.study.id].organs.includes(found.object.name);
    if (current) return null;
    return studies.find((item) => VIEW[item.id].organs[0] === found.object.name || VIEW[item.id].organs.includes(found.object.name))?.id ?? null;
  }

  private wake() {
    if (this.raf || this.disposed || !this.visible) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    this.raf = 0;
    const real = (now - this.last) / 1000;
    const dt = Math.min(0.05, real);
    this.last = now;
    this.tune(real);
    this.time += dt;
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
    const moving = this.next !== null || this.open < 1 || this.sweep < 1 || Math.abs(this.view.y.value - this.goal.target.y) > 0.002;
    if (this.visible && !this.disposed && (!this.still || moving)) this.raf = requestAnimationFrame(this.frame);
  };

  /** Слабая видеокарта: снижаем разрешение, а не плавность */
  private tune(real: number) {
    if (real > 0.2) return; // вкладка была в фоне
    this.slow = real > 0.026 ? this.slow + 1 : Math.max(0, this.slow - 1);
    if (this.slow < 40) return;
    this.slow = 0;
    const ratio = this.renderer.getPixelRatio();
    if (ratio > 1) {
      this.renderer.setPixelRatio(Math.max(1, ratio - 0.5));
      this.resize();
    }
  }

  private update(dt: number) {
    const { view, goal } = this;
    if (this.still) {
      view.x.value = goal.target.x;
      view.y.value = goal.target.y;
      view.distance.value = goal.distance;
      view.yaw.value = goal.yaw;
    } else {
      view.x.step(goal.target.x, dt);
      view.y.step(goal.target.y, dt);
      view.distance.step(goal.distance, dt);
      view.yaw.step(goal.yaw, dt);
      this.sway.lerp(this.pointer, 1 - Math.exp(-dt * 4));
    }

    // Срез убирается, меняется и вынимается снова
    if (this.next) {
      this.open = this.still ? 0 : Math.max(0, this.open - dt / 0.36);
      if (this.open === 0 && this.textures.has(this.next.id)) this.apply(this.next);
    } else if (this.ready && (this.open > 0 || this.front > 0.5)) {
      // Снимок вынимается, когда орган уже проявился
      this.open = this.still ? 1 : Math.min(1, this.open + dt / 0.85);
      if (this.open > 0.5) this.sweep = this.still ? 1 : Math.min(1, this.sweep + dt / 0.85);
    }

    const chosen = VIEW[(this.next ?? this.study).id].organs;
    let front = 0;
    for (const organ of this.organs.values()) {
      const on = chosen.includes(organ.name);
      if (this.still) organ.shown = +on;
      else if (on && organ.wait > 0) organ.wait -= dt;
      else organ.shown = toward(organ.shown, +on, dt / (on ? 0.8 : 0.5));
      const u = organ.lit.material.uniforms;
      const eased = organ.shown * organ.shown * (3 - 2 * organ.shown);
      u.uOn.value = eased;
      if (on) u.uFade.value.lerp(organ.fade, this.still ? 1 : 1 - Math.exp(-dt * 4.5));
      organ.lit.visible = organ.shown > 0.001;
      if (organ.depth) organ.depth.visible = organ.lit.visible;
      if (on) front = Math.max(front, eased);
      organ.ghost.material.uniforms.uOn.value = eased;
      organ.ghost.visible = organ.shown < 0.999;
    }
    this.front = front;
    if (this.ribs) {
      this.ribs.material.uniforms.uGain.value = BONE_GAIN * front;
      this.ribs.material.uniforms.uBase.value = 0.08 * front;
    }

    const wide = this.camera.aspect > 1.15;
    const distance = this.view.distance.value * (wide ? 1.32 : 1.9);
    this.camera.position.set(0, this.view.y.value + this.sway.y * 0.25, distance);
    this.camera.lookAt(0, this.view.y.value, 0);
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    // Тело левее центра, снимок справа. На узком экране тело сверху, снимок снизу
    const shift = wide ? -0.13 : 0;
    const lift = wide ? 0 : 0.46;
    this.pivot.rotation.y = this.view.yaw.value + this.sway.x * 0.2 + (this.still ? 0 : Math.sin(this.time * 0.35) * 0.05);
    this.pivot.position.x = shift * tan * distance * this.camera.aspect;
    this.pivot.position.y = lift * tan * distance;
    this.pivot.updateMatrixWorld();
    this.camera.updateMatrixWorld();

    this.placeFan(tan, wide);
  }

  private placeFan(tan: number, wide: boolean) {
    const { angle, ratio } = this.study.fan;
    const depth = 6;
    const halfH = tan * depth;
    const halfW = halfH * this.camera.aspect;
    const fanH = 1 - ratio * Math.cos(angle);
    const fanW = 2 * Math.sin(angle);
    const maxH = wide ? halfH * 1.3 : halfH * 0.86;
    const maxW = wide ? halfW * 0.63 : halfW * 1.5;
    const size = Math.min(maxH / fanH, maxW / fanW);
    const end = new THREE.Vector3(wide ? halfW * 0.48 : 0, wide ? halfH * 0.1 : -halfH * 0.36, -depth);

    const from = VIEW[this.study.id].from;
    const start = new THREE.Vector3(...from).applyMatrix4(this.pivot.matrixWorld).applyMatrix4(this.camera.matrixWorldInverse);
    const t = ease(this.open);
    const pos = start.clone().lerp(end, t);
    const scale = size * lerp(0.04, 1, t);
    const yaw = (1 - t) * 1.2 - this.sway.x * 0.07;

    this.fan.position.copy(pos);
    this.fan.scale.setScalar(scale);
    this.fan.rotation.set(this.sway.y * 0.05, yaw, 0);
    this.fan.updateMatrix();
    const u = this.fan.material.uniforms;
    u.uSweep.value = this.sweep;
    u.uTime.value = this.time;
    u.uAlpha.value = THREE.MathUtils.smoothstep(t, 0.04, 0.3);
    this.fan.visible = this.ready && t > 0.04;

    this.shadow.position.copy(pos).add(new THREE.Vector3(0, -scale * 0.1, -0.05));
    this.shadow.scale.set(scale * fanW * 0.62, scale * fanH * 0.66, 1);
    this.shadow.material.uniforms.uAlpha.value = t;
    this.shadow.visible = this.fan.visible;

    // Луч от органа к контуру среза
    const top = u.uTop.value as number;
    const outline = (i: number) => {
      const n = BEAM_POINTS - 1;
      const s = i / n;
      // левая сторона снизу вверх, верхняя дуга, правая сторона сверху вниз
      let a: number, r: number;
      if (s < 0.3) { a = -angle; r = lerp(1, ratio, s / 0.3); }
      else if (s < 0.7) { a = lerp(-angle, angle, (s - 0.3) / 0.4); r = ratio; }
      else { a = angle; r = lerp(ratio, 1, (s - 0.7) / 0.3); }
      return new THREE.Vector3(r * Math.sin(a), top - r * Math.cos(a), 0).applyMatrix4(this.fan.matrix);
    };
    const position = this.beam.geometry.getAttribute('position') as THREE.BufferAttribute;
    position.setXYZ(0, start.x, start.y, start.z);
    for (let i = 0; i < BEAM_POINTS; i++) {
      const p = outline(i);
      position.setXYZ(i + 1, p.x, p.y, p.z);
    }
    position.needsUpdate = true;
    this.beam.material.uniforms.uAlpha.value = t * 0.85;
    this.beam.visible = this.fan.visible;

    this.sendCallouts(top, angle, ratio);
  }

  private sendCallouts(top: number, angle: number, ratio: number) {
    const show = this.ready && !this.next && this.open >= 1 && this.sweep >= 0.98;
    if (!show) {
      if (this.shownCallouts) this.options.onCallouts([], null);
      this.shownCallouts = false;
      this.lastCallouts = '';
      return;
    }
    const { clientWidth: w, clientHeight: h } = this.options.canvas;
    const toScreen = (x: number, y: number) => {
      const p = new THREE.Vector3(x, y, 0).applyMatrix4(this.fan.matrixWorld).project(this.camera);
      return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h };
    };
    this.fan.updateMatrixWorld();
    const list = this.study.fan.labels.map(([text, uu, vv]) => {
      const a = (uu * 2 - 1) * angle;
      const r = ratio + (1 - ratio) * vv;
      return { text, ...toScreen(r * Math.sin(a), top - r * Math.cos(a)) };
    });
    const stamp = list.map((item) => `${Math.round(item.x * 2)},${Math.round(item.y * 2)}`).join();
    if (stamp === this.lastCallouts) return;
    this.lastCallouts = stamp;
    const left = toScreen(-Math.sin(angle), top - Math.cos(angle));
    const right = toScreen(Math.sin(angle), top - Math.cos(angle));
    this.options.onCallouts(list, {
      middle: (left.x + right.x) / 2,
      apex: toScreen(0, top).y,
      corner: (left.y + right.y) / 2,
      half: (right.x - left.x) / 2,
      bottom: toScreen(0, top - 1).y,
    });
    this.shownCallouts = true;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.observers.forEach((item) => item.disconnect());
    const { canvas } = this.options;
    canvas.removeEventListener('pointermove', this.onMove);
    canvas.removeEventListener('pointerleave', this.onLeave);
    canvas.removeEventListener('click', this.onClick);
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        object.material.dispose();
      }
    });
    this.textures.forEach((texture) => texture.dispose());
    this.renderer.dispose();
  }
}
