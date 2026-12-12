// generate.mjs - Build script for Cyclonic Separator Anatomy Figure
import { writeFileSync, readFileSync } from "node:fs";
import vm from "node:vm";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "file:///C:/Users/Luis%20Herazo/.gemini/config/skills/anatomy/kit/iso-kit.mjs";
import * as A from "file:///C:/Users/Luis%20Herazo/.gemini/config/skills/anatomy/kit/audit.mjs";

const HERE = "C:/LM Proyectos/separador-ciclonico-anatomy";

// Física: usa el motor del simulador (js/cyclone-engine.js). Stairmand AE, Dc = 76 mm, aire a 20 °C, ρp = 1800 kg/m³.
const ENGINE_SRC = readFileSync("C:/LM Proyectos/separador-ciclonico-anatomy/js/cyclone-engine.js", "utf8");
const PHYSICS_SRC = `
  const FAM = CycloneSim.FAMILIES.stairmand, DC = 0.076, RHO_P = 1800;
  const AIR = CycloneSim.airProps(20, 101.325);
  const FEED_D50 = 4.0, FEED_SG = 2.5; // alimentación lognormal en masa (µm)
  function computePhysics(v) {
    const dpc = CycloneSim.cutSize(FAM, DC, v, RHO_P, AIR, true).dpc_m * 1e6;
    const dP = 0.5 * AIR.rho_g * v * v * CycloneSim.velocityHeads(FAM);
    const g_force = Math.round((v * v) / (DC / 2) / 9.80665);
    let num = 0, den = 0;
    for (let i = -40; i <= 40; i++) {
      const z = i / 10, w = Math.exp(-0.5 * z * z);
      const d = FEED_D50 * Math.exp(Math.log(FEED_SG) * z);
      num += w / (1 + Math.pow(dpc / d, 2));
      den += w;
    }
    return { v, g_force, d50: dpc.toFixed(2), eta: (100 * num / den).toFixed(1), deltaP: (dP / 1000).toFixed(2) };
  }
`;
const ENGINE_WIN = {};
vm.runInNewContext(ENGINE_SRC, { window: ENGINE_WIN, Math, console });
const NOMINAL = new Function("CycloneSim", PHYSICS_SRC + "; return computePhysics(22);")(ENGINE_WIN.CycloneSim);
const Q_NOM_M3H = (22 * 0.5 * 0.076 * 0.2 * 0.076 * 3600).toFixed(1);

const theme = "light";

const WIDTH = 680;
const HEIGHT = 520;

// Dimensions & Coordinates
const PLATE = { x: -120, y: -70, w: 240, d: 140, r: 10 };
const PLATE_H = 14;
const FOOT_H = 6;

const CX = 0;
const CY = 4;

// Proporciones Stairmand (H/Dc = 4.0) con Dc = 76 mm visual.
// El ciclón se apoya sobre la placa base (tapa en z = 0): pedestal, tolva, válvula, cono, cuerpo y escape.
const Dc = 76;
const Z_BASE = 0;                        // tapa de la placa base
const Z_HOPPER_BOT = 5;                  // fondo de la tolva (sobre el pedestal)
const Z_HOPPER_TOP = 35;                 // boca de la tolva
const Z_VALVE_BOT = 38;                  // válvula rotativa (tras el collar)
const Z_VALVE_TOP = 62;
const Z_CONE_BOT = 67;                   // cono (tras la brida)
const Z_CONE_TOP = Z_CONE_BOT + 190;     // hc = 2.5*Dc = 190
const Z_BARREL_TOP = Z_CONE_TOP + 114;   // h = 1.5*Dc = 114
const Z_VF_BOT = Z_BARREL_TOP - 38;      // S = 0.5*Dc = 38 bajo la tapa
const Z_EXHAUST_TOP = Z_BARREL_TOP + 30;

// Radios Stairmand: De = 0.5*Dc, B = 0.375*Dc
const R_BARREL = 38; // Dc/2
const R_BARREL_IN = 35;
const R_CONE_BOT = 14.25; // B/2 = 0.375*Dc/2
const R_CONE_BOT_IN = 11.75;
const R_VF = 19; // De/2 = 0.5*Dc/2
const R_VF_IN = 17;

const POST_L = [-66, CY];
const POST_R = [66, CY];
const POST_TOP = Z_BARREL_TOP - 41; // por debajo del ducto de entrada (z = Z_BARREL_TOP - 37)
const POST_R_VAL = 4.2;

const P = k.fitProjection(
  [
    ...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0),
    [POST_L[0], POST_L[1], POST_TOP + 4],
    [POST_R[0], POST_R[1], POST_TOP + 4],
    [CX, CY, Z_EXHAUST_TOP + 8],
    [CX, CY, Z_HOPPER_BOT - 6],
    [-94, CY - 24, Z_BARREL_TOP + 4],
    [-128, CY, Z_BARREL_TOP - 28],
    [CX + R_BARREL + 4, CY + R_BARREL + 4, Z_BARREL_TOP],
  ],
  WIDTH,
  HEIGHT,
  { pad: 26, azimuth: 42, elevation: 30 }
);

const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const depth = (x, y, z = 0) => k.depthOf([x, y, z], P);
const byDepth = (pts) => [...pts].sort((a, b) => depth(a[0], a[1], a[2] || 0) - depth(b[0], b[1], b[2] || 0));

function poly3(pts) {
  return "M" + pts.map(p => at(p).map(v => v.toFixed(2)).join(",")).join("L") + "Z";
}

function line3(pts) {
  return "M" + pts.map(p => at(p).map(v => v.toFixed(2)).join(",")).join("L");
}

function rCone(z) {
  if (z >= Z_CONE_TOP) return R_BARREL;
  const t = (z - Z_CONE_BOT) / (Z_CONE_TOP - Z_CONE_BOT);
  return R_CONE_BOT + t * (R_BARREL - R_CONE_BOT);
}

function rConeIn(z) {
  if (z >= Z_CONE_TOP) return R_BARREL_IN;
  const t = (z - Z_CONE_BOT) / (Z_CONE_TOP - Z_CONE_BOT);
  return R_CONE_BOT_IN + t * (R_BARREL_IN - R_CONE_BOT_IN);
}

// ======================= REGISTRO DE PIEZAS (auditoría) =======================
// Cada sólido se dibuja con el kit y se registra con su forma real; A.settle calcula el orden de pintado.
const R = A.recorder(P);
const record = R.solid;

const EXTRA = []; // capas decorativas sin forma sólida (halo, líneas de corriente, caras del corte, partículas)
function item(name, atPt, svg, shapes) {
  const it = R.put({ name, at: atPt, piece: "fig", shapes });
  it.svg = svg;
  return it;
}
const cylItem = (name, owner, cx, cy, r, z, h, style, { steps = 32, bevel = 0, extra = "", bias = 0 } = {}) =>
  item(name, [cx, cy, z + h / 2], S(k.cylinder(cx, cy, r, z, h, P, steps, bevel), style) + extra,
    [record(A.cylinder(cx, cy, r, z, h, { name, owner }))]);
const slabItem = (name, owner, plan, z, h, style, { steps = 8, bevel = 0, extra = "", bias = 0 } = {}) =>
  item(name, [plan.x + plan.w / 2, plan.y + plan.d / 2, z + h / 2], S(k.slabOf(plan, z, h, P, steps, bevel), style) + extra,
    [record(A.slab(plan, z, h, { name, owner }, steps))]);
