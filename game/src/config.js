// Lantern Tide — static game data: species, spots, gear, weather.
// Every name, fish and price here is original to this game.

export const VIEW = { w: 1280, h: 800, horizon: 318 };
export const DAY = { startHour: 6, endHour: 20, seconds: 210 }; // one full day of fishing

// Rarity tiers: stars shown on the catch card, colour used across the UI.
export const RARITY = [
  { name: 'Common',   stars: 1, color: '#b8c9d4' },
  { name: 'Uncommon', stars: 2, color: '#7fd08c' },
  { name: 'Rare',     stars: 3, color: '#5fb6e8' },
  { name: 'Epic',     stars: 4, color: '#c792ea' },
  { name: 'Legendary',stars: 5, color: '#ffb84d' },
];

// zones: 0 shallows, 1 mid-water, 2 deep channel.  likes: time bands that bite best
// (dawn / day / dusk).  fight: how hard it pulls on the line, 1 (gentle) .. 10 (brute).
export const SPECIES = [
  { id:'minnow',  name:'Pale Minnow',    rarity:0, zones:[0],    spots:[0,1],   likes:['dawn','day'],  kg:[0.05,0.3],  base:6,   fight:1, pattern:'plain',  body:'#cfe3ea', belly:'#f4fafc', fin:'#9db9c6', blurb:'A silver flicker. The pier cats approve.' },
  { id:'perch',   name:'Ember Perch',    rarity:0, zones:[0,1],  spots:[0,1,2], likes:['day'],         kg:[0.3,1.1],   base:14,  fight:2, pattern:'bars',   body:'#e08a4c', belly:'#f7d9ae', fin:'#b85f2e', blurb:'Warm as a coal, striped like one too.' },
  { id:'dace',    name:'Reed Dace',      rarity:0, zones:[0],    spots:[0],     likes:['dawn'],        kg:[0.2,0.8],   base:12,  fight:2, pattern:'stripe', body:'#8fb573', belly:'#e6efc8', fin:'#5f8448', blurb:'Hides in the reeds, darts like gossip.' },
  { id:'bream',   name:'Copper Bream',   rarity:1, zones:[1],    spots:[0,1],   likes:['day','dusk'],  kg:[0.8,2.6],   base:30,  fight:3, pattern:'scales', body:'#c47b4a', belly:'#eed3a8', fin:'#96603a', blurb:'A deep, slow coin of a fish.' },
  { id:'kelpling',name:'Kelpling',       rarity:1, zones:[0,1],  spots:[1],     likes:['day'],         kg:[0.4,1.4],   base:34,  fight:3, pattern:'spots',  body:'#4f9e6e', belly:'#cfe8b8', fin:'#2f6e4c', blurb:'Wears the kelp bed like a coat.' },
  { id:'trout',   name:'Glass Trout',    rarity:1, zones:[1,2],  spots:[2],     likes:['dawn','dusk'], kg:[0.6,2.2],   base:42,  fight:4, pattern:'spots',  body:'#7fb6c9', belly:'#eef7f2', fin:'#e88ca0', blurb:'So clear you can see its intentions.' },
  { id:'catfish', name:'Mudwhisker',     rarity:2, zones:[2],    spots:[0,2],   likes:['dusk'],        kg:[2.0,7.5],   base:78,  fight:6, pattern:'plain',  body:'#6b6f7e', belly:'#c9cdd6', fin:'#494d5c', blurb:'Old, whiskered, and deeply unbothered.' },
  { id:'pike',    name:'Spear Pike',     rarity:2, zones:[1],    spots:[1,2],   likes:['day'],         kg:[1.5,5.0],   base:86,  fight:7, pattern:'stripe', body:'#5d8a5a', belly:'#e8e4b8', fin:'#3c5f3e', blurb:'A thrown spear that decided to swim.' },
  { id:'koi',     name:'Moonfin Koi',    rarity:3, zones:[1,2],  spots:[1,2],   likes:['dusk'],        kg:[1.2,4.0],   base:170, fight:6, pattern:'patches',body:'#f2ede2', belly:'#fffaf0', fin:'#e86a5a', blurb:'White as moonlight, patched with ember.' },
  { id:'eel',     name:'Lantern Eel',    rarity:3, zones:[2],    spots:[2],     likes:['dusk'],        kg:[0.9,3.2],   base:190, fight:8, pattern:'glow',   body:'#2e4a6e', belly:'#7fd8d0', fin:'#1d3350', blurb:'It carries its own small harbour light.' },
  { id:'sturgeon',name:'Old Granite',    rarity:4, zones:[2],    spots:[2],     likes:['dawn','dusk'], kg:[9.0,22.0],  base:420, fight:10,pattern:'scales', body:'#7a7f8c', belly:'#d8dbe2', fin:'#545866', blurb:'Older than the pier. It remembers nets.' },
  { id:'comet',   name:'Comet Carp',     rarity:4, zones:[0,1,2],spots:[0,1,2], likes:['dawn'],        kg:[2.5,6.0],   base:380, fight:9, pattern:'glow',   body:'#e8a13c', belly:'#ffe9b8', fin:'#c95f2e', blurb:'Seen at first light, gone by breakfast.' },
];

