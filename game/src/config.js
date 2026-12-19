// TAILWIND POST — tuning constants. One place for every number the flight
// model, the wind ribbons and the three deliveries are balanced around.
export const VIEW = { width: 1280, height: 800, horizon: 318 };
export const STEP = 1 / 60;

// The parcel plane: speeds in knots, altitude in feet, fuel in percent.
export const PLANE = {
  minSpeed: 52,
  cruiseSpeed: 96,
  maxSpeed: 148,
  boostSpeed: 172,
  stallSpeed: 58,
  startAltitude: 2400,
  ceiling: 5200,
  seaLevel: 620,
  startFuel: 100,
  startHull: 100,
};

// Wind ribbons: the readable heart of the game. Gold lifts, blue sinks,
// purple storm shoves and damages. Colour is the instruction.
export const WIND = {
  lift: { name: "LIFT", colour: "#ffc845", glow: "rgba(255,200,69,0.55)", climb: 430 },
  sink: { name: "SINK", colour: "#4db8ff", glow: "rgba(77,184,255,0.50)", climb: -520 },
  storm: { name: "STORM", colour: "#c77dff", glow: "rgba(199,125,255,0.55)", climb: -240 },
  calm: { name: "CALM", colour: "#ffe9c4", glow: "rgba(255,233,196,0.35)", climb: 0 },
};

// Three deliveries, then the runway. Each leg narrows the ribbons and the
// third adds storm gates across the route.
export const LEGS = [
  { from: "Ember Cay", to: "Lantern Rock", distance: 2600, ringRadius: 300, wind: ["lift", "calm", "sink", "lift"] },
  { from: "Lantern Rock", to: "Gullspire", distance: 3100, ringRadius: 255, wind: ["sink", "lift", "calm", "lift", "sink"] },
  { from: "Gullspire", to: "Violet Watch", distance: 3600, ringRadius: 215, wind: ["lift", "storm", "sink", "lift", "storm"] },
  { from: "Violet Watch", to: "Home Runway", distance: 2800, ringRadius: 330, wind: ["calm", "lift", "sink", "calm"] },
];

export const SCORE = {
  parcel: 1000,
  cleanRing: 350,
  fuelPerPoint: 12,
  hullPerPoint: 6,
  landing: 800,
  softLanding: 500,
};

export const PALETTE = {
  ink: "#1b1437",
  paper: "#fff3d6",
  gold: "#ffc845",
  amber: "#ff9e45",
  coral: "#ff6b5e",
  teal: "#2ec4b6",
  skyTop: "#241a52",
  skyMid: "#6b3a7d",
  skyLow: "#ff9e5e",
  sea: "#1d4e6b",
  seaLight: "#2a7a9b",
};