function cPoly(ri, ro, a0, a1, n = 48) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([CX + ro * Math.cos(a), CY + ro * Math.sin(a)]); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; pts.push([CX + ri * Math.cos(a), CY + ri * Math.sin(a)]); }
  return pts;
}
const cItem = (name, owner, ri, ro, z, h, style, { a0 = Math.PI / 2, a1 = Math.PI * 2, extra = "", bias = 0 } = {}) => {
  const poly = cPoly(ri, ro, a0, a1);
  return item(name, [CX, CY, z + h / 2], S(k.extrude(poly, z, h, P, { convex: false }), style) + extra,
    [record(A.extruded(poly, z, h, { name, owner }))]);
};

// Cono en rebanadas de altura SLICE_H (la forma registrada del casco); los anillos de sujeción apoyan en ellas.
const CONE_SLICES = 19;
const SLICE_H = (Z_CONE_TOP - Z_CONE_BOT) / CONE_SLICES;
const Z_LOW_CLAMP = 146;
const RING_LOW_Z = 147;
const Z_HIGH_CLAMP = 314;
const RING_H = 6;
const A_BACK0 = (42 + 90) * Math.PI / 180;   // mitad trasera del casco vista desde la cámara (azimut 42°)
const A_BACK1 = (42 + 270) * Math.PI / 180;

// 1. PLACA BASE
function registerPlate() {
  EXTRA.push({ key: -1e9, svg: `<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>` });

  k.corners(PLATE, 22).forEach(([x, y], i) => {
    cylItem(`stand.foot${i}.flange`, `foot${i}`, x, y, 7, -PLATE_H - FOOT_H, 1.8, { tone: "lo" }, { steps: 28 });
    cylItem(`stand.foot${i}.pad`, `foot${i}`, x, y, 5.4, -PLATE_H - FOOT_H + 1.8, FOOT_H - 1.8, { tone: "mid" }, { steps: 28 });
  });

  const screws = k.corners(PLATE, 10);
  const plateExtra =
    L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }) +
    L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }) +
    D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 });
  slabItem("stand.plate", "plate", PLATE, -PLATE_H, PLATE_H, { tone: "mid" }, { steps: 8, bevel: 1.6, extra: plateExtra });

  const strip = { x: PLATE.x + 16, y: PLATE.y + PLATE.d - 14, w: PLATE.w - 32, d: 7, r: 1 };
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [1.8, 3.4], P);
  slabItem("stand.strip", "strip", strip, 0, 0.6, { tone: "lo", crease: "none" }, {
    steps: 3,
    extra: L(ticks.minor, { tone: "lo" }) + L(ticks.major, { tone: "mid" }) +
      D([at([strip.x + 2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2, strip.y + 3.5, 0.6])], { size: 0.45 }),
  });

  const label = { x: 24, y: 28, w: 84, d: 18, r: 1.5 };
  slabItem("stand.label", "label", label, 0, 0.8, { tone: "mid", crease: "none" }, {
    steps: 3,
    extra:
      L(k.planOutline(k.insetPlan(label, 1.6), 0.8, P), { tone: "faint" }) +
      D([
        at([label.x + 3, label.y + 3, 0.8]),
        at([label.x + label.w - 3, label.y + 3, 0.8]),
        at([label.x + 3, label.y + label.d - 3, 0.8]),
        at([label.x + label.w - 3, label.y + label.d - 3, 0.8]),
      ], { size: 0.4 }) +
      k.faceTextSvg(k.topMatrix([label.x + 5, label.y + 4.5], 0.8, P, "x"), "STAIRMAND AE · Dc = 76 mm", { size: 2.7, tone: "hi" }) +
      k.faceTextSvg(k.topMatrix([label.x + 5, label.y + 9], 0.8, P, "x"), `v_in = 22 m/s · Q = ${Q_NOM_M3H} m³/h`, { size: 2.3, tone: "mid" }) +
      k.faceTextSvg(k.topMatrix([label.x + 5, label.y + 13.5], 0.8, P, "x"), `d50 = ${NOMINAL.d50} µm · ΔP = ${NOMINAL.deltaP} kPa`, { size: 2.3, tone: "lo" }),
  });
}

// 2. POSTES Y ABRAZADERAS (cada brazo llega a tocar el anillo que abraza el casco)
function registerPosts() {
  const rings = [
    { id: "low", zc: Z_LOW_CLAMP, rz: RING_LOW_Z, ri: rCone(RING_LOW_Z + SLICE_H / 2) },
    { id: "high", zc: Z_HIGH_CLAMP, rz: Z_HIGH_CLAMP + 1, ri: R_BARREL },
  ];
  for (const [side, [px, py]] of [["L", POST_L], ["R", POST_R]]) {
    const owner = `post.${side}`;
    const bolts = [0, 1, 2, 3].map((i) => at([px + 5.5 * Math.cos(i * Math.PI / 2), py + 5.5 * Math.sin(i * Math.PI / 2), 5]));
    cylItem(`${owner}.collar`, owner, px, py, 7.5, 0, 5, { tone: "mid" }, { steps: 28, extra: D(bolts, { size: 0.45 }) });
    [[5, Z_LOW_CLAMP], [Z_LOW_CLAMP + 8, Z_HIGH_CLAMP], [Z_HIGH_CLAMP + 8, POST_TOP]].forEach(([z0, z1], i) =>
      cylItem(`${owner}.rod${i}`, owner, px, py, POST_R_VAL, z0, z1 - z0, { tone: "mid", crease: "none" }, { steps: 28 }));
    cylItem(`${owner}.cap`, owner, px, py, 5, POST_TOP, 2.5, { tone: "mid" }, { steps: 28 });
    for (const rg of rings) {
      const clamp = { x: px - 6, y: py - 6, w: 12, d: 12, r: 2 };
      slabItem(`${owner}.clamp.${rg.id}`, owner, clamp, rg.zc, 8, { tone: "mid" }, { steps: 3, bevel: 0.5 });
      const tx = px < 0 ? px - 9 : px + 9;
      cylItem(`${owner}.screw.${rg.id}`, owner, tx, py, 3, rg.zc + 1, 6, { tone: "mid" }, {
        steps: 20,
        extra: L(k.knurl(tx, py, 3, rg.zc + 1, rg.zc + 7, 18, P), { tone: "lo" }),
      });
    }
  }
  for (const rg of rings) {
    const owner = `bracket.${rg.id}`;
    const ro = rg.ri + 3.5;
    cItem(`${owner}.ringBack`, owner, rg.ri, ro, rg.rz, RING_H, { tone: "mid" }, { a0: A_BACK0, a1: A_BACK1 });
    cItem(`${owner}.ringFrontR`, owner, rg.ri, ro, rg.rz, RING_H, { tone: "mid" }, { a0: A_BACK1, a1: Math.PI * 2 });
    cItem(`${owner}.ringFrontL`, owner, rg.ri, ro, rg.rz, RING_H, { tone: "mid" }, { a0: Math.PI / 2, a1: A_BACK0 });
    const armL = { x: POST_L[0] + 6, y: CY - 2.25, w: -ro - (POST_L[0] + 6), d: 4.5, r: 1.5 };
    const armR = { x: ro, y: CY - 4.5, w: POST_R[0] - 6 - ro, d: 4.5, r: 1.5 };
    slabItem(`${owner}.armL`, owner, armL, rg.zc + 2, 4, { tone: "mid", crease: "none" }, { steps: 2 });
    slabItem(`${owner}.armR`, owner, armR, rg.zc + 2, 4, { tone: "mid", crease: "none" }, { steps: 2 });
  }
}

