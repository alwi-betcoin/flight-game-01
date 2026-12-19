// TAILWIND POST — game loop and screens. Title, flight, pause and the
// route-complete / down-in-the-dusk endings; fixed-step simulation so the
// flight model feels the same on every display.
import { STEP } from "./config.js";
import { EVENT, World } from "./world.js";
import { Input } from "./input.js";
import { Sound } from "./audio.js";
import { draw } from "./render.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get("seed")) || 7;
const world = new World(seed);
const sound = new Sound();
let screen = "title";
let time = 0;

function announce(message) {
  status.textContent = message;
}

function startRoute() {
  world.reset();
  screen = "play";
  world.say("First parcel: Lantern Rock. Ride the gold ribbons!");
  announce("Flight started. Deliver three parcels, then land on the home runway.");
}

const input = new Input(canvas, (key) => {
  sound.unlock();
  if (key === "m") {
    sound.muted = !sound.muted;
    announce(sound.muted ? "Sound off." : "Sound on.");
    return;
  }
  if (screen === "title" && (key === "enter" || key === "pointer" || key === " ")) {
    startRoute();
  } else if (screen === "play" && key === "p") {
    screen = "paused";
  } else if (screen === "paused" && (key === "p" || key === "enter")) {
    screen = "play";
  } else if (screen === "end" && world.crashed && key === "r") {
    world.retryLeg();
    screen = "play";
    announce("Retrying from the last beacon.");
  } else if (screen === "end" && key === "enter") {
    startRoute();
  }
});

// Screenshot staging: a fixed scene, rendered once per frame, no input.
const shot = params.get("shot");
if (shot) {
  screen = stageShot(shot, world);
  time = 12.4;
  draw(ctx, world, screen, time);
} else {
  // Title backdrop: the plane already flying the first leg gently.
  world.distance = 640;
  world.wind = "lift";
}

let last = performance.now();
let accumulator = 0;
let stormSoundAt = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (shot) {
    draw(ctx, world, screen, time);
    return;
  }
  time += elapsed;

  if (screen === "play") {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const events = world.step(STEP, input.read());
      if (events & EVENT.parcel) {
        sound.parcel();
        announce(`Parcel delivered. ${world.parcels} of 3.`);
      }
      if (events & EVENT.scrape) sound.scrape();
      if ((events & EVENT.stormHit) && time - stormSoundAt > 0.9) {
        stormSoundAt = time;
        sound.storm();
      }
      if (events & EVENT.landed) {
        screen = "end";
        sound.landed();
        announce(`Route complete. Score ${world.score}.`);
      }
      if (events & EVENT.crashed) {
        screen = "end";
        sound.crashed();
        announce(world.crashReason);
      }
    }
  } else if (screen === "title") {
    // Gentle autopilot behind the title panel.
    world.bank = Math.sin(time * 0.5) * 0.3;
    world.pitch = Math.sin(time * 0.7) * 0.18;
    world.distance = 640 + Math.sin(time * 0.22) * 130;
    world.altitude = 2400 + Math.sin(time * 0.6) * 160;
    world.wind = "lift";
  }
  sound.update(world, screen === "play");
  draw(ctx, world, screen, time);
}
requestAnimationFrame(frame);