export const SPOTS = [
  { name:'Pier Shallows', key:'1', note:'Easy casts, honest fish',   rareBonus:0.0, biteSpeed:1.15 },
  { name:'Kelp Bed',      key:'2', note:'Cover for shy species',     rareBonus:0.5, biteSpeed:0.95 },
  { name:'Deep Channel',  key:'3', note:'Slow bites, heavy fish',    rareBonus:1.0, biteSpeed:0.75 },
];

export const WEATHERS = [
  { id:'calm',   name:'Calm',        icon:'○', bite:1.0,  rare:0.0, note:'Glass water. Fish can see you think.' },
  { id:'breeze', name:'Sea breeze',  icon:'≈', bite:1.15, rare:0.3, note:'A ripple hides the line.' },
  { id:'rain',   name:'Soft rain',   icon:'☂', bite:1.3,  rare:0.6, note:'Rain drums the surface — they rise.' },
  { id:'golden', name:'Golden hour', icon:'☀', bite:1.1,  rare:1.2, note:'The light turns everything valuable.' },
];

// Shop stock. Each line upgrades in tiers; buying replaces the tier below it.
export const GEAR = [
  { id:'bait', name:'Bait', tiers:[
    { name:'Garden Worms',  cost:0,   note:'Trusty. Smells like soil.',        bite:1.0,  rare:0.0 },
    { name:'Brine Shrimp',  cost:90,  note:'Bites come sooner.',               bite:1.35, rare:0.3 },
    { name:'Glow Lure',     cost:240, note:'Rare fish cannot look away.',      bite:1.5,  rare:1.1 },
  ]},
  { id:'rod', name:'Rod', tiers:[
    { name:'Bamboo Rod',    cost:0,   note:'Bends. Mostly where you want.',    cast:1.0,  reel:1.0,  forgive:1.0 },
    { name:'Ashwood Rod',   cost:140, note:'Longer casts, steadier reel.',     cast:1.18, reel:1.2,  forgive:1.25 },
    { name:'Tideglass Rod', cost:360, note:'Sings when a legend is near.',     cast:1.35, reel:1.45, forgive:1.6 },
  ]},
  { id:'line', name:'Line', tiers:[
    { name:'Cotton Line',   cost:0,   note:'Hold your nerve, not too hard.',   strength:1.0 },
    { name:'Braided Line',  cost:110, note:'Tension forgives you more.',       strength:1.5 },
    { name:'Moonthread',    cost:300, note:'Nearly unbreakable. Nearly.',      strength:2.2 },
  ]},
  { id:'lantern', name:'Pier Lantern', tiers:[
    { name:'No lantern',    cost:0,   note:'Dusk is just dark.',               dusk:0.0 },
    { name:'Paper Lantern', cost:80,  note:'Dusk rares gather in its glow.',   dusk:1.0 },
    { name:'Harbour Lamp',  cost:220, note:'The whole channel glows amber.',   dusk:2.0 },
  ]},
];

export function speciesById(id) { return SPECIES.find(s => s.id === id); }
export function timeBand(hour) { return hour < 9 ? 'dawn' : hour >= 17 ? 'dusk' : 'day'; }
export function clockText(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
}