// 3. TOLVA, VÁLVULA Y BRIDA DE DESCARGA
function registerHopper() {
  const o = "hopper";
  cylItem("hopper.cup", o, CX, CY, 18, Z_HOPPER_BOT - 5, 5, { tone: "mid" }, {
    bevel: 0.6,
    extra: D([at([CX - 17, CY, Z_HOPPER_BOT]), at([CX + 17, CY, Z_HOPPER_BOT])], { size: 0.45 }),
  });

  // Vaso de vidrio con el lecho de polvo, la regla y sus marcas (una sola pieza: el lecho se ve a través del vidrio)
  const A0 = 0.2;
  const onJar = (a, z) => [CX + 16 * Math.cos(a), CY + 16 * Math.sin(a), z];
  const dustDots = [];
  for (let dz = 2; dz <= 12; dz += 2.5) {
    for (let a = 0; a < Math.PI * 2; a += 0.8) {
      const r = 4 + (dz * 7) % 9;
      dustDots.push(at([CX + r * Math.cos(a + dz), CY + r * Math.sin(a + dz), Z_HOPPER_BOT + dz]));
    }
  }
  const ticks = [];
  for (let z = Z_HOPPER_BOT + 6; z <= Z_HOPPER_TOP - 6; z += 6) {
    const major = ((z - (Z_HOPPER_BOT + 6)) % 12 === 0);
    ticks.push(line3([onJar(A0, z), onJar(A0 + (major ? 0.34 : 0.2), z)]));
  }
  const jarSvg =
    S(k.cylinder(CX, CY, 16, Z_HOPPER_BOT, Z_HOPPER_TOP - Z_HOPPER_BOT, P, 36, 0.5), { tone: "lo" }) +
    L(line3([[CX - 15.6, CY, Z_HOPPER_BOT + 4], [CX - 15.6, CY, Z_HOPPER_TOP - 4]]), { tone: "faint" }) +
    L(line3([[CX + 15.6, CY, Z_HOPPER_BOT + 4], [CX + 15.6, CY, Z_HOPPER_TOP - 4]]), { tone: "faint" }) +
    S(k.cylinder(CX, CY, 15.5, Z_HOPPER_BOT, 14, P, 32, 0.4), { tone: "hi", lit: true }) +
    D(dustDots, { size: 0.35, tone: "lo" }) +
    L(line3([onJar(A0, Z_HOPPER_BOT), onJar(A0, Z_HOPPER_TOP + 1.5)]), { tone: "mid" }) +
    L(ticks.join(""), { tone: "mid" });
  item("hopper.jar", [CX, CY, (Z_HOPPER_BOT + Z_HOPPER_TOP) / 2], jarSvg, [
    record(A.cylinder(CX, CY, 16, Z_HOPPER_BOT, Z_HOPPER_TOP - Z_HOPPER_BOT, { name: "hopper.glass", owner: o })),
    record(A.cylinder(CX, CY, 15.5, Z_HOPPER_BOT, 14, { name: "hopper.bed", owner: o })),
  ]);

  cylItem("hopper.collar", o, CX, CY, 18, Z_HOPPER_TOP, 3, { tone: "mid" }, { steps: 32 });
  const hx = CX + 17, hy = CY + 2, hz = Z_VALVE_BOT + 12;
  item("hopper.valve", [CX, CY, (Z_VALVE_BOT + Z_VALVE_TOP) / 2],
    S(k.cylinder(CX, CY, 17, Z_VALVE_BOT, Z_VALVE_TOP - Z_VALVE_BOT, P, 32, 0.6), { tone: "mid" }) +
    L(k.sideArc(CX, CY, 17, Z_VALVE_BOT + 12, P, 24), { tone: "faint" }) +
    S(k.cylinder(hx, hy, 7, hz - 7, 4, P, 28), { tone: "mid" }) +
    L(k.knurl(hx, hy, 7, hz - 7, hz - 3, 24, P), { tone: "lo" }) +
    L(k.lineOnTop([hx - 4, hy], [hx + 6, hy], hz - 3, P), { tone: "hi" }) +
    D([at([hx, hy, hz - 3])], { size: 0.5, tone: "hi" }),
    [record(A.cylinder(CX, CY, 17, Z_VALVE_BOT, Z_VALVE_TOP - Z_VALVE_BOT, { name: "hopper.valve", owner: o })),
     record(A.cylinder(hx, hy, 7, hz - 7, 4, { name: "hopper.wheel", owner: o }))]);

  const flangeBolts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    flangeBolts.push(at([CX + 17.5 * Math.cos(a), CY + 17.5 * Math.sin(a), Z_CONE_BOT]));
  }
  cylItem("hopper.flange", o, CX, CY, 20, Z_CONE_BOT - 5, 5, { tone: "mid" }, { steps: 36, bevel: 0.6, extra: D(flangeBolts, { size: 0.45 }) });
}

// 4. CASCO DEL CICLÓN (corte): el dibujo interior y la forma de su mitad trasera
function registerShell() {
  const shapes = [];
  for (let i = 0; i < CONE_SLICES; i++) {
    const z0 = Z_CONE_BOT + i * SLICE_H, zm = z0 + SLICE_H / 2;
    shapes.push(record(A.extruded(cPoly(rConeIn(zm), rCone(zm), A_BACK0, A_BACK1), z0, SLICE_H, { name: `shell.cone${i}`, owner: "shell" })));
  }
  shapes.push(record(A.extruded(cPoly(R_BARREL_IN, R_BARREL, A_BACK0, A_BACK1), Z_CONE_TOP, Z_BARREL_TOP - Z_CONE_TOP, { name: "shell.barrel", owner: "shell" })));
  item("shell.interior", [CX, CY, (Z_CONE_BOT + Z_BARREL_TOP) / 2], buildCycloneInterior(), shapes);
}

