/**
 * Maya's avatar, Eclipse style: a flat disc of flowing light drawn by a fragment
 * shader. No particles, no sphere shading. Ported from
 * Maya-Agent/scripts/talk/orb.js (the "silk engine" and drawSilk); the shader and
 * every number are the original's, so the two stay visually identical.
 *
 * Four states, each its own picture, and every change between them is a blend:
 *   idle       half and half: a yellow horizon drifting across a dark sky
 *   listening  an eclipse: the disc goes dark and the light gathers into a rim
 *              that swells inward as the visitor gets louder
 *   thinking   the horizon winds into a spinning two-tone spiral
 *   speaking   full sun: light floods almost the whole disc and surges with
 *              Maya's voice, the dark only a cap at the top
 *
 * Light and dark pages share the shapes and motion. On ink the disc gets a Hype
 * yellow outline; on paper an ink outline and a fuller yellow (`setLight`).
 */
export type OrbState = "idle" | "listening" | "thinking" | "speaking";
export type OrbReading = { level: number; bands: Uint8Array | null };
export type Orb = {
  setState(next: OrbState): void;
  getState(): OrbState;
  /** `read` returns the loudness (0..1) and spectrum of whoever is talking now. */
  setSource(read: () => OrbReading): void;
  /** True on a light background. Takes effect on the next frame. */
  setLight(light: boolean): void;
  destroy(): void;
};

const YELLOW = "#FFF700";
const PALE = "#FFFCB8";
const INK = "#121212";
const BANDS = 24;
const TAU = Math.PI * 2;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// What each state asks of the orb. Values are eased towards, never jumped to.
// The Eclipse disc reads its pictures off these: `fill` near 0 is listening,
// `spread` above 0.2 is speaking, `order` is thinking, `radius` is its size.
type Shape = { fill: number; radius: number; spin: number; spread: number; order: number };
const TARGETS: Record<OrbState, Shape> = {
  idle: { fill: 1.0, radius: 0.3, spin: 0.12, spread: 0.2, order: 0.0 },
  listening: { fill: 0.0, radius: 0.34, spin: 0.2, spread: 0.1, order: 0.2 },
  thinking: { fill: 0.35, radius: 0.3, spin: 1.6, spread: 0.06, order: 1.0 },
  speaking: { fill: 1.0, radius: 0.36, spin: 0.35, spread: 0.26, order: 0.0 },
};
const SHAPE_KEYS = ["fill", "radius", "spin", "spread", "order"] as const;
const SILENCE: OrbReading = { level: 0, bands: null };

