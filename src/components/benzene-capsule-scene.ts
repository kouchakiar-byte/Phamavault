/**
 * PharmaVault hero scene: a 3D benzene ring that unfolds to reveal a capsule.
 *
 * Zero dependencies. One WebGL2 context, a handful of meshes, and a short
 * phong shader — small enough to mount on the homepage without a 3D library.
 * Not wired into any page yet; the homepage hero should import `BenzeneCapsule`.
 */

export const LOOP_SECONDS = 9;

const HEX_R = 1.24;
const CARBON_R = 0.2;
const HYDROGEN_R = 0.092;
const CH_REACH = 0.4;
const HINGE_EXTRA = 0.36;
const OPEN_ANGLE = 1.32;
const TAU = Math.PI * 2;

type Vec3 = [number, number, number];
type Mat = {
  albedo: [number, number, number];
  specPow: number;
  spec: [number, number, number];
  glow: number;
  coat: number;
  warm: number;
};

const CARBON: Mat = { albedo: [0.043, 0.561, 0.541], specPow: 56, spec: [0.9, 0.98, 0.97], glow: 0, coat: 0.62, warm: 0 };
const HYDROGEN: Mat = { albedo: [0.78, 0.93, 0.92], specPow: 28, spec: [0.95, 0.98, 0.98], glow: 0, coat: 0.22, warm: 0 };
const SINGLE: Mat = { albedo: [0.031, 0.408, 0.392], specPow: 24, spec: [0.75, 0.9, 0.88], glow: 0, coat: 0.18, warm: 0 };
const DOUBLE: Mat = { albedo: [0.055, 0.624, 0.604], specPow: 36, spec: [0.85, 0.98, 0.96], glow: 0.04, coat: 0.35, warm: 0 };
const AROMATIC: Mat = { albedo: [0.173, 0.769, 0.737], specPow: 20, spec: [0.8, 1, 0.98], glow: 0.42, coat: 0.2, warm: 0 };
const BODY: Mat = { albedo: [0.863, 0.741, 0.427], specPow: 72, spec: [1, 0.97, 0.9], glow: 0.04, coat: 1, warm: 1 };
const CAP: Mat = { albedo: [0.043, 0.498, 0.482], specPow: 80, spec: [0.92, 1, 0.98], glow: 0, coat: 1, warm: 0 };
const BAND: Mat = { albedo: [0.071, 0.188, 0.353], specPow: 40, spec: [0.82, 0.9, 1], glow: 0, coat: 0.85, warm: 0 };

type Mesh = { vao: WebGLVertexArrayObject; count: number };

export type BenzeneOptions = {
  /** Run the calm loop. Ignored when `still` is set. Default true. */
  animate?: boolean;
  /** Freeze at this openness: 0 closed ring, 1 capsule revealed. */
  still?: number;
};

export type BenzeneHandle = {
  loopSeconds: number;
  /** Draw the loop pose at `timeSeconds` (seamless with period `loopSeconds`). */
  render: (timeSeconds: number) => void;
  stop: () => void;
};