// 5. BUSCADOR DE VÓRTICE, TAPA, ESCAPE Y DUCTO DE ENTRADA
function registerTop() {
  const holePts = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    holePts.push(at([CX + R_VF_IN * Math.cos(a), CY + R_VF_IN * Math.sin(a), Z_VF_BOT]));
  }
  const vfExtra =
    L(k.ring(CX, CY, R_VF, Z_VF_BOT, P, 36), { tone: "hi" }) +
    L(k.ring(CX, CY, R_VF_IN, Z_VF_BOT, P, 36), { tone: "mid" }) +
    `<path class="iso-shade" data-shade="0" d="M${holePts.map(p => p.map(v => v.toFixed(2)).join(",")).join("L")}Z"/>` +
    L([Z_VF_BOT + 18, Z_VF_BOT + 36].map(z => k.sideArc(CX, CY, R_VF, z, P, 24)).join(""), { tone: "faint" });
  cylItem("vf.tube", "vf", CX, CY, R_VF, Z_VF_BOT, Z_BARREL_TOP - Z_VF_BOT, { tone: "hi", lit: true }, { steps: 36, bevel: 0.5, extra: vfExtra });

  const coverBolts = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    coverBolts.push(at([CX + 39 * Math.cos(a), CY + 39 * Math.sin(a), Z_BARREL_TOP + 5]));
  }
  cylItem("cover.plate", "cover", CX, CY, 43, Z_BARREL_TOP, 5, { tone: "mid" }, { steps: 40, bevel: 0.6, extra: D(coverBolts, { size: 0.45 }) });

  cylItem("exhaust.spool", "exhaust", CX, CY, R_VF, Z_BARREL_TOP + 5, Z_EXHAUST_TOP - Z_BARREL_TOP - 5, { tone: "mid" }, {
    steps: 36, bevel: 0.5,
    extra: L(k.sideArc(CX, CY, R_VF, Z_BARREL_TOP + 18, P, 24), { tone: "faint" }),
  });
  const exBolts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    exBolts.push(at([CX + 22.5 * Math.cos(a), CY + 22.5 * Math.sin(a), Z_EXHAUST_TOP + 6]));
  }
  cylItem("exhaust.flange", "exhaust", CX, CY, 26, Z_EXHAUST_TOP, 6, { tone: "mid" }, {
    steps: 36, bevel: 0.6,
    extra:
      D(exBolts, { size: 0.45 }) +
      L(k.ring(CX, CY, R_VF_IN, Z_EXHAUST_TOP + 6, P, 36), { tone: "hi" }) +
      L(line3([[CX, CY, Z_EXHAUST_TOP + 6], [CX, CY, Z_EXHAUST_TOP + 22]]), { tone: "lit", free: true }) +
      L(line3([[CX - 3, CY, Z_EXHAUST_TOP + 16], [CX, CY, Z_EXHAUST_TOP + 22], [CX + 3, CY, Z_EXHAUST_TOP + 16]]), { tone: "lit", free: true }),
  });

  // Ducto de entrada tangencial por la izquierda (toca la pared exterior del casco en x = -R_BARREL)
  const inZ0 = Z_BARREL_TOP - 19 - 18;
  const inZ1 = Z_BARREL_TOP - 19 + 18;
  const inH = inZ1 - inZ0;
  const inX0 = -86;
  const inD = 16;
  const inY0 = CY - 8;
  slabItem("duct.body", "duct", { x: inX0, y: inY0, w: -R_BARREL - inX0, d: inD, r: 1.5 }, inZ0, inH, { tone: "mid" }, { steps: 4, bevel: 0.6 });
  slabItem("duct.flange", "duct", { x: inX0 - 4.5, y: inY0 - 3, w: 4.5, d: inD + 6, r: 2 }, inZ0 - 3, inH + 6, { tone: "mid" }, {
    steps: 3, bevel: 0.5,
    extra: D([
      at([inX0 - 2, inY0 - 1, inZ0 - 1]),
      at([inX0 - 2, inY0 + inD + 1, inZ0 - 1]),
      at([inX0 - 2, inY0 - 1, inZ1 + 1]),
      at([inX0 - 2, inY0 + inD + 1, inZ1 + 1]),
    ], { size: 0.45 }),
  });
  const tapX = inX0 + 16, tapY = inY0 + inD / 2;
  cylItem("duct.tap", "duct", tapX, tapY, 3.2, inZ1, 6, { tone: "mid" }, { steps: 20 });
  cylItem("duct.tap.top", "duct", tapX, tapY, 2, inZ1 + 6, 4, { tone: "hi" }, {
    steps: 16,
    extra: L(line3([[tapX, tapY, inZ1 + 10], [tapX, tapY, inZ1 + 16]]), { tone: "lo" }),
  });
}

// 4. CYCLONE INTERNAL CAVITY & REAR WALLS
function buildCycloneInterior() {
  const out = [];
  const steps = 18;
  const th0 = Math.PI * 0.5;
  const th1 = Math.PI * 2.0;
  
  // Conical inner section (Z_CONE_BOT to Z_CONE_TOP)
  for (let i = 0; i < steps; i++) {
    const aA = th0 + (i / steps) * (th1 - th0);
    const aB = th0 + ((i + 1) / steps) * (th1 - th0);

    const rB = R_CONE_BOT_IN;
    const pB1 = [CX + rB * Math.cos(aA), CY + rB * Math.sin(aA), Z_CONE_BOT];
    const pB2 = [CX + rB * Math.cos(aB), CY + rB * Math.sin(aB), Z_CONE_BOT];

    const rT = R_BARREL_IN;
    const pT1 = [CX + rT * Math.cos(aA), CY + rT * Math.sin(aA), Z_CONE_TOP];
    const pT2 = [CX + rT * Math.cos(aB), CY + rT * Math.sin(aB), Z_CONE_TOP];

    const zM = Z_CONE_BOT + (Z_CONE_TOP - Z_CONE_BOT) * 0.35;
    const rM = rConeIn(zM);
    const pM1 = [CX + rM * Math.cos(aA), CY + rM * Math.sin(aA), zM];
    const pM2 = [CX + rM * Math.cos(aB), CY + rM * Math.sin(aB), zM];

    const midAngle = (aA + aB) / 2;
    const lit = -Math.cos(midAngle - 0.7);
    const shadeTone = lit > 0.4 ? "3" : lit > 0 ? "2" : lit > -0.4 ? "1" : "0";

    const dLower = poly3([pB1, pB2, pM2, pM1]);
    const dUpper = poly3([pM1, pM2, pT2, pT1]);

    out.push(`<path class="iso-shade" data-shade="${shadeTone}" d="${dLower}"/>`);
    out.push(`<path class="iso-shade" data-shade="${shadeTone}" d="${dUpper}"/>`);
    out.push(L(line3([pB1, pT1]), { tone: "faint" }));
  }
  
  // Cylindrical inner barrel section (Z_CONE_TOP to Z_BARREL_TOP)
  for (let i = 0; i < steps; i++) {
    const aA = th0 + (i / steps) * (th1 - th0);
    const aB = th0 + ((i + 1) / steps) * (th1 - th0);
    const r = R_BARREL_IN;
    
    const pB1 = [CX + r * Math.cos(aA), CY + r * Math.sin(aA), Z_CONE_TOP];
    const pB2 = [CX + r * Math.cos(aB), CY + r * Math.sin(aB), Z_CONE_TOP];
    const pT1 = [CX + r * Math.cos(aA), CY + r * Math.sin(aA), Z_BARREL_TOP];
    const pT2 = [CX + r * Math.cos(aB), CY + r * Math.sin(aB), Z_BARREL_TOP];
    
    const midAngle = (aA + aB) / 2;
    const lit = -Math.cos(midAngle - 0.7);
    const shadeTone = lit > 0.4 ? "3" : lit > 0 ? "2" : lit > -0.4 ? "1" : "0";
    
    const dQuad = poly3([pB1, pB2, pT2, pT1]);
    out.push(`<path class="iso-shade" data-shade="${shadeTone}" d="${dQuad}"/>`);
    out.push(L(line3([pB1, pT1]), { tone: "faint" }));
  }
  
  // Circumferential guide seams
  const seamZ = [
    Z_CONE_BOT,
    Z_CONE_BOT + (Z_CONE_TOP - Z_CONE_BOT) * 0.25,
    Z_CONE_BOT + (Z_CONE_TOP - Z_CONE_BOT) * 0.65,
    Z_CONE_TOP,
    Z_CONE_TOP + (Z_BARREL_TOP - Z_CONE_TOP) * 0.35,
    Z_CONE_TOP + (Z_BARREL_TOP - Z_CONE_TOP) * 0.75
  ];
  for (const z of seamZ) {
    const arcPts = [];
    const r = rConeIn(z);
    for (let i = 0; i <= steps; i++) {
      const a = th0 + (i / steps) * (th1 - th0);
      arcPts.push([CX + r * Math.cos(a), CY + r * Math.sin(a), z]);
    }
    out.push(L(line3(arcPts), { tone: "lo" }));
  }
  
  return out.join("");
}

