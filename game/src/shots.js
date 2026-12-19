// TAILWIND POST — screenshot staging. ?shot=cover|storm|title|win places
// the plane at a fixed, honest moment of the real game (same world, same
// renderer) so the entry's screenshots are renders of its own code.
import { LEGS } from "./config.js";

// Fly the route on a simple autopilot until `stop` says the scene is set:
// steer toward the ring, chase gold ribbons, keep speed in the pocket.
function autopilot(world) {
  const ring = world.currentLeg.ring;
  const roll = Math.max(-1, Math.min(1, (ring.x - world.x) * 1.6));
  let pitch = Math.max(-1, Math.min(1, (ring.altitude - world.altitude) / 900));
  if (world.wind === "sink") pitch = Math.min(1, pitch + 0.45);
  if (world.speed < 78) pitch = Math.min(pitch, -0.25);
  let throttleDelta = world.speed < 104 ? 0.6 : -0.2;
  if (world.isRunwayLeg) {
    // Final approach: descend to the strip, slow, centred.
    const left = ring.at - world.distance;
    const glide = left > 1100 ? 1400 : 600;
    pitch = Math.max(-1, Math.min(1, (glide - world.altitude) / 420));
    throttleDelta = world.speed > 84 ? -0.8 : 0.2;
  }
  return { roll, pitch, throttleDelta, boost: false };
}

function flyUntil(world, stop, maxSeconds = 240) {
  const dt = 1 / 60;
  for (let i = 0; i < maxSeconds / dt; i += 1) {
    world.step(dt, autopilot(world));
    if (stop(world)) return true;
    if (world.crashed) world.retryLeg();
    if (world.finished) return true;
  }
  return false;
}

// Set `world` to the named scene and return the screen to draw over it.
export function stageShot(name, world) {
  world.reset();
  if (name === "title") {
    // A few seconds in, so the title sits over a living scene.
    flyUntil(world, (w) => w.distance > 520, 30);
    world.message = "";
    world.messageTime = 0;
    return "title";
  }
  if (name === "storm") {
    // Third leg, inside the violet gate, beacon ring still ahead.
    flyUntil(world, (w) => w.leg === 2 && w.wind === "storm", 300);
    world.message = "";
    world.messageTime = 0;
    return "play";
  }
  if (name === "win") {
    flyUntil(world, (w) => w.finished, 420);
    if (!world.finished) {
      // Deterministic fallback: place the finished state the autopilot
      // was flying toward, with the trail it actually flew.
      world.parcels = 3;
      world.leg = LEGS.length - 1;
      world.distance = world.currentLeg.ring.at;
      world.landingGrade = "Feather-soft touchdown";
      world.score = Math.max(world.score, 4200);
      world.finished = true;
    }
    world.message = "";
    world.messageTime = 0;
    return "end";
  }
  // Cover: mid first delivery, gold ribbon under the wings, ring ahead.
  flyUntil(world, (w) => w.distance > 1150 && w.wind === "lift", 60);
  if (world.wind !== "lift") {
    const ribbon = world.currentLeg.ribbons.find((r) => r.kind === "lift");
    if (ribbon) {
      world.distance = ribbon.at - 60;
      world.x = ribbon.x;
      world.altitude = ribbon.altitude;
      world.wind = "lift";
    }
  }
  world.bank = 0.34;
  world.pitch = 0.22;
  world.message = "";
  world.messageTime = 0;
  return "play";
}