export function mountBenzeneCapsule(canvas: HTMLCanvasElement, opts: BenzeneOptions = {}): BenzeneHandle {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    depth: true,
    stencil: false,
    powerPreference: "high-performance",
  });
  if (!gl) {
    return { loopSeconds: LOOP_SECONDS, render: () => {}, stop: () => {} };
  }

  const scene = buildScene(gl);
  const bg = buildBackground(gl);
  const still = opts.still;
  const animate = still === undefined && opts.animate !== false;

  let raf = 0;
  let stopped = false;
  let running = false;
  const t0 = performance.now();

  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  const render = (timeSeconds: number) => {
    if (stopped) return;
    resize();
    const open = still === undefined ? sampleOpen(timeSeconds / LOOP_SECONDS) : clamp01(still);
    const phase = still === undefined ? (timeSeconds / LOOP_SECONDS) * TAU : 0;
    draw(gl, scene, bg, open, phase);
  };

  const frame = (now: number) => {
    if (stopped || !running) return;
    render((now - t0) / 1000);
    raf = requestAnimationFrame(frame);
  };

  const start = () => {
    if (stopped || running || !animate) return;
    running = true;
    raf = requestAnimationFrame(frame);
  };
  const pause = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  const onVis = () => {
    if (document.hidden) pause();
    else start();
  };

  const ro = new ResizeObserver(() => {
    render(animate ? (performance.now() - t0) / 1000 : 0);
  });
  ro.observe(canvas);
  document.addEventListener("visibilitychange", onVis);
  render(0);
  start();

  return {
    loopSeconds: LOOP_SECONDS,
    render,
    stop() {
      stopped = true;
      pause();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/** Closed, unfold, hold on the capsule, fold, rest. Seamless at 0 and 1. */
function sampleOpen(t01: number): number {
  const u = ((t01 % 1) + 1) % 1;
  const hold = 0.13;
  const unfold = 0.39;
  const shown = 0.63;
  const folded = 0.89;
  if (u < hold) return 0;
  if (u < unfold) return smoother((u - hold) / (unfold - hold));
  if (u < shown) return 1;
  if (u < folded) return smoother(1 - (u - shown) / (folded - shown));
  return 0;
}

function smoother(x: number): number {
  const t = clamp01(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

function draw(
  gl: WebGL2RenderingContext,
  scene: ReturnType<typeof buildScene>,
  bg: ReturnType<typeof buildBackground>,
  open: number,
  phase: number,
) {
  const w = gl.canvas.width;
  const h = gl.canvas.height;
  gl.viewport(0, 0, w, h);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  bg.draw(w, h, open);

  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.BACK);
  gl.clear(gl.DEPTH_BUFFER_BIT);

  const elev = 0.46 + open * 0.14 + Math.sin(phase) * 0.012;
  const azim = 0.52 + Math.sin(phase) * 0.08;
  const dist = 6.3 + open * 2.15;
  const eye: Vec3 = [
    dist * Math.cos(elev) * Math.sin(azim),
    dist * Math.sin(elev) + 0.15,
    dist * Math.cos(elev) * Math.cos(azim),
  ];
  const view = lookAt(eye, [0, 0.02, 0], [0, 1, 0]);
  const proj = perspective(0.58, w / Math.max(1, h), 0.1, 40);
  const vp = multiply(proj, view);

  const sway = Math.sin(phase) * 0.06;
  const world = multiply(rotateY(sway), rotateX(open * 0.04));

  scene.begin(vp, eye);

  const atoms: Vec3[] = [];
  const hyds: Vec3[] = [];
  for (let i = 0; i < 6; i++) {
    const atom = atomAt(i, open);
    const hyd = hydrogenAt(i, open);
    atoms.push(atom);
    hyds.push(hyd);
    scene.mesh(scene.sphere, model(world, atom, CARBON_R), CARBON);
    scene.mesh(scene.sphere, model(world, hyd, HYDROGEN_R), HYDROGEN);
    stick(scene, world, atom, hyd, CARBON_R * 0.78, HYDROGEN_R * 0.7, 0.03, SINGLE);
  }

  for (let i = 0; i < 6; i++) {
    const a = atoms[i]!;
    const b = atoms[(i + 1) % 6]!;
    if (i % 2 === 0) {
      const bond = sub(b, a);
      const radial = norm(add(a, b));
      const inPlane = norm(cross(cross(bond, radial), bond));
      // Offset stays inside the carbon radius so both strands meet the atom.
      const gap = 0.09;
      const inset = 0.08;
      stick(scene, world, add(a, scale(inPlane, gap)), add(b, scale(inPlane, gap)), inset, inset, 0.03, DOUBLE);
      stick(scene, world, sub(a, scale(inPlane, gap)), sub(b, scale(inPlane, gap)), inset, inset, 0.03, DOUBLE);
    } else {
      stick(scene, world, a, b, CARBON_R * 0.82, CARBON_R * 0.82, 0.056, SINGLE);
    }
  }

  const ringFade = 1 - smoother(clamp01((open - 0.04) / 0.42));
  if (ringFade > 0.02) {
    // Aromatic torus: major radius 1 in the XY plane, scaled to sit inside the ring.
    scene.mesh(scene.torus, multiply(world, scaleM(0.74 * (1 + open * 0.22))), AROMATIC, {
      alpha: ringFade,
      depthWrite: ringFade > 0.72,
    });
    scene.mesh(scene.torus, multiply(world, scaleM(0.78 * (1 + open * 0.28))), AROMATIC, {
      alpha: ringFade * 0.28,
      additive: true,
    });
  }

  const appear = smoother(clamp01((open - 0.2) / 0.68));
  if (appear > 0.02) {
    const s = 1.02 + 0.22 * appear;
    const tilt = -0.18 + Math.sin(phase) * 0.025;
    const yaw = 0.42 + Math.sin(phase * 2) * 0.035;
    const rise = (1 - appear) * -0.08;
    const capM = multiply(world, multiply(translate(0, rise, 0.02), multiply(rotateX(tilt), multiply(rotateY(yaw), scaleM(s)))));
    const pass = { alpha: appear, depthWrite: appear > 0.72 };
    scene.mesh(scene.body, capM, BODY, pass);
    scene.mesh(scene.cap, capM, CAP, pass);
    if (appear > 0.62) {
      const bandM = multiply(capM, multiply(translate(0, 0.02, 0), rotateX(Math.PI / 2)));
      scene.mesh(scene.band, bandM, BAND);
    }
  }
}

function stick(
  scene: ReturnType<typeof buildScene>,
  world: Float32Array,
  a: Vec3,
  b: Vec3,
  insetA: number,
  insetB: number,
  radius: number,
  material: Mat,
) {
  const delta = sub(b, a);
  const len = Math.hypot(delta[0], delta[1], delta[2]);
  if (len < insetA + insetB + 0.02) return;
  const dir = scale(delta, 1 / len);
  const p0 = add(a, scale(dir, insetA));
  const p1 = sub(b, scale(dir, insetB));
  const span = len - insetA - insetB;
  const mid = mix(p0, p1, 0.5);
  const R = basisFromY(dir);
  const M = multiply(world, multiply(translate(mid[0], mid[1], mid[2]), multiply(R, scaleM(radius, span, radius))));
  scene.mesh(scene.cylinder, M, material);
}

function atomAt(i: number, open: number): Vec3 {
  const rest = atomRest(i);
  return hinge(rest, rest, open);
}

function hydrogenAt(i: number, open: number): Vec3 {
  const rest = atomRest(i);
  const radial = norm(rest);
  const hRest = scale(radial, HEX_R + CH_REACH);
  return hinge(hRest, rest, open);
}

function hinge(point: Vec3, rest: Vec3, open: number): Vec3 {
  const radial = norm(rest);
  const tangent = norm(cross([0, 0, 1], radial));
  const pivot = scale(radial, HEX_R + HINGE_EXTRA);
  // Swing the atom toward the camera, then bloom it outward so the ring
  // clearly opens around the capsule even in a single frame.
  const swung = add(rotAxis(sub(point, pivot), tangent, open * OPEN_ANGLE), pivot);
  const bloom = norm([swung[0], swung[1], 0]);
  return add(swung, scale(bloom, open * 0.78));
}

function atomRest(i: number): Vec3 {
  // Pointy top, matching the vault mark.
  const a = Math.PI / 2 + (i * Math.PI) / 3;
  return [Math.cos(a) * HEX_R, Math.sin(a) * HEX_R, 0];
}

function model(world: Float32Array, pos: Vec3, radius: number): Float32Array {
  return multiply(world, multiply(translate(pos[0], pos[1], pos[2]), scaleM(radius)));
}

/* --------------------------------- meshes --------------------------------- */

function buildScene(gl: WebGL2RenderingContext) {
  const prog = program(gl, MESH_VS, MESH_FS);
  const sphere = mesh(gl, prog, uvSphere(22, 36));
  const cylinder = mesh(gl, prog, cylinderMesh(28));
  const torus = mesh(gl, prog, torusMesh(1, 0.045, 72, 18));
  const body = mesh(gl, prog, capsuleBody());
  const cap = mesh(gl, prog, capsuleCap());
  const band = mesh(gl, prog, torusMesh(0.355, 0.058, 56, 16));

  const u = {
    vp: gl.getUniformLocation(prog, "uVP"),
    m: gl.getUniformLocation(prog, "uM"),
    n: gl.getUniformLocation(prog, "uN"),
    eye: gl.getUniformLocation(prog, "uEye"),
    albedo: gl.getUniformLocation(prog, "uAlbedo"),
    spec: gl.getUniformLocation(prog, "uSpec"),
    specPow: gl.getUniformLocation(prog, "uSpecPow"),
    glow: gl.getUniformLocation(prog, "uGlow"),
    coat: gl.getUniformLocation(prog, "uCoat"),
    warm: gl.getUniformLocation(prog, "uWarm"),
    alpha: gl.getUniformLocation(prog, "uAlpha"),
  };

  return {
    sphere,
    cylinder,
    torus,
    body,
    cap,
    band,
    begin(vp: Float32Array, eye: Vec3) {
      gl.useProgram(prog);
      gl.uniformMatrix4fv(u.vp, false, vp);
      gl.uniform3f(u.eye, eye[0], eye[1], eye[2]);
    },
    mesh(m: Mesh, modelM: Float32Array, material: Mat, pass?: { alpha?: number; additive?: boolean; depthWrite?: boolean }) {
      const alpha = pass?.alpha ?? 1;
      const additive = pass?.additive ?? false;
      const depthWrite = pass?.depthWrite ?? (!additive && alpha > 0.85);
      gl.bindVertexArray(m.vao);
      gl.uniformMatrix4fv(u.m, false, modelM);
      gl.uniformMatrix3fv(u.n, false, normalMatrix(modelM));
      gl.uniform3f(u.albedo, material.albedo[0], material.albedo[1], material.albedo[2]);
      gl.uniform3f(u.spec, material.spec[0], material.spec[1], material.spec[2]);
      gl.uniform1f(u.specPow, material.specPow);
      gl.uniform1f(u.glow, material.glow);
      gl.uniform1f(u.coat, material.coat);
      gl.uniform1f(u.warm, material.warm);
      gl.uniform1f(u.alpha, alpha);
      if (additive || alpha < 0.999) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      } else {
        gl.disable(gl.BLEND);
      }
      gl.depthMask(depthWrite);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    },
  };
}

function buildBackground(gl: WebGL2RenderingContext) {
  const prog = program(gl, BG_VS, BG_FS);
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  const buf = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  const uRes = gl.getUniformLocation(prog, "uRes");
  const uOpen = gl.getUniformLocation(prog, "uOpen");
  return {
    draw(w: number, h: number, open: number) {
      gl.useProgram(prog);
      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uOpen, open);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

type Geom = { pos: Float32Array; nrm: Float32Array; idx: Uint16Array };

function mesh(gl: WebGL2RenderingContext, prog: WebGLProgram, g: Geom): Mesh {
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  attrib(gl, prog, "aPos", g.pos, 3);
  attrib(gl, prog, "aNrm", g.nrm, 3);
  const ib = gl.createBuffer()!;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.idx, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, count: g.idx.length };
}

function attrib(gl: WebGL2RenderingContext, prog: WebGLProgram, name: string, data: Float32Array, size: number) {
  const buf = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, name);
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
}

function uvSphere(stacks: number, slices: number): Geom {
  const pos: number[] = [];
  const nrm: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= stacks; i++) {
    const phi = (i / stacks) * Math.PI;
    const sp = Math.sin(phi);
    const cp = Math.cos(phi);
    for (let j = 0; j <= slices; j++) {
      const th = (j / slices) * TAU;
      const x = sp * Math.cos(th);
      const y = cp;
      const z = sp * Math.sin(th);
      pos.push(x, y, z);
      nrm.push(x, y, z);
    }
  }
  const row = slices + 1;
  for (let i = 0; i < stacks; i++) {
    for (let j = 0; j < slices; j++) {
      const a = i * row + j;
      idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  }
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint16Array(idx) };
}

function cylinderMesh(slices: number): Geom {
  const pos: number[] = [];
  const nrm: number[] = [];
  const idx: number[] = [];
  for (let end = 0; end <= 1; end++) {
    const y = end - 0.5;
    for (let j = 0; j <= slices; j++) {
      const th = (j / slices) * TAU;
      const x = Math.cos(th);
      const z = Math.sin(th);
      pos.push(x, y, z);
      nrm.push(x, 0, z);
    }
  }
  const row = slices + 1;
  for (let j = 0; j < slices; j++) {
    idx.push(j, j + row, j + 1, j + 1, j + row, j + row + 1);
  }
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint16Array(idx) };
}