// 6. RANKINE VORTEX STREAMLINES
function buildVortexStreamlines() {
  const out = [];

  // Outer descending free vortex: 3 helical streamlines
  const outerLines = [];
  for (let s = 0; s < 3; s++) {
    const startAngle = (s / 3) * Math.PI * 2;
    const pts = [];
    const n = 120;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const z = Z_BARREL_TOP - t * (Z_BARREL_TOP - Z_CONE_BOT);
      const r = (rConeIn(z) - 2.8);
      const theta = startAngle + t * 4.2 * Math.PI * 2;
      pts.push([CX + r * Math.cos(theta), CY + r * Math.sin(theta), z]);
    }
    outerLines.push(`<path class="iso-line outer-vortex-flow" data-tone="mid" data-flow="true" data-free="" d="${line3(pts)}"/>`);

    // Direction arrow
    const pArrow = pts[Math.floor(n * 0.5)];
    const pNext = pts[Math.floor(n * 0.5) + 2];
    const s1 = at(pArrow);
    const s2 = at(pNext);
    const dx = s2[0] - s1[0];
    const dy = s2[1] - s1[1];
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const vx = -uy;
    const vy = ux;
    const arrowD = `M${(s2[0] - 5*ux + 3*vx).toFixed(2)},${(s2[1] - 5*uy + 3*vy).toFixed(2)}L${s2[0].toFixed(2)},${s2[1].toFixed(2)}L${(s2[0] - 5*ux - 3*vx).toFixed(2)},${(s2[1] - 5*uy - 3*vy).toFixed(2)}`;
    outerLines.push(`<path class="iso-line" data-tone="mid" data-free="" d="${arrowD}"/>`);
  }
  out.push(outerLines.join(""));

  // Inner ascending forced vortex core (high speed upward core)
  const innerLines = [];
  for (let s = 0; s < 2; s++) {
    const startAngle = s * Math.PI;
    const pts = [];
    const n = 140;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const z = Z_CONE_BOT + t * (Z_VF_BOT - Z_CONE_BOT);
      const r = 5.2 + t * 7.5;
      const theta = startAngle + t * 7.0 * Math.PI * 2;
      pts.push([CX + r * Math.cos(theta), CY + r * Math.sin(theta), z]);
    }
    innerLines.push(`<path class="iso-line inner-vortex-flow" data-tone="lit" data-flow="true" data-free="" style="stroke-width:1.1px" d="${line3(pts)}"/>`);
    
    // Upward arrow
    const pArrow = pts[Math.floor(n * 0.4)];
    const pNext = pts[Math.floor(n * 0.4) + 2];
    const s1 = at(pArrow);
    const s2 = at(pNext);
    const dx = s2[0] - s1[0];
    const dy = s2[1] - s1[1];
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const vx = -uy;
    const vy = ux;
    const arrowD = `M${(s2[0] - 5*ux + 3*vx).toFixed(2)},${(s2[1] - 5*uy + 3*vy).toFixed(2)}L${s2[0].toFixed(2)},${s2[1].toFixed(2)}L${(s2[0] - 5*ux - 3*vx).toFixed(2)},${(s2[1] - 5*uy - 3*vy).toFixed(2)}`;
    innerLines.push(`<path class="iso-line" data-tone="lit" data-free="" d="${arrowD}"/>`);
  }
  out.push(innerLines.join(""));
  
  // Locus of Zero Vertical Velocity (LZVV) dividing boundary
  const lzvvPtsL = [];
  const lzvvPtsR = [];
  for (let z = Z_CONE_BOT; z <= Z_VF_BOT; z += 10) {
    const r = (R_VF_IN - 0.5) * (0.6 + 0.4 * ((z - Z_CONE_BOT) / (Z_VF_BOT - Z_CONE_BOT)));
    lzvvPtsL.push([CX - r, CY, z]);
    lzvvPtsR.push([CX + r, CY, z]);
  }
  out.push(`<path class="iso-line" data-tone="faint" data-dotted="true" data-free="" d="${line3(lzvvPtsL)}"/>`);
  out.push(`<path class="iso-line" data-tone="faint" data-dotted="true" data-free="" d="${line3(lzvvPtsR)}"/>`);
  
  return out.join("");
}

// 7. CUTAWAY FOREGROUND SECTION FACES & EXTERIOR SHELL
function buildCutawayForeground() {
  const out = [];
  
  // Cut plane 1 (at theta = 0, along +X axis, Y = CY)
  const cp1_pts = [
    [CX + R_BARREL, CY, Z_BARREL_TOP],
    [CX + R_BARREL_IN, CY, Z_BARREL_TOP],
    [CX + R_BARREL_IN, CY, Z_CONE_TOP],
    [CX + R_CONE_BOT_IN, CY, Z_CONE_BOT],
    [CX + R_CONE_BOT, CY, Z_CONE_BOT],
    [CX + R_BARREL, CY, Z_CONE_TOP],
  ];
  out.push(`<polygon class="iso-shade" data-shade="2" points="${cp1_pts.map(p => at(p).map(v => v.toFixed(2)).join(",")).join(" ")}"/>`);
  out.push(L(poly3(cp1_pts), { tone: "hi" }));
  for (let z = Z_CONE_BOT + 8; z < Z_BARREL_TOP; z += 10) {
    const rIn = rConeIn(z);
    const rOut = rCone(z);
    out.push(L(line3([[CX + rIn, CY, z], [CX + rOut, CY, z]]), { tone: "faint" }));
  }
  
  // Cut plane 2 (at theta = 90 deg, along +Y axis, X = CX)
  const cp2_pts = [
    [CX, CY + R_BARREL, Z_BARREL_TOP],
    [CX, CY + R_BARREL_IN, Z_BARREL_TOP],
    [CX, CY + R_BARREL_IN, Z_CONE_TOP],
    [CX, CY + R_CONE_BOT_IN, Z_CONE_BOT],
    [CX, CY + R_CONE_BOT, Z_CONE_BOT],
    [CX, CY + R_BARREL, Z_CONE_TOP],
  ];
  out.push(`<polygon class="iso-shade" data-shade="3" points="${cp2_pts.map(p => at(p).map(v => v.toFixed(2)).join(",")).join(" ")}"/>`);
  out.push(L(poly3(cp2_pts), { tone: "hi" }));
  for (let z = Z_CONE_BOT + 8; z < Z_BARREL_TOP; z += 10) {
    const rIn = rConeIn(z);
    const rOut = rCone(z);
    out.push(L(line3([[CX, CY + rIn, z], [CX, CY + rOut, z]]), { tone: "faint" }));
  }
  
  // Outer cylindrical barrel shell lines
  out.push(L(line3([[CX, CY + R_BARREL, Z_BARREL_TOP], [CX, CY + R_BARREL, Z_CONE_TOP]]), { tone: "mid" }));
  out.push(L(line3([[CX - R_BARREL, CY, Z_BARREL_TOP], [CX - R_BARREL, CY, Z_CONE_TOP]]), { tone: "mid" }));
  out.push(L(line3([[CX, CY - R_BARREL, Z_BARREL_TOP], [CX, CY - R_BARREL, Z_CONE_TOP]]), { tone: "mid" }));
  out.push(L(line3([[CX + R_BARREL, CY, Z_BARREL_TOP], [CX + R_BARREL, CY, Z_CONE_TOP]]), { tone: "mid" }));
  
  // Outer conical shell silhouette lines
  out.push(L(line3([[CX, CY + R_BARREL, Z_CONE_TOP], [CX, CY + R_CONE_BOT, Z_CONE_BOT]]), { tone: "mid" }));
  out.push(L(line3([[CX - R_BARREL, CY, Z_CONE_TOP], [CX - R_CONE_BOT, CY, Z_CONE_BOT]]), { tone: "mid" }));
  out.push(L(line3([[CX, CY - R_BARREL, Z_CONE_TOP], [CX, CY - R_CONE_BOT, Z_CONE_BOT]]), { tone: "mid" }));
  out.push(L(line3([[CX + R_BARREL, CY, Z_CONE_TOP], [CX + R_CONE_BOT, CY, Z_CONE_BOT]]), { tone: "mid" }));
  
  // True silhouette edges of the shell (view azimuth +/- 90 deg), where the joint rings land
  for (const sa of [(42 + 90) * Math.PI / 180, (42 - 90) * Math.PI / 180]) {
    const ex = CX + R_BARREL * Math.cos(sa), ey = CY + R_BARREL * Math.sin(sa);
    out.push(L(line3([[ex, ey, Z_CONE_TOP], [ex, ey, Z_BARREL_TOP]]), { tone: "mid" }));
    out.push(L(line3([[ex, ey, Z_CONE_TOP], [CX + R_CONE_BOT * Math.cos(sa), CY + R_CONE_BOT * Math.sin(sa), Z_CONE_BOT]]), { tone: "mid" }));
  }
  out.push(L(k.sideArc(CX, CY, R_CONE_BOT, Z_CONE_BOT, P, 24), { tone: "mid" }));

  // Cone to barrel joint seam ring
  out.push(L(k.sideArc(CX, CY, R_BARREL, Z_CONE_TOP, P, 32), { tone: "mid" }));
  
  return out.join("");
}

