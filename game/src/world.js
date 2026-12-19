// TAILWIND POST — the route and the flight model. Pure state, no drawing:
// islands, wind ribbons, beacon rings and the runway live here, and step()
// flies the plane through them. Deterministic from the seed, so a screenshot
// staged today renders the same scene tomorrow.
import { LEGS, PLANE, SCORE, WIND } from "./config.js";

export const EVENT = {
  none: 0, ring: 1, parcel: 2, stormHit: 4, scrape: 8,
  landed: 16, crashed: 32, legStart: 64,
};

// Small seeded generator: same seed, same archipelago.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// Build one leg: a chain of wind ribbons across the sky, side islands for
// depth, and the beacon ring that ends the leg.
function buildLeg(index, random) {
  const spec = LEGS[index];
  const ribbons = spec.wind.map((kind, i) => ({
    kind,
    at: (i + 0.7) * (spec.distance / (spec.wind.length + 0.6)),
    x: (random() - 0.5) * 1.15,
    altitude: 1500 + random() * 2300,
    width: kind === "storm" ? 0.62 : 0.85 - index * 0.09,
    height: 1150 - index * 110,
    passed: false,
  }));
  const islands = [];
  for (let i = 0; i < 14; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    islands.push({
      at: 180 + i * (spec.distance / 13) + random() * 140,
      x: side * (1.25 + random() * 2.4),
      size: 0.55 + random() * 1.15,
      peak: 260 + random() * 620,
      trees: 3 + Math.floor(random() * 6),
      seed: Math.floor(random() * 100000),
    });
  }
  return {
    index,
    spec,
    ribbons,
    islands,
    ring: {
      at: spec.distance,
      x: (random() - 0.5) * 0.7,
      altitude: 1900 + random() * 1100,
      radius: spec.ringRadius,
    },
  };
}