function torusMesh(R: number, r: number, major: number, minor: number): Geom {
  const pos: number[] = [];
  const nrm: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= major; i++) {
    const a = (i / major) * TAU;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    for (let j = 0; j <= minor; j++) {
      const b = (j / minor) * TAU;
      const cb = Math.cos(b);
      const sb = Math.sin(b);
      const rr = R + r * cb;
      pos.push(ca * rr, sa * rr, r * sb);
      nrm.push(ca * cb, sa * cb, sb);
    }
  }
  const row = minor + 1;
  for (let i = 0; i < major; i++) {
    for (let j = 0; j < minor; j++) {
      const a = i * row + j;
      idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint16Array(idx) };
}

/** Long gold shell: hemisphere base, then a straight body that tucks under the cap. */
function capsuleBody(): Geom {
  const r = 0.3;
  const south = -0.7;
  const neck = 0.12;
  const pts: { y: number; r: number }[] = [];
  const hemi = 20;
  for (let i = 0; i <= hemi; i++) {
    const phi = Math.PI - (i / hemi) * (Math.PI / 2);
    pts.push({ y: south + Math.cos(phi) * r, r: Math.sin(phi) * r });
  }
  const cyl = 18;
  for (let i = 1; i <= cyl; i++) {
    const y = south + ((neck - south) * i) / cyl;
    const tuck = smoother(clamp01(y / neck));
    pts.push({ y, r: r * (1 - tuck * 0.035) });
  }
  return lathe(pts, 48);
}

