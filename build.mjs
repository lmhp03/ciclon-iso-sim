import * as k from "file:///C:/Users/Luis%20Herazo/.gemini/config/skills/anatomy/kit/iso-kit.mjs";
import * as lathe from "file:///C:/Users/Luis%20Herazo/.gemini/config/skills/anatomy/kit/lathe.mjs";

console.log("Checking projection...");
const WIDTH = 680;
const HEIGHT = 500;

// Base plate and overall bounding box
const PLATE = { x: -125, y: -65, w: 250, d: 130, r: 8 };
const PLATE_H = 12;
const FOOT_H = 6;

const P = k.fitProjection(
  [
    ...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0),
    [-65, -25, 220],
    [65, -25, 220],
    [0, 5, 205],
    [0, 5, -110],
    [-95, 20, 160],
  ],
  WIDTH,
  HEIGHT,
  { pad: 32, azimuth: 42, elevation: 30 }
);

console.log("Projection scale:", P.scale, "origin:", P.origin);