// 8. PARTICLES (PARTICULAS DINAMICAS)
function buildParticles() {
  const out = [];

  // Group A: Inlet feed (entering horizontally at high velocity)
  // Inlet centerline at Z = Z_BARREL_TOP - a/2 = Z_BARREL_TOP - 19
  const inletZ = Z_BARREL_TOP - 19;
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const x = -126 + t * 34;
    const y = CY + (i % 2 ? 4 : -4);
    const z = inletZ + ((i % 3) - 1) * 9;
    out.push(`<circle class="iso-particle inlet-p" data-p="${i}" data-t="${t.toFixed(3)}" cx="${at([x, y, z])[0].toFixed(2)}" cy="${at([x, y, z])[1].toFixed(2)}" r="1.6" fill="var(--anatomy-strong)" stroke="var(--anatomy-paper)" stroke-width="0.5"/>`);
  }

  // Group B: Outer wall helical swirl
  for (let i = 0; i < 14; i++) {
    const t = (i + 1) / 15;
    const z = Z_BARREL_TOP - t * (Z_BARREL_TOP - Z_CONE_BOT);
    const r = (rConeIn(z) - 1.2);
    const theta = -Math.PI / 2 + t * 4.2 * Math.PI * 2;
    const x = CX + r * Math.cos(theta);
    const y = CY + r * Math.sin(theta);
    out.push(`<circle class="iso-particle wall-p" data-p="${i + 6}" data-t="${t.toFixed(3)}" cx="${at([x, y, z])[0].toFixed(2)}" cy="${at([x, y, z])[1].toFixed(2)}" r="1.5" fill="var(--anatomy-strong)" stroke="var(--anatomy-paper)" stroke-width="0.5"/>`);
  }

  // Group C: Underflow falling into hopper
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const z = Z_CONE_BOT - t * (Z_CONE_BOT - Z_HOPPER_TOP);
    const r = 2.5 + (i % 3) * 1.5;
    const a = i * 1.6;
    const x = CX + r * Math.cos(a);
    const y = CY + r * Math.sin(a);
    out.push(`<circle class="iso-particle fall-p" data-p="${i + 20}" data-t="${t.toFixed(3)}" cx="${at([x, y, z])[0].toFixed(2)}" cy="${at([x, y, z])[1].toFixed(2)}" r="1.4" fill="var(--anatomy-strong)" stroke="var(--anatomy-paper)" stroke-width="0.4"/>`);
  }

  return `<g class="iso-particles-layer">${out.join("")}</g>`;
}

// ENSAMBLADO: se registran las piezas, el kit fija el orden de pintado y se audita con --audit
function buildFigure() {
  registerPlate();
  registerPosts();
  registerHopper();
  registerShell();
  registerTop();
  A.settle(R, P);
  const keyOf = (name) => R.items.find((it) => it.name === name).key;
  EXTRA.push({ key: keyOf("vf.tube") + 0.001, svg: buildVortexStreamlines() });
  EXTRA.push({ key: keyOf("cover.plate") - 0.001, svg: buildCutawayForeground() });
  EXTRA.push({ key: 1e9, svg: buildParticles() });
  R.items.sort((x, y) => x.key - y.key);
  A.auditOrExit(R, P, {});

  return k.figureSvg({
    body: [...R.items.map((it) => ({ key: it.key, svg: it.svg })), ...EXTRA].sort((x, y) => x.key - y.key).map((it) => it.svg).join(""),
    width: WIDTH,
    height: HEIGHT,
    label: "Separador ciclónico con corte transversal mostrando el doble vórtice de Rankine",
  });
}

const svg = buildFigure();

// CONTROLS HTML
const CONTROLS_HTML = `
<div class="iso-controls-panel" role="group" aria-label="Controles del Separador Ciclónico">
  <div class="iso-ctrl-row">
    <div class="iso-ctrl-label">
      <span class="iso-ctrl-title">Velocidad Entrada (v<sub>in</sub>):</span>
      <span class="iso-ctrl-value" id="val-vin">22.0 m/s</span>
    </div>
    <div class="iso-slider-container">
      <button type="button" class="iso-ctrl-btn" id="btn-dec" title="Reducir velocidad (-2 m/s)">−2</button>
      <input type="range" class="iso-range" id="vin-slider" min="10" max="36" step="0.5" value="22" aria-label="Control deslizante de velocidad de entrada">
      <button type="button" class="iso-ctrl-btn" id="btn-inc" title="Aumentar velocidad (+2 m/s)">+2</button>
    </div>
  </div>
  <div class="iso-ctrl-row iso-ctrl-presets-row">
    <div class="iso-preset-group">
      <span class="iso-sublabel">PREAJUSTES:</span>
      <button type="button" class="iso-preset-btn" data-v="12">12 m/s (Baja)</button>
      <button type="button" class="iso-preset-btn active" data-v="22">22 m/s (Nominal)</button>
      <button type="button" class="iso-preset-btn" data-v="32">32 m/s (Alta)</button>
    </div>
    <button type="button" class="iso-tour-btn" id="btn-tour" data-tour="on" title="Activar / Desactivar oscilación automática">
      <span class="iso-tour-dot"></span>
      <span class="iso-tour-text">Tour Auto: ON</span>
    </button>
  </div>
  <div class="iso-ctrl-row iso-ctrl-stats-row">
    <span class="iso-stat"><span class="iso-stat-k">G<sub>pared</sub></span><span class="iso-stat-v" id="stat-g">${NOMINAL.g_force} g</span></span>
    <span class="iso-stat"><span class="iso-stat-k">d<sub>50</sub></span><span class="iso-stat-v" id="stat-d50">${NOMINAL.d50} µm</span></span>
    <span class="iso-stat"><span class="iso-stat-k">η</span><span class="iso-stat-v" id="stat-eta">${NOMINAL.eta}%</span></span>
    <span class="iso-stat"><span class="iso-stat-k">ΔP</span><span class="iso-stat-v" id="stat-dp">${NOMINAL.deltaP} kPa</span></span>
  </div>
</div>
`;