export class World {
  constructor(seed = 7) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    const random = makeRandom(this.seed);
    this.legs = LEGS.map((_, i) => buildLeg(i, random));
    this.leg = 0;
    this.distance = 0;          // metres along the current leg
    this.x = 0;                 // lateral offset, -1.6 .. 1.6
    this.altitude = PLANE.startAltitude;
    this.verticalSpeed = 0;     // feet per minute, for the HUD
    this.speed = PLANE.cruiseSpeed;
    this.throttle = 0.62;
    this.heading = 42;          // degrees, the route runs north-east
    this.bank = 0;              // -1 .. 1, drawn as the wing tilt
    this.pitch = 0;
    this.fuel = PLANE.startFuel;
    this.hull = PLANE.startHull;
    this.parcels = 0;
    this.score = 0;
    this.time = 0;
    this.wind = "calm";
    this.message = "";
    this.messageTime = 0;
    this.trail = [];            // recent positions, for the route map
    this.finished = false;
    this.crashed = false;
    this.crashReason = "";
    this.landingGrade = "";
    this.shake = 0;
  }

  get currentLeg() {
    return this.legs[this.leg];
  }

  get isRunwayLeg() {
    return this.leg === LEGS.length - 1;
  }

  // Which ribbon, if any, the plane is inside right now.
  windAt() {
    for (const ribbon of this.currentLeg.ribbons) {
      const along = Math.abs(this.distance - ribbon.at);
      if (along > 190) continue;
      if (Math.abs(this.x - ribbon.x) > ribbon.width) continue;
      if (Math.abs(this.altitude - ribbon.altitude) > ribbon.height / 2) continue;
      return ribbon.kind;
    }
    return "calm";
  }

  say(text) {
    this.message = text;
    this.messageTime = 3.2;
  }

  // Advance the flight. input: { roll, pitch, throttleDelta, boost } each
  // -1..1 (boost boolean). Returns an EVENT bitmask for sound and banners.
  step(dt, input) {
    if (this.finished || this.crashed) return EVENT.none;
    let events = EVENT.none;
    this.time += dt;
    if (this.messageTime > 0) this.messageTime -= dt;
    this.shake = Math.max(0, this.shake - dt * 2.4);

    // Throttle and speed: boost is a short, thirsty shove.
    this.throttle = clamp(this.throttle + input.throttleDelta * dt * 0.55, 0, 1);
    const target = PLANE.minSpeed
      + this.throttle * (PLANE.maxSpeed - PLANE.minSpeed)
      + (input.boost && this.fuel > 0 ? PLANE.boostSpeed - PLANE.maxSpeed : 0);
    this.speed += (target - this.speed) * Math.min(1, dt * 1.6);
    const burn = dt * (0.55 + this.throttle * 1.15 + (input.boost ? 1.5 : 0));
    this.fuel = Math.max(0, this.fuel - burn);
    if (this.fuel === 0) {
      this.throttle = 0;
      this.speed = Math.max(44, this.speed - dt * 9);
    }

    // Roll turns the plane; pitch climbs or dives, trading speed.
    this.bank += (input.roll - this.bank) * Math.min(1, dt * 5);
    this.pitch += (input.pitch - this.pitch) * Math.min(1, dt * 4);
    this.x = clamp(this.x + this.bank * dt * (0.55 + this.speed / 220), -1.7, 1.7);
    this.heading = 42 + this.bank * 26 + Math.sin(this.time * 0.4) * 1.5;

    // The ribbons push. Riding gold is free altitude; blue and purple cost.
    this.wind = this.windAt();
    const lift = WIND[this.wind].climb;
    const stall = this.speed < PLANE.stallSpeed ? -620 : 0;
    const climbRate = this.pitch * 920 + lift + stall; // feet per minute-ish
    this.verticalSpeed += (climbRate - this.verticalSpeed) * Math.min(1, dt * 3);
    this.altitude += (this.verticalSpeed / 60) * dt * 6.2;
    this.speed = clamp(this.speed - this.pitch * dt * 7, 40, PLANE.boostSpeed);
    if (this.wind === "storm") {
      this.hull = Math.max(0, this.hull - dt * 7);
      this.shake = Math.min(1, this.shake + dt * 3);
      this.x = clamp(this.x + Math.sin(this.time * 9) * dt * 0.35, -1.7, 1.7);
      events |= EVENT.stormHit;
    }

    // Forward along the leg.
    this.distance += (this.speed * 0.514) * dt * 2.6;
    if (this.trail.length === 0 || this.time - this.trail[this.trail.length - 1].t > 0.8) {
      this.trail.push({ leg: this.leg, at: this.distance, x: this.x, altitude: this.altitude, t: this.time });
    }

    // Ceiling and sea.
    if (this.altitude > PLANE.ceiling) {
      this.altitude = PLANE.ceiling;
      this.verticalSpeed = Math.min(this.verticalSpeed, 0);
    }
    if (this.altitude <= PLANE.seaLevel + 40) {
      if (this.isRunwayLeg && this.distance > this.currentLeg.spec.distance - 420
        && Math.abs(this.x) < 0.42) {
        return this.land(events);
      }
      return this.crash("You ditched in the sea short of the beacon.", events);
    }
    if (this.hull <= 0) {
      return this.crash("The storm tore the little plane apart.", events);
    }

    // The beacon ring at the end of the leg.
    const ring = this.currentLeg.ring;
    if (this.distance >= ring.at) {
      const lateral = Math.abs(this.x - ring.x) * 620;
      const vertical = Math.abs(this.altitude - ring.altitude);
      const miss = Math.hypot(lateral, vertical);
      if (this.isRunwayLeg) {
        // Past the threshold still airborne: one go-around, then the sea.
        if (this.distance > ring.at + 520) {
          return this.crash("You overshot the runway island into the dusk.", events);
        }
      } else if (miss <= ring.radius) {
        events |= EVENT.ring | EVENT.parcel;
        this.parcels += 1;
        const clean = miss < ring.radius * 0.45;
        this.score += SCORE.parcel + (clean ? SCORE.cleanRing : 0);
        this.say(clean
          ? `Clean delivery at ${this.currentLeg.spec.to}! +${SCORE.parcel + SCORE.cleanRing}`
          : `Parcel away at ${this.currentLeg.spec.to}! +${SCORE.parcel}`);
        this.nextLeg();
        events |= EVENT.legStart;
      } else {
        // Missed the ring: circle back to the start of the leg, fuel spent.
        this.hull = Math.max(0, this.hull - 6);
        this.say(`Missed the ${this.currentLeg.spec.to} ring — circling back.`);
        this.distance = 0;
        events |= EVENT.scrape;
      }
    }
    return events;
  }

  nextLeg() {
    this.leg += 1;
    this.distance = 0;
    this.x *= 0.4;
    this.fuel = Math.min(PLANE.startFuel, this.fuel + 26);
    if (this.isRunwayLeg) this.say("All parcels delivered — bring her home to the runway.");
  }

  land(events) {
    const sink = -this.verticalSpeed;
    const soft = sink < 420 && this.speed < 92;
    this.landingGrade = soft ? "Feather-soft touchdown" : "A firm, honest landing";
    this.score += SCORE.landing + (soft ? SCORE.softLanding : 0)
      + Math.round(this.fuel) * SCORE.fuelPerPoint
      + Math.round(this.hull) * SCORE.hullPerPoint;
    this.finished = true;
    this.altitude = PLANE.seaLevel + 40;
    return events | EVENT.landed;
  }

  crash(reason, events) {
    this.crashed = true;
    this.crashReason = reason;
    this.shake = 1;
    return events | EVENT.crashed;
  }

  // Retry from the last beacon, keeping parcels already delivered.
  retryLeg() {
    this.crashed = false;
    this.crashReason = "";
    this.distance = 0;
    this.x = 0;
    this.altitude = PLANE.startAltitude;
    this.speed = PLANE.cruiseSpeed;
    this.throttle = 0.62;
    this.fuel = Math.max(this.fuel, 55);
    this.hull = Math.max(this.hull, 60);
    this.say(`Back over ${this.currentLeg.spec.from} — try the leg again.`);
  }
}
