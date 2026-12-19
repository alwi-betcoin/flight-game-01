// TAILWIND POST — drawing. A chase view over a sunset archipelago: the
// parcel plane in frame, coloured wind ribbons flowing ahead, beacon rings
// and a runway to aim at, lit instruments along the bottom and altitude,
// speed and heading on the HUD. Everything is canvas, no image assets.
import { LEGS, PALETTE, PLANE, VIEW, WIND } from "./config.js";
import { makeRandom } from "./world.js";

const W = VIEW.width;
const H = VIEW.height;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

// Perspective for a thing `ahead` metres in front of the plane.
function project(world, ahead, x, altitude) {
  const s = 300 / (Math.max(ahead, -120) + 210);
  return {
    s,
    x: W / 2 + (x - world.x * 0.62) * 560 * s,
    y: horizonY(world) - (altitude - world.altitude) * 0.16 * s * 2.2,
  };
}

function horizonY(world) {
  return clamp(336 + world.pitch * 26 + (PLANE.startAltitude - world.altitude) * 0.018, 250, 430);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, size, colour, align = "left", weight = 700) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

function drawSky(ctx, world, time) {
  const horizon = horizonY(world);
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 60);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.45, "#4a2a6e");
  sky.addColorStop(0.72, "#a04a72");
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizon + 2);

  // Early stars up top, fading toward the sunset.
  const random = makeRandom(99);
  for (let i = 0; i < 90; i += 1) {
    const x = random() * W;
    const y = random() * horizon * 0.55;
    ctx.globalAlpha = 0.25 + random() * 0.6 * (1 - y / horizon);
    ctx.fillStyle = "#ffeecf";
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // The low sun, slightly right of the route, with a halo.
  const sunX = W * 0.63 - world.x * 26;
  const sunY = horizon - 74;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 240);
  halo.addColorStop(0, "rgba(255,214,140,0.85)");
  halo.addColorStop(0.35, "rgba(255,158,94,0.38)");
  halo.addColorStop(1, "rgba(255,158,94,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 250, sunY - 250, 500, 500);
  ctx.fillStyle = "#ffd98c";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff0c0";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Distant mountain silhouettes, two parallax ridges.
  for (const [lift, colour, seed] of [[64, "#5b356e", 41], [34, "#40265c", 17]]) {
    const ridge = makeRandom(seed);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, horizon + 2);
    let y = horizon - lift * 0.4;
    for (let x = 0; x <= W; x += 64) {
      y = horizon - lift * (0.35 + ridge() * 0.85) + Math.sin(x * 0.004 + world.x) * 6;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, horizon + 2);
    ctx.closePath();
    ctx.fill();
  }

  // Drifting clouds, lit from underneath.
  for (let i = 0; i < 9; i += 1) {
    const drift = ((i * 317 + time * (4 + i)) % (W + 360)) - 180;
    const y = 56 + (i % 4) * 52 + Math.sin(i * 2.7) * 12;
    const scale = 0.7 + (i % 3) * 0.35;
    ctx.fillStyle = i % 2 ? "rgba(255,183,140,0.34)" : "rgba(214,164,214,0.30)";
    for (const [dx, dy, r] of [[0, 0, 46], [42, 6, 34], [-44, 8, 30], [8, -16, 32]]) {
      ctx.beginPath();
      ctx.ellipse(drift + dx * scale, y + dy * scale, r * scale * 1.5, r * scale * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSea(ctx, world, time) {
  const horizon = horizonY(world);
  const sea = ctx.createLinearGradient(0, horizon, 0, H);
  sea.addColorStop(0, "#7a4a6e");
  sea.addColorStop(0.18, "#31597a");
  sea.addColorStop(1, PALETTE.sea);
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, W, H - horizon);

  // Sun glitter path and moving wave strokes rushing under the plane.
  const sunX = W * 0.63 - world.x * 26;
  for (let i = 0; i < 46; i += 1) {
    const t = ((i / 46) + (world.distance * 0.0016) % (1 / 46)) % 1;
    const y = horizon + 8 + t * t * (H - horizon - 130);
    const spread = 30 + t * 330;
    const random = makeRandom(i * 31 + Math.floor(world.distance / 90));
    ctx.globalAlpha = 0.07 + t * 0.20;
    ctx.strokeStyle = i % 3 ? "#ffd98c" : "#9fd8e8";
    ctx.lineWidth = 1 + t * 1.8;
    ctx.beginPath();
    const x = sunX + (random() - 0.5) * spread * 2.6;
    ctx.moveTo(x - spread * 0.09, y);
    ctx.lineTo(x + spread * 0.09, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// One floating island: rock cone, grass cap, pines, a lit window or two.
function drawIsland(ctx, world, island, ahead) {
  const p = project(world, ahead, island.x, PLANE.seaLevel + island.peak);
  if (p.x < -420 || p.x > W + 420) return;
  const w = 330 * island.size * p.s;
  const topY = p.y;
  const tipY = topY + 300 * island.size * p.s;
  const random = makeRandom(island.seed);

  ctx.fillStyle = "rgba(27,20,55,0.30)";
  ctx.beginPath();
  ctx.ellipse(p.x, tipY + 26 * p.s, w * 0.72, 20 * p.s, 0, 0, Math.PI * 2);
  ctx.fill();

  const rock = ctx.createLinearGradient(p.x - w, topY, p.x + w, tipY);
  rock.addColorStop(0, "#6e4a63");
  rock.addColorStop(0.55, "#4a3054");
  rock.addColorStop(1, "#2c1e44");
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(p.x - w, topY);
  ctx.lineTo(p.x - w * 0.42, topY + (tipY - topY) * 0.55);
  ctx.lineTo(p.x - w * 0.08, tipY);
  ctx.lineTo(p.x + w * 0.30, topY + (tipY - topY) * 0.62);
  ctx.lineTo(p.x + w, topY);
  ctx.closePath();
  ctx.fill();

  // Warm rim light on the sunward edge.
  ctx.strokeStyle = "rgba(255,170,100,0.65)";
  ctx.lineWidth = Math.max(1, 3 * p.s);
  ctx.beginPath();
  ctx.moveTo(p.x + w, topY);
  ctx.lineTo(p.x + w * 0.30, topY + (tipY - topY) * 0.62);
  ctx.stroke();

  const grass = ctx.createLinearGradient(p.x - w, topY - 30 * p.s, p.x + w, topY + 20 * p.s);
  grass.addColorStop(0, "#3f9e6e");
  grass.addColorStop(1, "#256b52");
  ctx.fillStyle = grass;
  ctx.beginPath();
  ctx.ellipse(p.x, topY, w, 34 * island.size * p.s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,205,120,0.35)";
  ctx.beginPath();
  ctx.ellipse(p.x + w * 0.25, topY - 6 * p.s, w * 0.55, 20 * island.size * p.s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pines.
  for (let i = 0; i < island.trees; i += 1) {
    const tx = p.x + (random() - 0.5) * w * 1.5;
    const ty = topY - random() * 16 * p.s;
    const th = (34 + random() * 30) * p.s * island.size;
    ctx.fillStyle = "#173f36";
    ctx.beginPath();
    ctx.moveTo(tx, ty - th);
    ctx.lineTo(tx - th * 0.30, ty);
    ctx.lineTo(tx + th * 0.30, ty);
    ctx.closePath();
    ctx.fill();
  }
  // A cottage window, because somebody lives on every island.
  if (p.s > 0.16) {
    ctx.fillStyle = "#ffd98c";
    ctx.fillRect(p.x - w * 0.18, topY - 20 * p.s, 7 * p.s + 2, 9 * p.s + 2);
  }
}

// A wind ribbon: a translucent flowing band with chevrons showing which
// way it will push. Gold up, blue down, purple storm swirl.
function drawRibbon(ctx, world, ribbon, ahead, time) {
  const p = project(world, ahead, ribbon.x, ribbon.altitude);
  if (p.x < -460 || p.x > W + 460) return;
  // Fade the band as it passes the camera so it never whites out the view.
  ctx.globalAlpha = clamp((ahead + 260) / 420, 0.25, 1);
  const spec = WIND[ribbon.kind];
  const w = Math.min(ribbon.width * 620 * p.s, 330);
  const h = Math.min(ribbon.height * 0.34 * p.s * 2.2, 420);
  const sway = Math.sin(time * 1.7 + ribbon.at * 0.01) * 12 * p.s;

  const body = ctx.createLinearGradient(p.x, p.y - h / 2, p.x, p.y + h / 2);
  body.addColorStop(0, "rgba(255,255,255,0)");
  body.addColorStop(0.5, spec.glow);
  body.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(p.x + sway, p.y, w, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = spec.colour;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(1.2, 3.4 * p.s);
  ctx.setLineDash([16 * p.s + 4, 12 * p.s + 4]);
  ctx.lineDashOffset = -time * (ribbon.kind === "lift" ? 46 : -46);
  ctx.beginPath();
  ctx.ellipse(p.x + sway, p.y, w, h / 2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Flowing chevrons / storm arcs inside the band.
  const dir = ribbon.kind === "lift" ? -1 : 1;
  ctx.strokeStyle = spec.colour;
  ctx.lineWidth = Math.max(2, 6 * p.s);
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i += 1) {
    const phase = ((time * 0.55 + i / 4) % 1);
    const cy = p.y + dir * (phase - 0.5) * h * 0.82;
    const cw = w * (0.34 + 0.1 * Math.sin(i * 2.1));
    ctx.globalAlpha = 0.25 + 0.65 * Math.sin(phase * Math.PI);
    ctx.beginPath();
    if (ribbon.kind === "storm") {
      ctx.arc(p.x + sway, cy, cw * 0.55, time * 2 + i, time * 2 + i + 3.6);
    } else {
      ctx.moveTo(p.x + sway - cw, cy - dir * 14 * p.s);
      ctx.lineTo(p.x + sway, cy + dir * 16 * p.s);
      ctx.lineTo(p.x + sway + cw, cy - dir * 14 * p.s);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (ahead < 1500 && p.s > 0.14) {
    text(ctx, spec.name, p.x + sway, p.y - h / 2 - 18, clamp(30 * p.s, 13, 24), spec.colour, "center", 800);
  }
}

// The beacon tower and its glowing delivery ring — the target ahead.
function drawBeacon(ctx, world, time) {
  const leg = world.currentLeg;
  const ahead = leg.ring.at - world.distance;
  const p = project(world, ahead, leg.ring.x, leg.ring.altitude);
  const radius = leg.ring.radius * p.s * 1.05;
  const pulse = 1 + Math.sin(time * 3.2) * 0.035;

  // The island and tower under the ring.
  const island = { x: leg.ring.x, size: 1.25, peak: 780, trees: 5, seed: 1234 + leg.index * 77 };
  drawIsland(ctx, world, island, ahead);
  const base = project(world, ahead, leg.ring.x, PLANE.seaLevel + 800);
  const towerH = 340 * p.s;
  const towerW = 54 * p.s;
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i % 2 ? "#f4ead2" : "#d94f43";
    const y0 = base.y - (towerH / 4) * (i + 1);
    ctx.fillRect(base.x - towerW / 2 + i * 2 * p.s, y0, towerW - i * 4 * p.s, towerH / 4 + 1);
  }
  ctx.fillStyle = "#2c2145";
  ctx.fillRect(base.x - towerW * 0.62, base.y - towerH - 26 * p.s, towerW * 1.24, 30 * p.s);
  const lampY = base.y - towerH - 12 * p.s;
  const beam = ctx.createRadialGradient(base.x, lampY, 2, base.x, lampY, 190 * p.s);
  beam.addColorStop(0, "rgba(255,230,160,0.95)");
  beam.addColorStop(1, "rgba(255,230,160,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.arc(base.x, lampY, 190 * p.s, 0, Math.PI * 2);
  ctx.fill();

  // The ring itself, with parcel markers around it.
  ctx.save();
  ctx.shadowColor = world.isRunwayLeg ? "#7dffcb" : PALETTE.gold;
  ctx.shadowBlur = 26;
  ctx.strokeStyle = world.isRunwayLeg ? "#7dffcb" : PALETTE.gold;
  ctx.lineWidth = clamp(11 * p.s, 3, 13);
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = clamp(3.4 * p.s, 1.2, 4);
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius * pulse * 0.92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + time * 0.7;
    ctx.fillStyle = "#fff3d6";
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(angle) * radius * pulse, p.y + Math.sin(angle) * radius * pulse,
      clamp(6 * p.s, 2, 7), 0, Math.PI * 2);
    ctx.fill();
  }
  if (ahead > 0) {
    text(ctx, world.isRunwayLeg ? "HOME RUNWAY" : `DELIVER · ${leg.spec.to.toUpperCase()}`,
      p.x, p.y - radius - 30, clamp(34 * p.s, 15, 27), "#fff3d6", "center", 800);
  }
}

// The runway island on the final leg: a lit strip to descend onto.
function drawRunway(ctx, world, time) {
  if (!world.isRunwayLeg) return;
  const leg = world.currentLeg;
  const ahead = leg.ring.at - world.distance;
  const near = project(world, ahead - 60, 0, PLANE.seaLevel + 120);
  const far = project(world, ahead + 620, 0, PLANE.seaLevel + 120);
  const nearW = 250 * near.s;
  const farW = 250 * far.s;
  ctx.fillStyle = "#2e2a3d";
  ctx.beginPath();
  ctx.moveTo(near.x - nearW, near.y);
  ctx.lineTo(near.x + nearW, near.y);
  ctx.lineTo(far.x + farW, far.y);
  ctx.lineTo(far.x - farW, far.y);
  ctx.closePath();
  ctx.fill();
  // Threshold bars and centreline.
  ctx.fillStyle = "#f4ead2";
  for (let i = -3; i <= 3; i += 1) {
    if (i === 0) continue;
    ctx.fillRect(near.x + i * nearW * 0.22 - 5 * near.s, near.y - 26 * near.s, 10 * near.s, 26 * near.s);
  }
  ctx.strokeStyle = "rgba(255,243,214,0.9)";
  ctx.lineWidth = Math.max(1.5, 5 * near.s);
  ctx.setLineDash([26 * near.s, 20 * near.s]);
  ctx.beginPath();
  ctx.moveTo(near.x, near.y);
  ctx.lineTo(far.x, far.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Edge lights, blinking in sequence toward the threshold.
  for (let i = 0; i < 7; i += 1) {
    const t = i / 6;
    const x = lerp(near.x, far.x, t);
    const y = lerp(near.y, far.y, t);
    const w = lerp(nearW, farW, t);
    const lit = Math.floor(time * 3 - i) % 7 === 0;
    ctx.fillStyle = lit ? "#ffe9a3" : "#ffb84d";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + side * w, y, Math.max(2, 6 * near.s * (1 - t * 0.6)), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// The plane, seen from behind and slightly above: broad wings, parcel
// crate, streaming scarf, exhaust puffs, banking with the roll.
function drawPlane(ctx, world, time) {
  const bob = Math.sin(time * 2.1) * 4;
  const cx = W / 2 - world.bank * 36;
  const cy = 548 - world.pitch * 22 + bob;
  const tilt = world.bank * 0.42;

  // Exhaust puffs trailing toward the camera.
  for (let i = 0; i < 7; i += 1) {
    const phase = (time * 1.6 + i / 7) % 1;
    ctx.globalAlpha = 0.20 * (1 - phase);
    ctx.fillStyle = "#f7e8ff";
    ctx.beginPath();
    ctx.ellipse(cx + Math.sin(i * 3.3) * 16 - world.bank * phase * 60,
      cy + 44 + phase * 74, 12 + phase * 30, 8 + phase * 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);

  // Wings with sunset stripes and roundels.
  for (const side of [-1, 1]) {
    const wing = ctx.createLinearGradient(0, 0, side * 270, 0);
    wing.addColorStop(0, "#e8574a");
    wing.addColorStop(0.7, "#d94f43");
    wing.addColorStop(1, "#b83a3e");
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.moveTo(side * 26, -6);
    ctx.lineTo(side * 272, 26);
    ctx.quadraticCurveTo(side * 288, 34, side * 272, 46);
    ctx.lineTo(side * 30, 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffc845";
    ctx.beginPath();
    ctx.moveTo(side * 196, 16);
    ctx.lineTo(side * 272, 26);
    ctx.quadraticCurveTo(side * 288, 34, side * 272, 46);
    ctx.lineTo(side * 196, 38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff3d6";
    ctx.beginPath();
    ctx.arc(side * 138, 20, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2ec4b6";
    ctx.beginPath();
    ctx.arc(side * 138, 20, 10, 0, Math.PI * 2);
    ctx.fill();
    // Wingtip light.
    ctx.fillStyle = side < 0 ? "#ff5e5e" : "#5eff8a";
    ctx.beginPath();
    ctx.arc(side * 276, 38, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fuselage tapering away to the nose, canopy glass catching the sun.
  const body = ctx.createLinearGradient(-44, 0, 44, 0);
  body.addColorStop(0, "#a83a44");
  body.addColorStop(0.42, "#f0715f");
  body.addColorStop(0.58, "#ffb08a");
  body.addColorStop(1, "#a83a44");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.quadraticCurveTo(38, -70, 42, 6);
  ctx.quadraticCurveTo(40, 58, 18, 84);
  ctx.lineTo(-18, 84);
  ctx.quadraticCurveTo(-40, 58, -42, 6);
  ctx.quadraticCurveTo(-38, -70, 0, -118);
  ctx.fill();
  const glass = ctx.createLinearGradient(-24, -78, 24, -30);
  glass.addColorStop(0, "#bfeaff");
  glass.addColorStop(0.5, "#4d7ea8");
  glass.addColorStop(1, "#274b73");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, -52, 25, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.ellipse(-9, -66, 7, 15, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Tail fin and tailplane, nearest the camera.
  ctx.fillStyle = "#d94f43";
  ctx.beginPath();
  ctx.moveTo(-6, 40);
  ctx.lineTo(0, -2);
  ctx.lineTo(10, 44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffc845";
  ctx.beginPath();
  ctx.moveTo(-118, 74);
  ctx.lineTo(118, 74);
  ctx.lineTo(96, 94);
  ctx.lineTo(-96, 94);
  ctx.closePath();
  ctx.fill();

  // The parcel crate slung under the fuselage, stamped and roped.
  if (world.parcels < 3) {
    ctx.fillStyle = "#b07a45";
    roundRect(ctx, -34, 52, 68, 46, 5);
    ctx.fill();
    ctx.strokeStyle = "#7a4f2a";
    ctx.lineWidth = 3;
    ctx.strokeRect(-34, 52, 68, 46);
    ctx.beginPath();
    ctx.moveTo(-34, 75); ctx.lineTo(34, 75);
    ctx.moveTo(0, 52); ctx.lineTo(0, 98);
    ctx.stroke();
    ctx.fillStyle = "#fff3d6";
    ctx.fillRect(8, 58, 20, 13);
    text(ctx, "POST", 18, 65, 9, "#7a4f2a", "center", 800);
  }

  // The pilot's scarf streaming in the slipstream.
  ctx.strokeStyle = "#2ec4b6";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(10, -34);
  for (let i = 1; i <= 4; i += 1) {
    ctx.lineTo(10 + i * 22 - world.bank * i * 12,
      -34 + i * 13 + Math.sin(time * 7 + i * 1.4) * 7);
  }
  ctx.stroke();
  ctx.restore();
}

function gauge(ctx, x, y, r, fraction, label, value, colour) {
  ctx.fillStyle = "#221a42";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#8a7bb8";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  for (let i = 0; i <= 10; i += 1) {
    const angle = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 === 0 ? "#ffe9c4" : "#6e5fa3";
    ctx.lineWidth = i % 5 === 0 ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * r * 0.78, y + Math.sin(angle) * r * 0.78);
    ctx.lineTo(x + Math.cos(angle) * r * 0.92, y + Math.sin(angle) * r * 0.92);
    ctx.stroke();
  }
  const needle = Math.PI * 0.75 + clamp(fraction, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(needle) * r * 0.74, y + Math.sin(needle) * r * 0.74);
  ctx.stroke();
  ctx.fillStyle = "#ffe9c4";
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, label, x, y + r * 0.52, 11, "#b9a8e8", "center", 800);
  text(ctx, value, x, y - r * 0.42, 15, "#fff3d6", "center", 800);
}

function bar(ctx, x, y, w, fraction, colour, label, value) {
  text(ctx, label, x, y - 13, 12, "#b9a8e8", "left", 800);
  text(ctx, value, x + w, y - 13, 13, "#fff3d6", "right", 800);
  ctx.fillStyle = "rgba(255,243,214,0.16)";
  roundRect(ctx, x, y, w, 13, 6);
  ctx.fill();
  ctx.fillStyle = colour;
  if (fraction > 0.01) {
    roundRect(ctx, x, y, Math.max(13, w * clamp(fraction, 0, 1)), 13, 6);
    ctx.fill();
  }
}

// Lit instrument panel along the bottom: airspeed, altimeter, artificial
// horizon, fuel and hull — instruments that look flown, not drawn.
function drawPanel(ctx, world) {
  const panel = ctx.createLinearGradient(0, 664, 0, H);
  panel.addColorStop(0, "#2e2454");
  panel.addColorStop(1, "#171130");
  ctx.fillStyle = panel;
  ctx.fillRect(0, 664, W, H - 664);
  ctx.fillStyle = "#ffc845";
  ctx.fillRect(0, 664, W, 3);
  for (let i = 0; i < 12; i += 1) {
    ctx.fillStyle = "#57498c";
    ctx.beginPath();
    ctx.arc(36 + i * 110, 682, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  gauge(ctx, 120, 734, 44, world.speed / 180, "KNOTS", String(Math.round(world.speed)), "#ffc845");
  gauge(ctx, 248, 734, 44, world.altitude / PLANE.ceiling, "ALT FT", String(Math.round(world.altitude)), "#7dffcb");
  gauge(ctx, 376, 734, 44, (world.verticalSpeed + 1400) / 2800, "CLIMB",
    `${world.verticalSpeed >= 0 ? "+" : ""}${Math.round(world.verticalSpeed)}`, "#4db8ff");

  // Artificial horizon with the plane's own bank and pitch.
  const hx = 520;
  const hy = 734;
  ctx.save();
  ctx.beginPath();
  ctx.arc(hx, hy, 44, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(hx, hy);
  ctx.rotate(-world.bank * 0.5);
  ctx.fillStyle = "#3a6ea8";
  ctx.fillRect(-60, -60 + world.pitch * 16, 120, 60);
  ctx.fillStyle = "#8a5a3a";
  ctx.fillRect(-60, world.pitch * 16, 120, 60);
  ctx.restore();
  ctx.strokeStyle = "#8a7bb8";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(hx, hy, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#ffc845";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(hx - 26, hy); ctx.lineTo(hx - 8, hy);
  ctx.moveTo(hx + 8, hy); ctx.lineTo(hx + 26, hy);
  ctx.stroke();
  text(ctx, "HORIZON", hx, hy + 54, 11, "#b9a8e8", "center", 800);

  bar(ctx, 620, 712, 250, world.fuel / 100,
    world.fuel < 22 ? "#ff6b5e" : "#ffc845", "FUEL", `${Math.round(world.fuel)}%`);
  bar(ctx, 620, 756, 250, world.hull / 100,
    world.hull < 35 ? "#ff6b5e" : "#2ec4b6", "HULL", `${Math.round(world.hull)}%`);
  bar(ctx, 920, 712, 250, world.throttle, "#ff9e45", "THROTTLE",
    `${Math.round(world.throttle * 100)}%`);
  const leg = world.currentLeg;
  const left = Math.max(0, Math.round(leg.ring.at - world.distance));
  bar(ctx, 920, 756, 250, 1 - left / leg.spec.distance, "#c77dff",
    world.isRunwayLeg ? "TO RUNWAY" : `TO ${leg.spec.to.toUpperCase()}`, `${left} m`);
}

// Top HUD: parcels and leg, compass tape with heading, score, wind pill,
// plus altitude and speed tapes down the sides.
function drawHud(ctx, world, time) {
  ctx.fillStyle = "rgba(23,17,48,0.62)";
  roundRect(ctx, 18, 16, 342, 74, 14);
  ctx.fill();
  text(ctx, "TAILWIND POST", 36, 38, 21, "#ffc845", "left", 800);
  const leg = world.currentLeg;
  text(ctx, `${leg.spec.from} → ${leg.spec.to}`, 36, 66, 14.5, "#fff3d6", "left", 700);
  for (let i = 0; i < 3; i += 1) {
    const x = 262 + i * 34;
    ctx.fillStyle = i < world.parcels ? "#ffc845" : "rgba(255,243,214,0.22)";
    roundRect(ctx, x, 28, 26, 22, 4);
    ctx.fill();
    ctx.strokeStyle = i < world.parcels ? "#7a4f2a" : "rgba(255,243,214,0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 39); ctx.lineTo(x + 26, 39);
    ctx.moveTo(x + 13, 28); ctx.lineTo(x + 13, 50);
    ctx.stroke();
  }
  text(ctx, `${world.parcels}/3 parcels`, 300, 68, 14, "#b9a8e8", "center", 700);

  // Compass tape.
  ctx.fillStyle = "rgba(23,17,48,0.62)";
  roundRect(ctx, 440, 16, 400, 58, 14);
  ctx.fill();
  const heading = ((world.heading % 360) + 360) % 360;
  const points = [[0, "N"], [45, "NE"], [90, "E"], [135, "SE"], [180, "S"], [225, "SW"], [270, "W"], [315, "NW"]];
  for (let deg = -60; deg <= 60; deg += 15) {
    const value = Math.round(heading + deg);
    const x = 640 + deg * 3.1;
    ctx.strokeStyle = "rgba(255,243,214,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 58);
    ctx.lineTo(x, deg % 45 === 0 ? 44 : 51);
    ctx.stroke();
    const wrapped = ((value % 360) + 360) % 360;
    const named = points.find(([d]) => Math.abs(wrapped - d) <= 7 || Math.abs(wrapped - d) >= 353);
    if (named) text(ctx, named[1], x, 34, 16, "#ffe9c4", "center", 800);
  }
  ctx.fillStyle = "#ffc845";
  ctx.beginPath();
  ctx.moveTo(640, 66);
  ctx.lineTo(632, 54);
  ctx.lineTo(648, 54);
  ctx.closePath();
  ctx.fill();
  text(ctx, `HDG ${String(Math.round(heading)).padStart(3, "0")}°`, 640, 90, 17, "#fff3d6", "center", 800);

  ctx.fillStyle = "rgba(23,17,48,0.62)";
  roundRect(ctx, 920, 16, 342, 74, 14);
  ctx.fill();
  text(ctx, "SCORE", 944, 38, 14, "#b9a8e8", "left", 800);
  text(ctx, world.score.toLocaleString("en-US"), 944, 66, 27, "#fff3d6", "left", 800);
  const mins = Math.floor(world.time / 60);
  const secs = Math.floor(world.time % 60);
  text(ctx, `${mins}:${String(secs).padStart(2, "0")}`, 1236, 44, 20, "#ffe9c4", "right", 800);
  text(ctx, world.speed < PLANE.stallSpeed ? "STALL!" : "airborne", 1236, 70, 14,
    world.speed < PLANE.stallSpeed ? "#ff6b5e" : "#7dffcb", "right", 800);

  // Wind pill: what the air is doing to you right now.
  const spec = WIND[world.wind];
  ctx.fillStyle = "rgba(23,17,48,0.72)";
  roundRect(ctx, 540, 104, 200, 40, 20);
  ctx.fill();
  ctx.strokeStyle = spec.colour;
  ctx.lineWidth = 2.4;
  roundRect(ctx, 540, 104, 200, 40, 20);
  ctx.stroke();
  const arrow = world.wind === "lift" ? "▲" : world.wind === "calm" ? "●" : "▼";
  text(ctx, `${arrow} ${spec.name} WIND`, 640, 125, 18, spec.colour, "center", 800);

  // Side tapes: altitude left, speed right.
  const tape = (x, value, label, unit, colour) => {
    ctx.fillStyle = "rgba(23,17,48,0.55)";
    roundRect(ctx, x, 210, 86, 300, 12);
    ctx.fill();
    text(ctx, label, x + 43, 232, 12, "#b9a8e8", "center", 800);
    for (let i = -3; i <= 3; i += 1) {
      const y = 360 + i * 38;
      ctx.strokeStyle = "rgba(255,243,214,0.4)";
      ctx.beginPath();
      ctx.moveTo(x + 12, y);
      ctx.lineTo(x + 30, y);
      ctx.stroke();
      text(ctx, String(Math.round(value + -i * (label === "ALT" ? 250 : 15))),
        x + 58, y, 13, "rgba(255,243,214,0.75)", "center", 700);
    }
    ctx.fillStyle = colour;
    roundRect(ctx, x + 6, 342, 74, 36, 8);
    ctx.fill();
    text(ctx, `${Math.round(value)}${unit}`, x + 43, 361, 17, "#1b1437", "center", 800);
  };
  tape(18, world.altitude, "ALT", " ft", "#7dffcb");
  tape(W - 104, world.speed, "SPD", " kt", "#ffc845");

  if (world.messageTime > 0 && world.message) {
    ctx.globalAlpha = clamp(world.messageTime, 0, 1);
    ctx.fillStyle = "rgba(23,17,48,0.78)";
    roundRect(ctx, 340, 158, 600, 48, 14);
    ctx.fill();
    text(ctx, world.message, 640, 183, 20, "#fff3d6", "center", 800);
    ctx.globalAlpha = 1;
  }
  if (world.wind === "storm") {
    ctx.strokeStyle = `rgba(199,125,255,${0.35 + Math.sin(time * 9) * 0.18})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, 664);
    text(ctx, "⚠ STORM GATE — hull taking damage", 640, 226, 21, "#e3b8ff", "center", 800);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(23,17,48,0.88)";
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,200,69,0.65)";
  ctx.lineWidth = 2.4;
  roundRect(ctx, x, y, w, h, 20);
  ctx.stroke();
}

function drawTitle(ctx, world, time) {
  panel(ctx, 56, 120, 560, 500);
  text(ctx, "TAILWIND", 92, 178, 62, "#ffc845", "left", 800);
  text(ctx, "POST", 92, 238, 62, "#fff3d6", "left", 800);
  text(ctx, "The sky-courier run over the Ember Isles", 92, 282, 19, "#b9a8e8", "left", 700);
  const lines = [
    ["▲ GOLD ribbon", "ride it — free climb", "#ffc845"],
    ["▼ BLUE ribbon", "sinking air — dive through fast", "#4db8ff"],
    ["◆ VIOLET gate", "storm — it shoves and tears", "#c77dff"],
  ];
  lines.forEach(([head, body, colour], i) => {
    text(ctx, head, 92, 330 + i * 36, 19, colour, "left", 800);
    text(ctx, body, 292, 330 + i * 36, 17, "#fff3d6", "left", 600);
  });
  text(ctx, "Deliver 3 parcels through the beacon rings,", 92, 452, 18, "#fff3d6", "left", 600);
  text(ctx, "then land on the home runway. Watch fuel,", 92, 480, 18, "#fff3d6", "left", 600);
  text(ctx, "hull and airspeed — slow flight stalls.", 92, 508, 18, "#fff3d6", "left", 600);
  const blink = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.globalAlpha = blink;
  text(ctx, "PRESS ENTER OR CLICK TO FLY", 92, 562, 23, "#7dffcb", "left", 800);
  ctx.globalAlpha = 1;
  text(ctx, "Arrows / WASD fly · mouse steers · Shift boost · Q/E throttle", 92, 596, 15, "#b9a8e8", "left", 600);
}

// Route map for the win screen: the four legs and the trail actually flown.
function drawRouteMap(ctx, world, x, y, w, h) {
  ctx.fillStyle = "rgba(29,78,107,0.85)";
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  const stops = ["Ember Cay", "Lantern Rock", "Gullspire", "Violet Watch", "Home Runway"];
  const pts = stops.map((name, i) => ({
    name,
    x: x + 54 + (i / 4) * (w - 108),
    y: y + h * (0.68 - 0.13 * Math.sin(i * 1.9)),
  }));
  ctx.strokeStyle = "rgba(255,243,214,0.55)";
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.setLineDash([]);
  // The flown trail, gold.
  ctx.strokeStyle = "#ffc845";
  ctx.lineWidth = 3;
  ctx.beginPath();
  let started = false;
  for (const mark of world.trail) {
    const leg = LEGS[mark.leg];
    const t = clamp(mark.at / leg.distance, 0, 1);
    const px = lerp(pts[mark.leg].x, pts[mark.leg + 1].x, t);
    const py = lerp(pts[mark.leg].y, pts[mark.leg + 1].y, t) + mark.x * 16;
    if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
  }
  ctx.stroke();
  pts.forEach((p, i) => {
    ctx.fillStyle = "#3f9e6e";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 26, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffc845";
    ctx.beginPath();
    ctx.arc(p.x, p.y - 12, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, p.name, p.x, p.y + 28, 14, "#fff3d6", "center", 700);
    if (i > 0 && i < 4) text(ctx, "✓", p.x, p.y - 34, 20, "#7dffcb", "center", 800);
  });
}

function drawEnd(ctx, world, time) {
  if (world.finished) {
    panel(ctx, 290, 104, 700, 520);
    text(ctx, "ROUTE COMPLETE", 640, 152, 44, "#ffc845", "center", 800);
    text(ctx, world.landingGrade, 640, 194, 21, "#7dffcb", "center", 700);
    drawRouteMap(ctx, world, 350, 224, 580, 190);
    const rows = [
      ["Parcels delivered", `${world.parcels} / 3`],
      ["Fuel remaining", `${Math.round(world.fuel)}%`],
      ["Hull remaining", `${Math.round(world.hull)}%`],
      ["Flight time", `${Math.floor(world.time / 60)}:${String(Math.floor(world.time % 60)).padStart(2, "0")}`],
    ];
    rows.forEach(([label, value], i) => {
      text(ctx, label, 420, 452 + i * 34, 19, "#b9a8e8", "left", 700);
      text(ctx, value, 860, 452 + i * 34, 19, "#fff3d6", "right", 800);
    });
    text(ctx, `SCORE  ${world.score.toLocaleString("en-US")}`, 640, 596, 30, "#ffc845", "center", 800);
  } else if (world.crashed) {
    panel(ctx, 340, 220, 600, 300);
    text(ctx, "DOWN IN THE DUSK", 640, 282, 40, "#ff6b5e", "center", 800);
    text(ctx, world.crashReason, 640, 332, 19, "#fff3d6", "center", 600);
    text(ctx, `Parcels delivered: ${world.parcels} / 3 · Score ${world.score.toLocaleString("en-US")}`,
      640, 376, 19, "#b9a8e8", "center", 700);
    const blink = 0.65 + Math.sin(time * 4) * 0.35;
    ctx.globalAlpha = blink;
    text(ctx, "PRESS R — RETRY FROM THE LAST BEACON", 640, 440, 21, "#7dffcb", "center", 800);
    ctx.globalAlpha = 1;
    text(ctx, "Enter starts a fresh route", 640, 478, 16, "#b9a8e8", "center", 600);
  }
}

export function draw(ctx, world, screen, time) {
  ctx.save();
  if (world.shake > 0.02) {
    ctx.translate((Math.random() - 0.5) * world.shake * 13, (Math.random() - 0.5) * world.shake * 10);
  }
  drawSky(ctx, world, time);
  drawSea(ctx, world, time);

  // World objects far to near so nearer ones paint over farther ones.
  const leg = world.currentLeg;
  const things = [];
  for (const island of leg.islands) {
    const ahead = island.at - world.distance;
    if (ahead > -260 && ahead < 4200) things.push({ ahead, draw: () => drawIsland(ctx, world, island, ahead) });
  }
  for (const ribbon of leg.ribbons) {
    const ahead = ribbon.at - world.distance;
    if (ahead > -320 && ahead < 4200) things.push({ ahead, draw: () => drawRibbon(ctx, world, ribbon, ahead, time) });
  }
  things.sort((a, b) => b.ahead - a.ahead);
  for (const thing of things) thing.draw();
  drawRunway(ctx, world, time);
  drawBeacon(ctx, world, time);

  // Birds crossing the dusk, because the sky is shared.
  ctx.strokeStyle = "rgba(27,20,55,0.8)";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  for (let i = 0; i < 5; i += 1) {
    const bx = ((i * 263 + time * 26) % (W + 160)) - 80;
    const by = 150 + i * 26 + Math.sin(time * 2 + i * 2) * 8;
    const flap = Math.sin(time * 9 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }

  drawPlane(ctx, world, time);
  drawHud(ctx, world, time);
  drawPanel(ctx, world);

  if (screen === "title") drawTitle(ctx, world, time);
  if (screen === "paused") {
    panel(ctx, 440, 280, 400, 180);
    text(ctx, "PAUSED", 640, 336, 40, "#ffc845", "center", 800);
    text(ctx, "P to resume · M sound on/off", 640, 392, 18, "#fff3d6", "center", 600);
  }
  if (screen === "end") drawEnd(ctx, world, time);
  ctx.restore();
}