/** Teal cap: a lip at the rim, a straight sleeve, and a rounded crown. */
function capsuleCap(): Geom {
  const r = 0.332;
  const rim = -0.01;
  const crown = 0.4;
  const pts: { y: number; r: number }[] = [];
  const cyl = 16;
  for (let i = 0; i <= cyl; i++) {
    const y = rim + ((crown - rim) * i) / cyl;
    const lip = Math.exp(-(y - rim) * 18) * 0.026;
    pts.push({ y, r: r + lip });
  }
  const hemi = 20;
  for (let i = 1; i <= hemi; i++) {
    const phi = Math.PI / 2 - (i / hemi) * (Math.PI / 2);
    pts.push({ y: crown + Math.cos(phi) * r, r: Math.sin(phi) * r });
  }
  return lathe(pts, 48);
}

function lathe(pts: { y: number; r: number }[], slices: number): Geom {
  const rows = pts.map((p, i) => {
    const prev = pts[Math.max(0, i - 1)]!;
    const next = pts[Math.min(pts.length - 1, i + 1)]!;
    const dy = next.y - prev.y || 1e-5;
    return { y: p.y, r: p.r, rp: (next.r - prev.r) / dy };
  });
  const pos: number[] = [];
  const nrm: number[] = [];
  const idx: number[] = [];
  for (const row of rows) {
    const ny = -row.rp;
    const nl = Math.hypot(1, ny) || 1;
    for (let j = 0; j <= slices; j++) {
      const th = (j / slices) * TAU;
      const c = Math.cos(th);
      const s = Math.sin(th);
      pos.push(c * row.r, row.y, s * row.r);
      nrm.push(c / nl, ny / nl, s / nl);
    }
  }
  const rowN = slices + 1;
  for (let i = 0; i < rows.length - 1; i++) {
    for (let j = 0; j < slices; j++) {
      const a = i * rowN + j;
      idx.push(a, a + rowN, a + 1, a + 1, a + rowN, a + rowN + 1);
    }
  }
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint16Array(idx) };
}

