// Lantern Tide — game state, species picking, catch maths, shop, day grading.
import { SPECIES, SPOTS, WEATHERS, GEAR, DAY, timeBand } from './config.js';

export function createGameState() {
  return {
    phase: 'title',            // title|idle|charging|casting|waiting|bite|reeling|caught|dayEnd
    overlay: null,             // null|shop|log|help|pause
    time: 0,                   // seconds since load (animation clock)
    day: 1, hour: DAY.startHour, weather: WEATHERS[0], weatherTimer: 40,
    spot: 0, aimX: 880, power: 0, powerDir: 1,
    coins: 40, dayWorth: 0, caughtToday: 0, totalCaught: 0,
    gearTier: { bait: 0, rod: 0, line: 0, lantern: 0 },
    collection: {},            // speciesId -> { count, bestKg }
    dayLog: [],                // today's catches, newest last
    bestDayWorth: loadBestDay(),
    bobber: null,              // { x, y, vx, vy, zone, perfect }
    bite: null,                // { species, wait, nibbles, window }
    fight: null,               // reeling minigame state
    lastCatch: null, message: '', messageTimer: 0, banner: '', bannerTimer: 0,
    particles: [], floaters: [], ambientFish: seedAmbientFish(),
    clouds: seedClouds(), birds: [], rainDrops: [],
    shake: 0, flash: 0, muted: false, startedAt: 0,
  };
}

function loadBestDay() {
  try { return Number(localStorage.getItem('lantern-tide-best-day')) || 0; } catch { return 0; }
}
export function saveBestDay(value) {
  try { localStorage.setItem('lantern-tide-best-day', String(value)); } catch { /* offline file: fine */ }
}

function seedAmbientFish() {
  const fish = [];
  for (let i = 0; i < 14; i++) fish.push({
    x: 120 + Math.random() * 1120, y: 400 + Math.random() * 330,
    vx: (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 30),
    size: 14 + Math.random() * 30, species: SPECIES[(Math.random() * 8) | 0],
    phase: Math.random() * Math.PI * 2,
  });
  return fish;
}
function seedClouds() {
  const clouds = [];
  for (let i = 0; i < 7; i++) clouds.push({
    x: Math.random() * 1400 - 60, y: 26 + Math.random() * 130,
    scale: 0.6 + Math.random() * 1.1, speed: 4 + Math.random() * 8,
  });
  return clouds;
}

export function gearStat(state, id) {
  const line = GEAR.find(g => g.id === id);
  return line.tiers[state.gearTier[id]];
}
export function nextTier(state, id) {
  const line = GEAR.find(g => g.id === id);
  const next = state.gearTier[id] + 1;
  return next < line.tiers.length ? line.tiers[next] : null;
}
export function buyNextTier(state, id) {
  const next = nextTier(state, id);
  if (!next) return 'maxed';
  if (state.coins < next.cost) return 'poor';
  state.coins -= next.cost;
  state.gearTier[id]++;
  return 'bought';
}

// Which fish takes the bait: spot, cast zone, time of day, weather and gear all vote.
export function pickSpecies(state, zone) {
  const band = timeBand(state.hour);
  const rareBoost = SPOTS[state.spot].rareBonus + state.weather.rare
    + gearStat(state, 'bait').rare
    + (band === 'dusk' ? gearStat(state, 'lantern').dusk : 0);
  let total = 0;
  const weights = SPECIES.map(sp => {
    if (!sp.spots.includes(state.spot) || !sp.zones.includes(zone)) return 0;
    let w = [100, 55, 26, 11, 4][sp.rarity];
    if (sp.likes.includes(band)) w *= 2.1; else w *= 0.45;
    w *= Math.pow(1.55, sp.rarity * Math.min(2.4, rareBoost) * 0.55);
    total += w;
    return w;
  });
  let roll = Math.random() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0 && weights[i] > 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(species) {
  const [lo, hi] = species.kg;
  const t = Math.pow(Math.random(), 1.6);           // most fish are modest, a few are monsters
  return lo + (hi - lo) * t;
}

export function catchValue(species, kg, perfectHook) {
  const [lo, hi] = species.kg;
  const sizeFactor = 0.65 + 1.15 * ((kg - lo) / Math.max(0.01, hi - lo));
  let value = Math.round(species.base * sizeFactor);
  if (perfectHook) value = Math.round(value * 1.25);
  return Math.max(2, value);
}

export function recordCatch(state, species, kg, value, perfectHook) {
  const entry = { speciesId: species.id, name: species.name, rarity: species.rarity,
                  kg, value, perfectHook, hour: state.hour };
  state.dayLog.push(entry);
  state.caughtToday++;
  state.totalCaught++;
  state.coins += value;
  state.dayWorth += value;
  const known = state.collection[species.id];
  const isNew = !known;
  const isRecord = !known || kg > known.bestKg;
  state.collection[species.id] = {
    count: (known?.count || 0) + 1,
    bestKg: Math.max(known?.bestKg || 0, kg),
  };
  return { ...entry, isNew, isRecord };
}

export function bestCatchOfDay(state) {
  return state.dayLog.reduce((best, c) => (!best || c.value > best.value ? c : best), null);
}

export function dayGrade(state) {
  const worth = state.dayWorth;
  if (worth >= 900) return { grade: 'S', line: 'The harbour will talk about today.' };
  if (worth >= 600) return { grade: 'A', line: 'A basket the market envies.' };
  if (worth >= 380) return { grade: 'B', line: 'Honest work, well fed.' };
  if (worth >= 200) return { grade: 'C', line: 'Supper, at least. And a story.' };
  return { grade: 'D', line: 'The fish won today. Tomorrow, then.' };
}

export function startNextDay(state) {
  state.day++;
  state.hour = DAY.startHour;
  state.dayWorth = 0;
  state.caughtToday = 0;
  state.dayLog = [];
  state.bobber = null; state.bite = null; state.fight = null; state.lastCatch = null;
  state.phase = 'idle';
  state.weather = WEATHERS[(Math.random() * 3) | 0];
  state.weatherTimer = 45;
}
