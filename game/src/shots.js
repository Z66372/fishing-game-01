// Lantern Tide — staged states for screenshots (?shot=cover|catch|shop|log).
// These set up real game state and let the normal renderer draw it; nothing
// is composited or faked, the same code paths run in ordinary play.
import { WEATHERS, speciesById } from './config.js';
import { recordCatch } from './state.js';

function seedDay(state, catches) {
  state.dayLog = []; state.caughtToday = 0; state.dayWorth = 0; state.collection = {};
  for (const [id, kg, value, hour] of catches) {
    state.hour = hour;
    recordCatch(state, speciesById(id), kg, value, false);
  }
}
function fixScenery(state) {
  state.clouds = [
    { x: 540, y: 92, scale: 0.72, speed: 0 }, { x: 640, y: 48, scale: 0.8, speed: 0 },
    { x: 1010, y: 96, scale: 1.2, speed: 0 }, { x: 430, y: 140, scale: 0.62, speed: 0 },
  ];
  state.birds = [
    { x: 880, y: 120, vx: 0, phase: 1 }, { x: 930, y: 146, vx: 0, phase: 3 },
    { x: 820, y: 158, vx: 0, phase: 5 },
  ];
  state.time = 12.4;
}

export function stageShot(state, name) {
  fixScenery(state);
  state.shotMode = true;
  state.day = 2;
  if (name === 'cover') {
    // Golden dusk at the kelp bed, a Moonfin Koi on the line, day already counted.
    state.spot = 1; state.weather = WEATHERS[3]; state.hour = 17.85;
    state.coins = 214; state.gearTier = { bait: 1, rod: 1, line: 1, lantern: 1 };
    seedDay(state, [
      ['dace', 0.62, 18, 6.6], ['perch', 0.94, 24, 8.2], ['kelpling', 1.1, 52, 10.4],
      ['bream', 2.1, 58, 12.1], ['trout', 1.8, 74, 14.3], ['pike', 3.4, 128, 16.2],
      ['koi', 2.6, 212, 17.4],
    ]);
    state.coins = 214; state.hour = 17.85;
    state.phase = 'reeling';
    state.fight = {
      species: speciesById('koi'), kg: 3.35, perfectHook: true,
      progress: 68, tension: 61, stamina: 44, surgeState: 'warn', surgeTimer: 0.6,
      snapTimer: 0, startX: 1080, fishPos: { x: 812, y: 398 }, fishSize: 216, fishDir: -1,
      reelClickTimer: 0, strainTimer: 0,
    };
    state.banner = 'A Moonfin Koi is on!';
    state.bannerTimer = 2.4;
    for (let i = 0; i < 26; i++) state.particles.push({
      x: 812 + (Math.random() - 0.5) * 190, y: 348 + Math.random() * 30,
      vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 90,
      size: 2 + Math.random() * 3.4, color: '#eaf7fc', life: 0.7, maxLife: 0.7, gravity: 260,
    });
  } else if (name === 'catch') {
    // The catch card: an epic Lantern Eel at dusk, log strip counting the day.
    state.spot = 2; state.weather = WEATHERS[1]; state.hour = 18.35;
    state.gearTier = { bait: 2, rod: 1, line: 1, lantern: 2 };
    seedDay(state, [
      ['perch', 0.8, 21, 7.1], ['trout', 2.0, 82, 9.4], ['catfish', 5.6, 132, 13.2],
      ['pike', 4.1, 149, 15.6], ['koi', 3.0, 238, 17.2],
    ]);
    const eel = speciesById('eel');
    state.hour = 18.35;
    state.lastCatch = recordCatch(state, eel, 2.74, 286, true);
    state.coins = 388;
    state.phase = 'caught';
    state.bobber = { x: 1010, y: 344, zone: 2, perfect: true };
  } else if (name === 'shop') {
    state.spot = 0; state.weather = WEATHERS[0]; state.hour = 12.4;
    state.gearTier = { bait: 1, rod: 1, line: 0, lantern: 1 };
    seedDay(state, [
      ['minnow', 0.24, 9, 6.8], ['perch', 1.02, 27, 8.0], ['dace', 0.7, 20, 9.2],
      ['bream', 2.4, 66, 10.5], ['kelpling', 1.25, 58, 11.3], ['pike', 3.0, 116, 12.1],
    ]);
    state.coins = 640; state.hour = 12.4;
    state.phase = 'idle'; state.overlay = 'shop';
    state.bobber = { x: 900, y: 344, zone: 1, perfect: false };
  } else if (name === 'log') {
    state.spot = 1; state.weather = WEATHERS[2]; state.hour = 18.1;
    state.gearTier = { bait: 1, rod: 2, line: 1, lantern: 1 };
    seedDay(state, [
      ['dace', 0.58, 17, 6.4], ['comet', 4.4, 512, 6.9], ['perch', 0.9, 23, 8.3],
      ['kelpling', 1.2, 55, 10.1], ['bream', 2.2, 61, 11.8], ['trout', 1.9, 79, 13.5],
      ['catfish', 6.1, 144, 15.2], ['pike', 3.8, 139, 16.4], ['koi', 2.9, 231, 17.6],
    ]);
    // a few earlier days of collection history
    state.collection.eel = { count: 1, bestKg: 2.74 };
    state.hour = 18.1; state.totalCaught = 47; state.bestDayWorth = 1186; state.coins = 512;
    state.phase = 'idle'; state.overlay = 'log';
    state.bobber = { x: 860, y: 344, zone: 1, perfect: false };
  }
  return state;
}
