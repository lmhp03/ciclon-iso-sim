import * as k from "file:///C:/Users/Luis%20Herazo/.gemini/config/skills/anatomy/kit/iso-kit.mjs";

const WIDTH = 680;
const HEIGHT = 520;

const PLATE = { x: -126, y: -66, w: 252, d: 132, r: 8 };
const PLATE_H = 12;
const FOOT_H = 6;
const CX = 0;
const CY = 5;

const P = k.fitProjection(
  [
    ...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0),
    [-68, -25, 210],
    [68, -25, 210],
    [CX, CY, 210],
    [CX, CY, -110],
    [-95, CY - 20, 160],
  ],
  WIDTH,
  HEIGHT,
  { pad: 28, azimuth: 42, elevation: 30 }
);

const at = (pt) => k.iso(pt, P);
const depth = (pt) => k.depthOf(pt, P);

console.log("Center screen pos at Z=100:", at([CX, CY, 100]));
console.log("Depth of center:", depth([CX, CY, 100]));
console.log("Depth of cut 1 (theta=0, R=38):", depth([CX + 38, CY, 100]));
console.log("Depth of cut 2 (theta=90, R=38):", depth([CX, CY + 38, 100]));
console.log("Depth of rear wall (theta=225, R=38):", depth([CX - 27, CY - 27, 100]));
