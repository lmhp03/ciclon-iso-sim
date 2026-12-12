import { writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "file:///C:/Users/Luis%20Herazo/.gemini/config/skills/anatomy/kit/iso-kit.mjs";
import { kitScript } from "file:///C:/Users/Luis%20Herazo/.gemini/config/skills/anatomy/scripts/inline-kit.mjs";

console.log("Building Cyclonic Separator Anatomy Figure...");

const WIDTH = 680;
const HEIGHT = 520;

// Dimensions & Coordinates
const PLATE = { x: -128, y: -68, w: 256, d: 136, r: 8 };
const PLATE_H = 12;
const FOOT_H = 6;

const CX = 0;
const CY = 4;

const Z_BASE = 0;
const Z_HOPPER_BOT = -106;
const Z_HOPPER_TOP = -72;
const Z_VALVE_BOT = -72;
const Z_VALVE_TOP = -48;
const Z_CONE_BOT = -48;
const Z_CONE_TOP = 65;
const Z_BARREL_TOP = 160;
const Z_VF_BOT = 105;
const Z_EXHAUST_TOP = 196;

const R_BARREL = 38;
const R_BARREL_IN = 35;
const R_CONE_BOT = 15;
const R_CONE_BOT_IN = 12.5;
const R_VF = 19;
const R_VF_IN = 17;

const POST_L = [-66, -18];
const POST_R = [66, -18];
const POST_TOP = 205;
const POST_R_VAL = 4.2;

const P = k.fitProjection(
  [
    ...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0),
    [POST_L[0], POST_L[1], POST_TOP + 4],
    [POST_R[0], POST_R[1], POST_TOP + 4],
    [CX, CY, Z_EXHAUST_TOP + 8],
    [CX, CY, Z_HOPPER_BOT - 6],
    [-94, CY - 24, Z_BARREL_TOP + 4],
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

console.log("Projection fitted successfully. Origin:", P.origin, "Scale:", P.scale);