// LIVE JAVASCRIPT LOGIC
const liveScript = `
(function() {
  const AZIMUTH = 42;
  const ELEVATION = 30;
  const RADIANS = Math.PI / 180;
  const UNIT = Math.sqrt(1.6);
  function cameraOf({ scale, azimuth = AZIMUTH, elevation = ELEVATION }) {
    const a = azimuth * RADIANS;
    const e = elevation * RADIANS;
    return { sinA: Math.sin(a), cosA: Math.cos(a), sinE: Math.sin(e), cosE: Math.cos(e), k: scale * UNIT };
  }
  function iso([x, y, z], projection) {
    const { origin } = projection;
    const { sinA, cosA, sinE, cosE, k } = cameraOf(projection);
    return [origin[0] + (x * sinA - y * cosA) * k, origin[1] + ((x * cosA + y * sinA) * sinE - z * cosE) * k];
  }

  const plate = document.querySelector(".iso-plate");
  const stage = document.querySelector(".iso-stage");
  const readout = document.querySelector(".iso-plate-corner[data-corner='readout']");
  const particles = Array.from(document.querySelectorAll(".iso-particle"));
  const outFlows = Array.from(document.querySelectorAll(".outer-vortex-flow"));
  const inFlows = Array.from(document.querySelectorAll(".inner-vortex-flow"));

  const slider = document.getElementById("vin-slider");
  const valVin = document.getElementById("val-vin");
  const btnDec = document.getElementById("btn-dec");
  const btnInc = document.getElementById("btn-inc");
  const btnTour = document.getElementById("btn-tour");
  const presetBtns = Array.from(document.querySelectorAll(".iso-preset-btn"));
  const statG = document.getElementById("stat-g");
  const statD50 = document.getElementById("stat-d50");
  const statEta = document.getElementById("stat-eta");
  const statDp = document.getElementById("stat-dp");

  let vIn = 22.0;       // nominal inlet velocity m/s
  let targetV = 22.0;
  let last = 0;
  let clock = 0;
  let touring = true;
  let held = false;

  ${PHYSICS_SRC}

  function updateReadout(p) {
    if (readout) {
      const short = "v_in " + p.v.toFixed(1) + " m/s";
      if (readout.textContent !== short) readout.textContent = short;
    }
    if (valVin) valVin.textContent = p.v.toFixed(1) + " m/s";
    if (statG) statG.textContent = p.g_force + " g";
    if (statD50) statD50.textContent = p.d50 + " µm";
    if (statEta) statEta.textContent = p.eta + "%";
    if (statDp) statDp.textContent = p.deltaP + " kPa";
  }

// Particle stream dynamic repositioning using inlined iso([x, y, z], P)
const P = { origin: [${P.origin[0].toFixed(4)}, ${P.origin[1].toFixed(4)}], scale: ${P.scale.toFixed(6)}, azimuth: 42, elevation: 30 };
const CX = ${CX}, CY = ${CY};
const Z_BARREL_TOP = ${Z_BARREL_TOP};
const Z_CONE_BOT = ${Z_CONE_BOT};
const Z_HOPPER_TOP = ${Z_HOPPER_TOP};
const inletZ = Z_BARREL_TOP - 19; // inlet centerline

function rConeIn(z) {
  if (z >= ${Z_CONE_TOP}) return ${R_BARREL_IN};
  const t = (z - ${Z_CONE_BOT}) / (${Z_CONE_TOP} - ${Z_CONE_BOT});
  return ${R_CONE_BOT_IN} + t * (${R_BARREL_IN} - ${R_CONE_BOT_IN});
}

function animateParticles(dt) {
  clock += dt * (vIn / 22.0);

  particles.forEach(el => {
    const idx = parseInt(el.getAttribute("data-p"), 10);
    if (idx < 6) {
      // Inlet stream
      const t = (parseFloat(el.getAttribute("data-t")) + clock * 0.9) % 1.0;
      const x = -126 + t * 34;
      const y = CY + (idx % 2 ? 4 : -4);
      const z = inletZ + ((idx % 3) - 1) * 9;
      const pt = iso([x, y, z], P);
      el.setAttribute("cx", pt[0].toFixed(2));
      el.setAttribute("cy", pt[1].toFixed(2));
    } else if (idx < 20) {
      // Wall spiral
      const baseT = parseFloat(el.getAttribute("data-t"));
      const t = (baseT + clock * 0.35) % 1.0;
      const z = Z_BARREL_TOP - t * (Z_BARREL_TOP - Z_CONE_BOT);
      const r = rConeIn(z) - 1.2;
      const theta = -Math.PI / 2 + t * 4.2 * Math.PI * 2;
      const x = CX + r * Math.cos(theta);
      const y = CY + r * Math.sin(theta);
      const pt = iso([x, y, z], P);
      el.setAttribute("cx", pt[0].toFixed(2));
      el.setAttribute("cy", pt[1].toFixed(2));
    } else {
      // Underflow fall
      const baseT = parseFloat(el.getAttribute("data-t"));
      const t = (baseT + clock * 0.5) % 1.0;
      const z = Z_CONE_BOT - t * (Z_CONE_BOT - Z_HOPPER_TOP);
      const r = 2.5 + (idx % 3) * 1.5;
      const a = idx * 1.6 + clock * 2.0;
      const x = CX + r * Math.cos(a);
      const y = CY + r * Math.sin(a);
      const pt = iso([x, y, z], P);
      el.setAttribute("cx", pt[0].toFixed(2));
      el.setAttribute("cy", pt[1].toFixed(2));
    }
  });
}

function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  
  if (touring) {
    targetV = 22.0 + 8.0 * Math.sin(now * 0.001);
  }
  
  // Smooth follow
  vIn += (targetV - vIn) * Math.min(1.0, dt * 6.0);
  
  const phys = computePhysics(vIn);
  updateReadout(phys);
  animateParticles(dt);
  
  // Synchronize slider and preset UI
    if (slider && document.activeElement !== slider) {
      slider.value = vIn.toFixed(1);
    }
    presetBtns.forEach(btn => {
      const val = parseFloat(btn.getAttribute("data-v"));
      btn.classList.toggle("active", Math.abs(val - vIn) < 1.5);
    });
    if (btnTour) {
      btnTour.setAttribute("data-tour", touring ? "on" : "off");
      const tourText = btnTour.querySelector(".iso-tour-text");
      if (tourText) tourText.textContent = touring ? "Tour Auto: ON" : "Tour Auto: PAUSA";
    }
    
    // Update flow dash speeds
    const flowDur = (1.6 / (vIn / 22.0)).toFixed(2) + "s";
    outFlows.forEach(f => f.style.animationDuration = flowDur);
    const coreDur = (0.8 / (vIn / 22.0)).toFixed(2) + "s";
    inFlows.forEach(f => f.style.animationDuration = coreDur);
    
    requestAnimationFrame(tick);
  }

  // Pointer drag on stage
  function setFromPointer(e) {
    const rect = stage.getBoundingClientRect();
    const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    targetV = 10.0 + relX * 26.0;
  }

  stage.addEventListener("pointerdown", e => {
    held = true;
    touring = false;
    stage.setPointerCapture?.(e.pointerId);
    setFromPointer(e);
  });

  stage.addEventListener("pointermove", e => {
    if (!held) return;
    setFromPointer(e);
  });

  const release = () => {
    held = false;
    setTimeout(() => { if (!held && !document.activeElement?.matches("input")) touring = true; }, 4000);
  };

  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);

  // Slider interaction
  if (slider) {
    slider.addEventListener("input", e => {
      touring = false;
      targetV = parseFloat(e.target.value);
      vIn = targetV;
    });
    slider.addEventListener("change", release);
  }

  // Preset buttons
  presetBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      touring = false;
      targetV = parseFloat(btn.getAttribute("data-v"));
      release();
    });
  });

  // Tour toggle button
  if (btnTour) {
    btnTour.addEventListener("click", () => {
      touring = !touring;
      if (touring) held = false;
    });
  }

  // Inc / Dec buttons
  if (btnDec) {
    btnDec.addEventListener("click", () => {
      touring = false;
      targetV = Math.max(10.0, targetV - 2.0);
      release();
    });
  }
  if (btnInc) {
    btnInc.addEventListener("click", () => {
      touring = false;
      targetV = Math.min(36.0, targetV + 2.0);
      release();
    });
  }

  // Mouse wheel on stage and plate
  if (plate) {
    plate.addEventListener("wheel", e => {
      e.preventDefault();
      touring = false;
      targetV = Math.max(10.0, Math.min(36.0, targetV - e.deltaY * 0.03));
      release();
    }, { passive: false });
  }

  // Keyboard arrows and space
  stage.addEventListener("keydown", e => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      touring = false;
      targetV = Math.min(36.0, targetV + 2.0);
      release();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      touring = false;
      targetV = Math.max(10.0, targetV - 2.0);
      release();
    } else if (e.key === " ") {
      e.preventDefault();
      touring = !touring;
    }
  });

  requestAnimationFrame(tick);
})();
`;