/* --------------------------------- matrices -------------------------------- */

function identity(): Float32Array {
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
}

function multiply(a: Float32Array, b: Float32Array): Float32Array {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4]!;
    const b1 = b[c * 4 + 1]!;
    const b2 = b[c * 4 + 2]!;
    const b3 = b[c * 4 + 3]!;
    o[c * 4] = a[0]! * b0 + a[4]! * b1 + a[8]! * b2 + a[12]! * b3;
    o[c * 4 + 1] = a[1]! * b0 + a[5]! * b1 + a[9]! * b2 + a[13]! * b3;
    o[c * 4 + 2] = a[2]! * b0 + a[6]! * b1 + a[10]! * b2 + a[14]! * b3;
    o[c * 4 + 3] = a[3]! * b0 + a[7]! * b1 + a[11]! * b2 + a[15]! * b3;
  }
  return o;
}

function translate(x: number, y: number, z: number): Float32Array {
  const m = identity();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}

function scaleM(x: number, y = x, z = x): Float32Array {
  const m = identity();
  m[0] = x;
  m[5] = y;
  m[10] = z;
  return m;
}

function rotateX(a: number): Float32Array {
  const m = identity();
  const c = Math.cos(a);
  const s = Math.sin(a);
  m[5] = c;
  m[6] = s;
  m[9] = -s;
  m[10] = c;
  return m;
}

