// EMBER DASH — tuning constants.
// One place for every number that shapes how the game feels: arena size,
// player speed and dash, orb and wisp behaviour, wave escalation, scoring.

export const ARENA = {
  width: 1280,
  height: 720,
  margin: 28,
};

export const PLAYER = {
  radius: 14,
  speed: 340,
  dashSpeed: 920,
  dashTime: 0.16,
  dashCooldown: 0.9,
  dashInvuln: 0.3,
  hitInvuln: 1.6,
  accel: 2600,
  friction: 2200,
  trailEvery: 0.018,
};

export const ORB = {
  radius: 9,
  collectRadius: 30,
  baseValue: 10,
  spawnEvery: 0.85,
  spawnFasterPerWave: 0.045,
  minSpawnEvery: 0.45,
  maxOnField: 6,
  comboWindow: 3.0,
  comboMax: 8,
};

export const WISP = {
  radius: 16,
  baseSpeed: 62,
  speedPerWave: 9,
  maxSpeed: 190,
  spawnEvery: 3.2,
  spawnFasterPerWave: 0.22,
  minSpawnEvery: 1.1,
  baseCount: 2,
  maxCount: 9,
  snuffValue: 25,
  wobble: 1.9,
};

export const WAVES = {
  orbsPerWave: 10,
  bannerTime: 1.6,
};

export const LIVES = 3;

export const COLORS = {
  bgTop: '#14102e',
  bgBottom: '#070512',
  arenaLine: 'rgba(124, 92, 255, 0.35)',
  orb: '#39e6ff',
  orbCore: '#e8feff',
  wisp: '#ff4d6d',
  wispCore: '#ffb3c0',
  ember: '#ff9a1f',
  emberCore: '#ffe9a8',
  emberTrail: '#ff6a00',
  text: '#f4f1ff',
  dimText: '#9d94c9',
  gold: '#ffd166',
  danger: '#ff4d6d',
  combo: '#7CFFB2',
};

export const SHOT = {
  // Staged values for the screenshot states (?shot=start|play|end&seed=N).
  playScore: 1240,
  playWave: 3,
  playCombo: 5,
  playOrbsCollected: 31,
  endScore: 1240,
  endWave: 3,
  endOrbsCollected: 41,
};