const EXTRA_CSS = `
.iso-particle {
  transition: r 0.2s;
}
.iso-stage:hover .iso-particle {
  filter: drop-shadow(0 1px 2px rgba(0,0,0,0.25));
}
.iso-plate {
  cursor: ew-resize;
  user-select: none;
}
.iso-controls-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 14px;
  padding: 12px 16px;
  background: var(--anatomy-shade-3);
  border: 1px solid var(--anatomy-lo);
  border-radius: 4px;
  font-family: var(--anatomy-mono);
  user-select: none;
}
.iso-ctrl-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.iso-ctrl-label {
  display: flex;
  align-items: center;
  gap: 10px;
}
.iso-ctrl-title {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--anatomy-strong);
  text-transform: uppercase;
}
.iso-ctrl-value {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--anatomy-hi);
  font-variant-numeric: tabular-nums;
  background: var(--anatomy-paper);
  padding: 2px 8px;
  border-radius: 3px;
  border: 1px solid var(--anatomy-lo);
}
.iso-slider-container {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 220px;
}
.iso-range {
  -webkit-appearance: none;
  appearance: none;
  flex: 1;
  height: 6px;
  background: var(--anatomy-shade-1);
  border: 1px solid var(--anatomy-lo);
  border-radius: 3px;
  outline: none;
  cursor: ew-resize;
}
.iso-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--anatomy-hi);
  border: 2px solid var(--anatomy-paper);
  box-shadow: 0 1px 3px rgba(0,0,0,0.25);
  cursor: ew-resize;
  transition: transform 0.1s ease;
}
.iso-range::-webkit-slider-thumb:hover {
  transform: scale(1.2);
}
.iso-range::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--anatomy-hi);
  border: 2px solid var(--anatomy-paper);
  box-shadow: 0 1px 3px rgba(0,0,0,0.25);
  cursor: ew-resize;
}
.iso-ctrl-btn {
  font-family: var(--anatomy-mono);
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  background: var(--anatomy-paper);
  color: var(--anatomy-text);
  border: 1px solid var(--anatomy-mid);
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.12s ease;
}
.iso-ctrl-btn:hover {
  background: var(--anatomy-hi);
  color: var(--anatomy-paper);
  border-color: var(--anatomy-hi);
}
.iso-ctrl-presets-row {
  border-top: 1px dashed var(--anatomy-lo);
  padding-top: 8px;
  font-size: 11px;
}
.iso-ctrl-stats-row {
  border-top: 1px dashed var(--anatomy-lo);
  padding-top: 8px;
  justify-content: space-around;
  gap: 8px;
}
.iso-stat {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  font-variant-numeric: tabular-nums;
}
.iso-stat-k {
  font-size: 10px;
  color: var(--anatomy-muted);
}
.iso-stat-v {
  font-size: 12px;
  font-weight: 700;
  color: var(--anatomy-strong);
}
.iso-preset-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.iso-sublabel {
  font-size: 10px;
  color: var(--anatomy-muted);
  letter-spacing: 0.05em;
  margin-right: 4px;
}
.iso-preset-btn {
  font-family: var(--anatomy-mono);
  font-size: 10.5px;
  padding: 3px 8px;
  background: var(--anatomy-paper);
  color: var(--anatomy-text);
  border: 1px solid var(--anatomy-lo);
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.12s ease;
}
.iso-preset-btn:hover {
  border-color: var(--anatomy-hi);
  color: var(--anatomy-strong);
}
.iso-preset-btn.active {
  background: var(--anatomy-hi);
  color: var(--anatomy-paper);
  border-color: var(--anatomy-hi);
  font-weight: 600;
}
.iso-tour-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--anatomy-mono);
  font-size: 10.5px;
  padding: 3px 10px;
  background: var(--anatomy-paper);
  color: var(--anatomy-text);
  border: 1px solid var(--anatomy-lo);
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.12s ease;
}
.iso-tour-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--anatomy-lo);
  transition: background 0.2s ease;
}
.iso-tour-btn[data-tour="on"] .iso-tour-dot {
  background: var(--anatomy-green);
  box-shadow: 0 0 5px var(--anatomy-green);
}
.iso-tour-btn[data-tour="on"] {
  border-color: var(--anatomy-green);
  color: var(--anatomy-strong);
}
.iso-stage {
  touch-action: none;
  cursor: ew-resize;
  outline: none;
}
.iso-stage:focus-visible {
  box-shadow: 0 0 0 2px var(--anatomy-hi);
}
`;

const body = k.plateHtml({
  fig: "FIG. 1",
  title: "SEPARADOR CICLÓNICO // DOBLE VÓRTICE DE RANKINE",
  hint: "ARRASTRA PARA REGULAR v_in",
  readout: "v_in 22.0 m/s",
  keys: [
    { mark: "raised", label: "Vórtice Libre Exterior: flujo descendente tangencial (vθ ∝ 1/r, vz < 0)" },
    { mark: "lit", label: "Vórtice Forzado Interior: núcleo ascendente de alta velocidad (vθ = ωr, vz > 0)" },
    { mark: "flat", label: "Partículas / Inercia: separación centrífuga radial hacia la tolva inferior" },
    { mark: "dim", label: "Vortex Finder: tubo axial que bloquea el cortocircuito directo hacia la chimenea" },
  ],
  caption: "Separador ciclónico industrial de alta eficiencia tipo Stairmand en corte transversal a 90°. El gas cargado ingresa tangencialmente por la tobera superior acelerando en un vórtice exterior helicoidal libre. La aceleración centrífuga (hasta >1200 g) proyecta las partículas densas contra la pared interior del cilindro y del cono convergente, perdiendo momento cinético y decantando hacia la tolva sellada con válvula rotativa. Cerca del eje central, la contrapresión axial invierte el flujo en un vórtice forzado interior que asciende velozmente hacia el vortex finder y la descarga superior limpia.",
  body: `<div class="iso-stage" tabindex="0" role="region" aria-label="Separador ciclónico interactivo: arrastra horizontalmente para variar la velocidad">${svg}</div>${CONTROLS_HTML}`,
});

const pageContent = k.pageHtml({
  title: "Separador Ciclónico // Doble Vórtice de Rankine (Anatomy)",
  theme,
  body: `<style>${EXTRA_CSS}</style>${body}`,
  script: ENGINE_SRC + ";\n" + liveScript,
  width: 720,
});

const outPath = process.env.OUTPUT_FILE || join(HERE, "index.html");
const formattedContent = pageContent.replace(/>\s*</g, '>\n<');
writeFileSync(outPath, formattedContent, "utf8");
console.log("Successfully wrote index.html! Bytes:", formattedContent.length);