// ── Silk engine ──────────────────────────────────────────────────────────────
// One offscreen WebGL canvas shared by every orb on the page. An orb renders its
// frame into it and copies the result straight onto its own 2D canvas.
const SILK_RES = 512;
type Palette = { deep: number[]; band: number[]; pale: number[]; crown: number[] };
const SILK_PALETTES: Record<"eclipse" | "eclipseLight", Palette> = {
  //         above the band      the band            below the band     far top
  eclipse: { deep: [0.07, 0.07, 0.07], band: [1.0, 0.97, 0.0], pale: [1.0, 0.995, 0.86], crown: [0.07, 0.07, 0.07] },
  // On a light page the near-white end would melt into the paper, so the
  // light stays a fuller yellow. The dark side stays ink: it is the eclipse.
  eclipseLight: { deep: [0.07, 0.07, 0.07], band: [1.0, 0.97, 0.0], pale: [1.0, 0.985, 0.55], crown: [0.07, 0.07, 0.07] },
};
const SILK_FRAG = `
    precision highp float;
    uniform vec2 u_res;
    uniform float u_t, u_rot, u_off, u_warp, u_swirl, u_energy, u_ring, u_ringR;
    uniform vec3 u_deep, u_band, u_pale, u_crown;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 3; i++) { v += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
      return v / 0.875;
    }
    mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
    void main() {
      vec2 p = (gl_FragCoord.xy / u_res) * 2.0 - 1.0;
      float r = length(p);
      float alpha = 1.0 - smoothstep(1.0 - 3.0 / u_res.x, 1.0, r);
      // Thinking winds the middle of the disc further than its rim.
      p = rot(u_rot + u_swirl * 5.0 * (1.0 - r) * (1.0 - r)) * p;
      vec2 q = p * 0.85;
      // Two rounds of domain warping: this is what makes it read as fluid, not as noise.
      vec2 w = vec2(fbm(q + vec2(0.0, u_t * 0.21)), fbm(q + vec2(5.2, 1.3) - vec2(u_t * 0.17, 0.0)));
      vec2 w2 = vec2(fbm(q * 1.4 + 1.7 * w + vec2(u_t * 0.13, 0.0)), fbm(q * 1.4 + 1.7 * w + vec2(8.3, 2.8) - vec2(0.0, u_t * 0.11)));
      float horizon = p.y - u_off
        + (w.x - 0.5) * u_warp * 1.5
        + (w2.y - 0.5) * u_warp * 0.7
        + 0.10 * sin(p.x * 2.1 + u_t * 0.5) * (0.5 + u_warp);
      // Listening: the light leaves the middle and gathers at the rim, a dark
      // moon with a corona. Blending the two fields keeps the change continuous.
      float corona = (u_ringR - r) * 1.6 + (w.x - 0.5) * 0.22 + (w2.y - 0.5) * 0.12;
      float h = mix(horizon, corona, u_ring);
      // Wisps: fine streaks that only show close to the band.
      float wisp = fbm(q * 2.4 + 2.2 * w2 + vec2(u_t * 0.09, -u_t * 0.07));
      vec3 above = mix(u_deep, u_crown, smoothstep(0.35, 1.5, h));
      float edge = 0.26 + 0.26 * wisp + u_energy * 0.08;
      vec3 col = h > 0.0
        ? mix(u_band, above, smoothstep(0.0, edge, h))
        : mix(u_band, u_pale, smoothstep(0.0, 0.75 - u_energy * 0.2, -h));
      col = mix(col, u_band, clamp((wisp - 0.45) * 0.5, 0.0, 1.0) * exp(-abs(h) * 3.0));
      gl_FragColor = vec4(col * alpha, alpha);
    }`;