function rotateY(a: number): Float32Array {
  const m = identity();
  const c = Math.cos(a);
  const s = Math.sin(a);
  m[0] = c;
  m[2] = -s;
  m[8] = s;
  m[10] = c;
  return m;
}

function perspective(fov: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fov / 2);
  const nf = 1 / (near - far);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) * nf;
  m[11] = -1;
  m[14] = 2 * far * near * nf;
  return m;
}

function lookAt(eye: Vec3, target: Vec3, up: Vec3): Float32Array {
  const z = norm(sub(eye, target));
  const x = norm(cross(up, z));
  const y = cross(z, x);
  const m = identity();
  m[0] = x[0];
  m[1] = y[0];
  m[2] = z[0];
  m[4] = x[1];
  m[5] = y[1];
  m[6] = z[1];
  m[8] = x[2];
  m[9] = y[2];
  m[10] = z[2];
  m[12] = -dot(x, eye);
  m[13] = -dot(y, eye);
  m[14] = -dot(z, eye);
  return m;
}

function basisFromY(dir: Vec3): Float32Array {
  const y = dir;
  const tmp: Vec3 = Math.abs(y[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const x = norm(cross(tmp, y));
  const z = cross(x, y);
  const m = identity();
  m[0] = x[0];
  m[1] = x[1];
  m[2] = x[2];
  m[4] = y[0];
  m[5] = y[1];
  m[6] = y[2];
  m[8] = z[0];
  m[9] = z[1];
  m[10] = z[2];
  return m;
}

function normalMatrix(m: Float32Array): Float32Array {
  const a = [m[0]!, m[1]!, m[2]!, m[4]!, m[5]!, m[6]!, m[8]!, m[9]!, m[10]!];
  const a00 = a[0]!;
  const a01 = a[1]!;
  const a02 = a[2]!;
  const a10 = a[3]!;
  const a11 = a[4]!;
  const a12 = a[5]!;
  const a20 = a[6]!;
  const a21 = a[7]!;
  const a22 = a[8]!;
  const b01 = a22 * a11 - a12 * a21;
  const b11 = -a22 * a10 + a12 * a20;
  const b21 = a21 * a10 - a11 * a20;
  let det = a00 * b01 + a01 * b11 + a02 * b21;
  if (Math.abs(det) < 1e-8) det = det < 0 ? -1e-8 : 1e-8;
  det = 1 / det;
  const i00 = b01 * det;
  const i01 = (-a22 * a01 + a02 * a21) * det;
  const i02 = (a12 * a01 - a02 * a11) * det;
  const i10 = b11 * det;
  const i11 = (a22 * a00 - a02 * a20) * det;
  const i12 = (-a12 * a00 + a02 * a10) * det;
  const i20 = b21 * det;
  const i21 = (-a21 * a00 + a01 * a20) * det;
  const i22 = (a11 * a00 - a01 * a10) * det;
  return new Float32Array([i00, i10, i20, i01, i11, i21, i02, i12, i22]);
}

function add(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function scale(a: Vec3, s: number): Vec3 {
  return [a[0] * s, a[1] * s, a[2] * s];
}
function mix(a: Vec3, b: Vec3, t: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm(a: Vec3): Vec3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
function rotAxis(p: Vec3, axis: Vec3, ang: number): Vec3 {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const k = cross(axis, p);
  const d = dot(axis, p);
  return [
    p[0] * c + k[0] * s + axis[0] * d * (1 - c),
    p[1] * c + k[1] * s + axis[1] * d * (1 - c),
    p[2] * c + k[2] * s + axis[2] * d * (1 - c),
  ];
}

/* --------------------------------- shaders --------------------------------- */

const MESH_VS = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNrm;
uniform mat4 uVP;
uniform mat4 uM;
uniform mat3 uN;
out vec3 vN;
out vec3 vW;
void main() {
  vec4 w = uM * vec4(aPos, 1.0);
  vW = w.xyz;
  vN = uN * aNrm;
  gl_Position = uVP * w;
}`;

const MESH_FS = `#version 300 es
precision highp float;
in vec3 vN;
in vec3 vW;
uniform vec3 uEye;
uniform vec3 uAlbedo;
uniform vec3 uSpec;
uniform float uSpecPow;
uniform float uGlow;
uniform float uCoat;
uniform float uWarm;
uniform float uAlpha;
out vec4 fragColor;

void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(uEye - vW);
  vec3 L1 = normalize(vec3(-0.34, 0.88, 0.42));
  vec3 L2 = normalize(vec3(0.7, 0.18, 0.42));
  vec3 L3 = normalize(vec3(0.05, 0.4, -0.9));

  float wrap = clamp(dot(N, L1) * 0.55 + 0.45, 0.0, 1.0);
  float fill = clamp(dot(N, L2) * 0.5 + 0.5, 0.0, 1.0);
  float back = clamp(dot(N, L3), 0.0, 1.0);
  vec3 H = normalize(L1 + V);
  float dh = clamp(dot(N, H), 0.0, 1.0);
  float spec = pow(dh, uSpecPow);
  float wide = pow(dh, 11.0);
  float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.5);

  vec3 col;
  if (uWarm > 0.5) {
    // Keep the lit body on capsule gold; gloss sits on top as a soft highlight.
    float shade = clamp(dot(N, L1) * 0.32 + 0.9, 0.0, 1.08);
    col = uAlbedo * shade;
    col += uSpec * spec * 0.38;
    col += vec3(1.0, 0.97, 0.9) * wide * 0.06;
    col += vec3(1.0, 0.95, 0.82) * fres * 0.1;
  } else {
    vec3 amb = vec3(0.045, 0.07, 0.09);
    vec3 key = vec3(1.02, 0.98, 0.94);
    vec3 fillCol = vec3(0.14, 0.4, 0.42);
    col = uAlbedo * amb;
    col += uAlbedo * wrap * key;
    col += uAlbedo * fill * fillCol * 0.42;
    col += uAlbedo * back * vec3(0.9, 0.76, 0.42) * 0.1;
    col += uSpec * spec * (0.4 + 0.75 * uCoat);
    col += uSpec * wide * uCoat * 0.2;
    col += mix(vec3(0.2, 0.78, 0.74), uSpec, 0.55) * fres * (0.08 + 0.28 * uCoat);
  }

  vec3 R = reflect(-V, N);
  float sky = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 env = mix(vec3(0.02, 0.05, 0.09), vec3(0.45, 0.78, 0.75), sky);
  env = mix(env, vec3(0.9, 0.76, 0.45), smoothstep(0.05, 0.7, -R.y) * (0.35 + 0.65 * uWarm));
  col += env * fres * (0.04 + 0.22 * uCoat);
  col += uAlbedo * uGlow;
  if (uWarm < 0.5) col = col / (1.0 + col * 0.08);
  fragColor = vec4(col, uAlpha);
}`;

const BG_VS = `#version 300 es
layout(location = 0) in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const BG_FS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uOpen;
out vec4 fragColor;

float hexGrid(vec2 p) {
  p *= 7.2;
  vec2 s = vec2(1.7320508, 1.0);
  vec2 h = s * 0.5;
  vec2 a = mod(p, s) - h;
  vec2 b = mod(p - h, s) - h;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  vec2 q = abs(g);
  float d = max(q.x * 0.8660254 + q.y * 0.5, q.y);
  return smoothstep(0.028, 0.0, abs(d - 0.48));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = uv * 2.0 - 1.0;
  p.x *= uRes.x / uRes.y;
  float r = length(p);
  vec3 navy = mix(vec3(0.075, 0.176, 0.322), vec3(0.024, 0.067, 0.122), smoothstep(0.05, 1.2, r));
  float teal = exp(-dot(p - vec2(-0.25, 0.32), p - vec2(-0.25, 0.32)) * 1.7);
  float gold = exp(-dot(p - vec2(0.32, -0.38), p - vec2(0.32, -0.38)) * 2.1);
  navy += vec3(0.055, 0.624, 0.604) * teal * 0.2;
  navy += vec3(0.863, 0.741, 0.427) * gold * (0.045 + 0.09 * uOpen);
  float shade = exp(-pow(length((p - vec2(0.0, -0.06)) * vec2(0.95, 1.45)) * 1.7, 2.0));
  navy *= mix(1.0, 0.78, shade * 0.65);
  navy += vec3(0.173, 0.62, 0.6) * hexGrid(p) * 0.035;
  fragColor = vec4(navy, 1.0);
}`;

function program(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const prog = gl.createProgram()!;
  gl.attachShader(prog, shader(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, shader(gl, gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(prog, 0, "aPos");
  gl.bindAttribLocation(prog, 1, "aNrm");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog) || "shader link failed");
  }
  return prog;
}

function shader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh) || "shader compile failed");
  }
  return sh;
}
