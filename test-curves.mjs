// test-curves.mjs
import * as k from "file:///C:/Users/Luis%20Herazo/.gemini/config/skills/anatomy/kit/iso-kit.mjs";

const P = { origin: [340, 340], scale: 1.15, azimuth: 42, elevation: 30 };
const CX = 0, CY = 5;

// Outer descending streamline
// Starts at inlet (Z = 140, R = 34), spirals down to cone bottom (Z = -35, R = 14)
function outerHelix(turns = 3.5, n = 120) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const z = 140 - t * 175; // 140 -> -35
    // radius: 34 down to Z=65, then tapers to 14 at Z=-35
    const r = z >= 65 ? 33 : 14 + (z - (-35)) / (65 - (-35)) * (33 - 14);
    const theta = -Math.PI / 2 + t * turns * 2 * Math.PI;
    const x = CX + r * Math.cos(theta);
    const y = CY + r * Math.sin(theta);
    pts.push([x, y, z]);
  }
  return pts;
}

// Inner ascending forced vortex streamline
// Starts at cone bottom (Z = -35, R = 6), spirals up into vortex finder (Z = 180, R = 15)
function innerHelix(turns = 6.0, n = 150) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const z = -35 + t * 225; // -35 -> 190
    // radius expands slightly from core 6 to 14 in vortex finder
    const r = 5 + t * 9;
    const theta = t * turns * 2 * Math.PI;
    const x = CX + r * Math.cos(theta);
    const y = CY + r * Math.sin(theta);
    pts.push([x, y, z]);
  }
  return pts;
}

const outPts = outerHelix();
const inPts = innerHelix();
console.log("Outer helix sample point [0]:", outPts[0], "screen:", k.iso(outPts[0], P));
console.log("Inner helix sample point [0]:", inPts[0], "screen:", k.iso(inPts[0], P));
console.log("Curves successfully calculated!");
