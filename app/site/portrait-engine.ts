/**
 * The live portrait: one photo on a fine grid that is pushed in and out by a depth map.
 * Plain WebGL2 rather than three.js, which was 150 kB of download for this single mesh.
 */
const VERT = /* glsl */ `#version 300 es
  precision highp float;
  precision highp sampler2D;
  uniform sampler2D uDepthMap;
  uniform mat4 uView;
  in vec2 aSpot; // 0 to 1 across and down the photo
  out vec2 vUv;
  void main() {
    vUv = aSpot;
    vec3 p = vec3((aSpot.x - 0.5) * 2.0 * ${(1334 / 2000).toFixed(6)}, (0.5 - aSpot.y) * 2.0 - 0.055, 0.0); // a little low, so the shirt runs off the bottom edge at every angle
    p.z += (texture(uDepthMap, aSpot).r - 0.35) * 0.42;
    gl_Position = uView * vec4(p, 1.0);
  }
`;

const FRAG = /* glsl */ `#version 300 es
  precision highp float;
  uniform sampler2D uPhoto;
  in vec2 vUv;
  out vec4 color;
  void main() {
    color = texture(uPhoto, vUv);
    if (color.a < 0.01) discard;
  }
`;

const ASPECT = 1334 / 2000;
/** How far the photo turns, in radians (about 13 degrees). The depth map has no sharp steps, or the hand and watch would smear. */
const MAX_TURN = 0.22, MAX_TILT = 0.085;
const DIST = 1 / Math.tan((12 * Math.PI) / 180); // a 24 degree lens, this far away, frames the photo exactly
const NEAR = 0.1, FAR = 20;
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

/** Decoded off the main thread, with the colours and the soft edges left exactly as they are in the file. */
const load = async (url: string) => createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });

/** Projection times view, for a camera circling the middle of the photo. Column by column, as WebGL reads it. */
function look(yaw: number, pitch: number) {
  const ex = Math.sin(yaw) * DIST, ey = Math.sin(pitch) * DIST, ez = Math.cos(yaw) * DIST;
  const far = Math.hypot(ex, ey, ez), flat = Math.hypot(ex, ez);
  const z = [ex / far, ey / far, ez / far], x = [ez / flat, 0, -ex / flat];
  const y = [z[1] * x[2], z[2] * x[0] - z[0] * x[2], -z[1] * x[0]];
  const a = (FAR + NEAR) / (NEAR - FAR), b = (2 * FAR * NEAR) / (NEAR - FAR);
  return [0, 1, 2].flatMap((i) => [(x[i] * DIST) / ASPECT, y[i] * DIST, z[i] * a, -z[i]]).concat([0, 0, -far * a + b, far]);
}

/** Uploads everything to the graphics card. Returns the function that draws one frame. */
function build(gl: WebGL2RenderingContext, photo: ImageBitmap, depth: ImageBitmap, cols: number, rows: number) {
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || "portrait shader");
  gl.useProgram(prog);

  const spots = new Float32Array((cols + 1) * (rows + 1) * 2), faces = new Uint32Array(cols * rows * 6);
  for (let r = 0, k = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) { spots[k++] = c / cols; spots[k++] = r / rows; }
  for (let r = 0, k = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = r * (cols + 1) + c, b = a + cols + 1;
    faces.set([a, b, a + 1, b, b + 1, a + 1], k);
    k += 6;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, spots, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
  const spot = gl.getAttribLocation(prog, "aSpot");
  gl.enableVertexAttribArray(spot);
  gl.vertexAttribPointer(spot, 2, gl.FLOAT, false, 0, 0);

  [photo, depth].forEach((img, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
    if (i) return;
    gl.generateMipmap(gl.TEXTURE_2D);
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  });
  gl.uniform1i(gl.getUniformLocation(prog, "uPhoto"), 0);
  gl.uniform1i(gl.getUniformLocation(prog, "uDepthMap"), 1);
  const view = gl.getUniformLocation(prog, "uView");

  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.CULL_FACE);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return (yaw: number, pitch: number) => {
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(view, false, look(yaw, pitch));
    gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_INT, 0);
  };
}

/** Mounts the live portrait. Returns a cleanup. */
export async function mountPortrait(el: HTMLElement, onReady: () => void) {
  const small = innerWidth < 768;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return; // the still photo stays
  const size = small ? (devicePixelRatio < 2 ? "-sm" : "-md") : "";
  const [photo, depth] = await Promise.all([load(`/me/ammar${size}.webp`), load("/me/relief.webp")]);
  const start = () => build(gl, photo, depth, small ? 150 : 240, small ? 225 : 360);
  let draw: ReturnType<typeof build> | null = start();

  let raf = 0;
  let visible = true;
  let last = 0;
  let yaw = 0;
  let pitch = 0;
  let spin = 0; // what the visitor added by dragging
  let grab: { id: number; x: number; from: number } | null = null;
  const aim = { x: 0, y: 0 };
  const hero = el.closest<HTMLElement>(".hero") ?? el;

  let tall = 1; // the hero's height

  const fit = () => {
    tall = hero.offsetHeight;
    const w = el.clientWidth, d = Math.min(devicePixelRatio, 2);
    if (!w) return;
    const cw = Math.floor(w * d), ch = Math.floor((w / ASPECT) * d);
    if (canvas.width === cw && canvas.height === ch) return;
    canvas.width = cw;
    canvas.height = ch;
    draw?.(yaw, pitch); // resizing clears it
  };
  const frame = (now: number) => {
    raf = 0;
    if (!visible) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!grab) spin *= Math.exp(-dt * 0.9);
    // one slow look to each side while the hero scrolls away
    const gone = clamp(scrollY / tall, 0, 1);
    const want = clamp(Math.sin(gone * Math.PI * 1.8) * 0.15 + aim.x * MAX_TURN + spin + Math.sin(now / 1900) * 0.02, -MAX_TURN, MAX_TURN);
    const k = 1 - Math.exp(-dt * 5);
    yaw += (want - yaw) * k;
    pitch += (-aim.y * MAX_TILT - pitch) * k;
    draw?.(yaw, pitch);
    raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (raf || !visible) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const move = (e: PointerEvent) => {
    if (grab?.id === e.pointerId) spin = clamp(grab.from - ((e.clientX - grab.x) / el.clientWidth) * 1.3, -2 * MAX_TURN, 2 * MAX_TURN);
    else if (e.pointerType === "mouse") {
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height * 0.3; // his face
      // a full turn by the edge of the window on either side, however close he stands to it
      aim.x = clamp(((e.clientX - x) / Math.max(e.clientX < x ? x : innerWidth - x, 200)) * 1.15, -1, 1);
      aim.y = clamp((e.clientY - y) / (innerHeight * 0.6), -1, 1);
    }
  };
  const down = (e: PointerEvent) => (grab = { id: e.pointerId, x: e.clientX, from: spin });
  const up = () => (grab = null);

  // phones may take the graphics card away from a page in the background, then hand it back
  const lost = (e: Event) => { e.preventDefault(); draw = null; };
  const back = () => { draw = start(); };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);
  const ro = new ResizeObserver(fit);
  ro.observe(el);
  ro.observe(hero);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    wake();
  });
  io.observe(el);
  el.addEventListener("pointerdown", down);
  addEventListener("pointermove", move, { passive: true });
  addEventListener("pointerup", up);
  addEventListener("pointercancel", up);
  fit();
  el.appendChild(canvas);
  wake();
  onReady();

  return () => {
    visible = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    el.removeEventListener("pointerdown", down);
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", up);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", back);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    photo.close();
    depth.close();
    canvas.remove();
  };
}