type SilkValues = { t: number; rot: number; off: number; warp: number; swirl: number; energy: number; ring: number; ringR: number };
type SilkEngine = { canvas: HTMLCanvasElement; render(v: SilkValues, palette: Palette): void };
let silkGL: SilkEngine | false | null = null; // null: not tried, false: unavailable
function silkEngine(): SilkEngine | false {
  if (silkGL !== null) return silkGL;
  try {
    const c = document.createElement("canvas");
    c.width = c.height = SILK_RES;
    const gl = c.getContext("webgl", { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error("no webgl");
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || "shader");
      return sh;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }"));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, SILK_FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || "link");
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, SILK_RES, SILK_RES);
    const u: Record<string, WebGLUniformLocation | null> = {};
    for (const name of ["res", "t", "rot", "off", "warp", "swirl", "energy", "ring", "ringR", "deep", "band", "pale", "crown"]) u[name] = gl.getUniformLocation(prog, "u_" + name);
    gl.uniform2f(u.res, SILK_RES, SILK_RES);
    silkGL = {
      canvas: c,
      render(v, palette) {
        gl.uniform1f(u.t, v.t);
        gl.uniform1f(u.rot, v.rot);
        gl.uniform1f(u.off, v.off);
        gl.uniform1f(u.warp, v.warp);
        gl.uniform1f(u.swirl, v.swirl);
        gl.uniform1f(u.energy, v.energy);
        gl.uniform1f(u.ring, v.ring);
        gl.uniform1f(u.ringR, v.ringR);
        gl.uniform3fv(u.deep, palette.deep);
        gl.uniform3fv(u.band, palette.band);
        gl.uniform3fv(u.pale, palette.pale);
        gl.uniform3fv(u.crown, palette.crown);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  } catch (err) {
    console.warn("Maya's orb needs WebGL; falling back to a flat disc.", err);
    silkGL = false;
  }
  return silkGL;
}

export function createOrb(canvas: HTMLCanvasElement, options: { light?: boolean; steady?: boolean } = {}): Orb {
  let light = !!options.light;
  // `steady` holds the disc at one size, for places where it is a picture (her passport
  // photo): the light still moves inside it, but it never grows, shrinks or breathes.
  const steady = !!options.steady;
  const ctx = canvas.getContext("2d")!;

  let state: OrbState = "idle";
  let source: () => OrbReading = () => SILENCE;
  let size = 0;
  let last = performance.now();
  let time = 0;

  const now: Shape = { ...TARGETS.idle };
  let energy = 0; // loudness 0..1, fast attack, slow release
  let pulse = 0; // short kick on sharp rises
  const bands = new Float32Array(BANDS);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    // Layout size, not the on-screen box: the canvas may be mid-transform.
    size = Math.max(60, Math.round(Math.min(canvas.clientWidth, canvas.clientHeight)));
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function readAudio(dt: number) {
    let level = 0;
    let raw: Uint8Array | null = null;
    try {
      const reading = source() || SILENCE;
      level = clamp01(reading.level || 0);
      raw = reading.bands || null;
    } catch {
      /* a source that throws is treated as silence */
    }

    // Soft knee: quiet syllables stay visible, loud ones approach the limit
    // without slamming into it (0.1 → 0.27, 0.3 → 0.62, 0.6 → 0.85).
    const shaped = 1 - Math.exp(-level * 3.2);
    const rate = shaped > energy ? 1 - Math.exp(-dt * 22) : 1 - Math.exp(-dt * 5.5);
    const before = energy;
    energy = lerp(energy, shaped, rate);
    pulse = Math.max(pulse * Math.exp(-dt * 9), clamp01((energy - before) * 9));

    for (let i = 0; i < BANDS; i++) {
      let v = 0;
      if (raw && raw.length) {
        // Speech energy lives in the lower third of the spectrum.
        const usable = Math.floor(raw.length * 0.38);
        const from = Math.floor((i / BANDS) * usable);
        const to = Math.max(from + 1, Math.floor(((i + 1) / BANDS) * usable));
        for (let j = from; j < to; j++) v += raw[j];
        v = clamp01((v / (to - from) / 255) * 1.5);
      } else {
        // No spectrum (typed chat): a plausible one from the level.
        v = shaped * (0.55 + 0.45 * Math.sin(time * (3 + (i % 7)) + i * 1.7));
      }
      const r = v > bands[i] ? 1 - Math.exp(-dt * 26) : 1 - Math.exp(-dt * 7);
      bands[i] = lerp(bands[i], v, r);
    }
  }

  // All of the movement is one soft band drifting, tilting and rolling across the disc.
  const silk = { t: Math.random() * 40, turn: 0, tilt: 0, off: 0, warp: 0.3, ring: 0, ringR: 0.84 };
  function draw(dt: number) {
    const cx = size / 2;
    const cy = size / 2;
    const half = size / 2;
    const listening = clamp01((1 - now.fill - 0.65) / 0.35);
    const speaking = clamp01((now.spread - 0.2) / 0.06);
    const thinking = now.order;

    silk.t += dt * (0.55 + energy * 2.4 * (0.4 + speaking) + thinking * 1.3 - listening * 0.25);
    // Thinking turns the disc; afterwards it settles back upright the short way round.
    silk.turn += dt * thinking * 3.4;
    if (thinking < 0.5) silk.turn = lerp(silk.turn, Math.round(silk.turn / TAU) * TAU, 1 - Math.exp(-dt * 3 * (1 - thinking)));
    let low = 0;
    let high = 0;
    for (let i = 0; i < BANDS / 2; i++) {
      low += bands[i];
      high += bands[i + BANDS / 2];
    }
    const lean = (low - high) / (BANDS / 2);
    const wantTilt = 0.34 * Math.sin(time * 0.23) + 0.18 * Math.sin(time * 0.41 + 1.3) + lean * 0.9 * (speaking + listening * 0.6);
    const wantOff = (1 - thinking) * 0.07 * Math.sin(time * 0.37) + speaking * (0.5 + energy * 0.32 + pulse * 0.08);
    const wantWarp = 0.4 + speaking * (0.12 + energy * 0.6) + pulse * 0.12 - thinking * 0.16;
    const soft = 1 - Math.exp(-dt * 5);
    silk.tilt = lerp(silk.tilt, wantTilt, soft);
    silk.off = lerp(silk.off, wantOff, soft);
    silk.warp = lerp(silk.warp, wantWarp, soft);
    silk.ring = lerp(silk.ring, listening, soft);
    // The corona is a thin rim in silence and swells inward as the visitor speaks.
    silk.ringR = lerp(silk.ringR, 0.86 - energy * 0.34 - pulse * 0.06, 1 - Math.exp(-dt * 14));

    const R = steady
      ? Math.min(half - 2, 0.33 * half * 2.15)
      : Math.min(half - 2, now.radius * half * 2.15 * (1 + 0.012 * Math.sin(time * 1.3) + energy * 0.05 + pulse * 0.02));
    const palette = light ? SILK_PALETTES.eclipseLight : SILK_PALETTES.eclipse;
    const engine = silkEngine();
    if (engine) {
      engine.render({ t: silk.t, rot: silk.tilt + silk.turn, off: silk.off, warp: silk.warp, swirl: thinking, energy, ring: silk.ring, ringR: silk.ringR }, palette);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(engine.canvas, cx - R, cy - R, R * 2, R * 2);
    } else {
      const g = ctx.createLinearGradient(0, cy - R, 0, cy + R);
      g.addColorStop(0, YELLOW);
      g.addColorStop(0.5, "#FFFFFF");
      g.addColorStop(1, PALE);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();
    }
    // The dark half would vanish into an ink page without an edge, and the
    // lit half into a paper one: yellow outline on ink, ink outline on paper.
    ctx.strokeStyle = light ? INK : "rgba(255,247,0,0.9)";
    ctx.lineWidth = light ? Math.max(2, size / 110) : Math.max(1.5, size / 130);
    ctx.beginPath();
    ctx.arc(cx, cy, R - ctx.lineWidth / 2, 0, TAU);
    ctx.stroke();
  }

  let raf = 0;
  let onScreen = true;
  function frame(t: number) {
    // Off screen she costs nothing: the loop stops and is restarted when she comes back.
    if (!onScreen) return void (raf = 0);
    // The first frame's timestamp can precede `last`; never run time backwards.
    const dt = Math.max(0, Math.min(0.05, (t - last) / 1000));
    last = t;
    time += dt;
    readAudio(dt);
    const target = TARGETS[state];
    // Quick and springy, as the brand's motion asks: settle in about 0.3 s.
    const ease = 1 - Math.exp(-dt * 9);
    for (const key of SHAPE_KEYS) now[key] = lerp(now[key], target[key], ease);

    ctx.clearRect(0, 0, size, size);
    draw(dt);
    raf = requestAnimationFrame(frame);
  }

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const watcher = new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    },
    { rootMargin: "150px" }
  );
  watcher.observe(canvas);
  raf = requestAnimationFrame(frame);

  return {
    setState(next) {
      if (TARGETS[next]) state = next;
    },
    getState: () => state,
    setSource(read) {
      source = typeof read === "function" ? read : () => SILENCE;
    },
    setLight(next) {
      light = !!next;
    },
    destroy() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      watcher.disconnect();
    },
  };
}

/** Stand-in loudness for typed chat: syllable-like bursts, a fast wobble gated by a slower one. */
export function synthLevel(strength: number) {
  const t = performance.now() / 1000;
  const syll = Math.max(0, Math.sin(t * 9.5) * 0.5 + 0.5) * Math.max(0.15, Math.sin(t * 2.3) * 0.5 + 0.6);
  return strength * (0.12 + 0.5 * syll);
}
