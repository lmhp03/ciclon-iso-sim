import * as k from "file:///C:/Users/Luis%20Herazo/.gemini/config/skills/anatomy/kit/iso-kit.mjs";
import * as lathe from "file:///C:/Users/Luis%20Herazo/.gemini/config/skills/anatomy/kit/lathe.mjs";

const WIDTH = 680;
const HEIGHT = 520;

// Base plate
const PLATE = { x: -126, y: -66, w: 252, d: 132, r: 8 };
const PLATE_H = 12;
const FOOT_H = 6;

// Center of cyclone
const CX = 0;
const CY = 5;

// Heights
const Z_BASE = 0;
const Z_HOPPER_BOT = -105;
const Z_HOPPER_TOP = -70;
const Z_VALVE_BOT = -70;
const Z_VALVE_TOP = -45;
const Z_CONE_BOT = -45;
const Z_CONE_TOP = 65;
const Z_BARREL_TOP = 160;
const Z_VF_BOT = 105;
const Z_EXHAUST_TOP = 200;

// Radii
const R_BARREL = 38;
const R_BARREL_IN = 35;
const R_CONE_BOT = 15;
const R_CONE_BOT_IN = 12.5;
const R_VF = 19;
const R_VF_IN = 17;

const P = k.fitProjection(
  [
    ...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0),
    [-68, -25, 210],
    [68, -25, 210],
    [CX, CY, Z_EXHAUST_TOP + 10],
    [CX, CY, Z_HOPPER_BOT - 10],
    [-92, CY - 20, Z_BARREL_TOP],
  ],
  WIDTH,
  HEIGHT,
  { pad: 28, azimuth: 42, elevation: 30 }
);

console.log("Fitted projection:", P);
