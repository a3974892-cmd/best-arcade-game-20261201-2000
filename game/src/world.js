// EMBER DASH — the game world: player, orbs, wisps, particles, waves.
// Owns every rule: movement and dash, collecting and combos, wisp
// spawning and homing, lives, wave escalation, and the score.
// Rendering lives in render.js; this file only moves numbers.

import { ARENA, PLAYER, ORB, WISP, WAVES, LIVES, COLORS, SHOT } from './config.js';
import { range, angle } from './random.js';

const TAU = Math.PI * 2;

export function createWorld(rng) {
  const world = {
    state: 'title',
    time: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    lives: LIVES,
    wave: 1,
    orbsCollected: 0,
    orbsThisWave: 0,
    snuffed: 0,
    best: 0,
    shake: 0,
    flash: 0,
    banner: null,
    bannerTime: 0,
    deathReason: '',
    player: null,
    orbs: [],
    wisps: [],
    particles: [],
    popups: [],
    orbTimer: 0,
    wispTimer: 0,
    stars: [],
  };

  try {
    world.best = Number(localStorage.getItem('ember-dash-best') || 0) || 0;
  } catch {
    world.best = 0;
  }

  // A fixed starfield, drawn behind everything.
  for (let i = 0; i < 110; i++) {
    world.stars.push({
      x: rng() * ARENA.width,
      y: rng() * ARENA.height,
      r: 0.6 + rng() * 1.6,
      twinkle: rng() * TAU,
      speed: 0.4 + rng() * 1.2,
    });
  }

  function resetPlayer() {
    world.player = {
      x: ARENA.width / 2,
      y: ARENA.height / 2,
      vx: 0,
      vy: 0,
      radius: PLAYER.radius,
      dashTime: 0,
      dashCooldown: 0,
      invuln: 0,
      trailTimer: 0,
      faceX: 1,
      faceY: 0,
    };
  }

  function burst(x, y, color, count, speed, size) {
    for (let i = 0; i < count; i++) {
      const a = angle(rng);
      const s = range(rng, speed * 0.3, speed);
      world.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: range(rng, 0.35, 0.8),
        maxLife: 0.8,
        color,
        size: range(rng, size * 0.5, size),
      });
    }
  }

  function popup(x, y, text, color) {
    world.popups.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  function spawnOrb() {
    const m = ARENA.margin + 24;
    world.orbs.push({
      x: range(rng, m, ARENA.width - m),
      y: range(rng, m + 50, ARENA.height - m),
      phase: rng() * TAU,
      born: world.time,
    });
  }

  function spawnWisp() {
    const m = ARENA.margin;
    const edge = Math.floor(rng() * 4);
    let x = 0;
    let y = 0;
    if (edge === 0) {
      x = range(rng, m, ARENA.width - m);
      y = m;
    } else if (edge === 1) {
      x = range(rng, m, ARENA.width - m);
      y = ARENA.height - m;
    } else if (edge === 2) {
      x = m;
      y = range(rng, m, ARENA.height - m);
    } else {
      x = ARENA.width - m;
      y = range(rng, m, ARENA.height - m);
    }
    // Never spawn on top of the player: the death must be readable.
    if (world.player && Math.hypot(x - world.player.x, y - world.player.y) < 220) {
      x = ARENA.width - x;
      y = ARENA.height - y;
    }
    world.wisps.push({
      x,
      y,
      vx: 0,
      vy: 0,
      phase: rng() * TAU,
      wobbleSeed: rng() * 100,
    });
  }

  function setBanner(text) {
    world.banner = text;
    world.bannerTime = WAVES.bannerTime;
  }

  function startGame() {
    world.state = 'playing';
    world.score = 0;
    world.combo = 0;
    world.comboTimer = 0;
    world.lives = LIVES;
    world.wave = 1;
    world.orbsCollected = 0;
    world.orbsThisWave = 0;
    world.snuffed = 0;
    world.orbs = [];
    world.wisps = [];
    world.particles = [];
    world.popups = [];
    world.orbTimer = 0.4;
    world.wispTimer = 2.0;
    world.flash = 0;
    world.shake = 0;
    resetPlayer();
    setBanner('WAVE 1');
    for (let i = 0; i < 3; i++) spawnOrb();
  }

  function gameOver(reason) {
    world.state = 'over';
    world.deathReason = reason;
    if (world.score > world.best) {
      world.best = world.score;
      try {
        localStorage.setItem('ember-dash-best', String(world.best));
      } catch {
        // Best score is nice to have, never required.
      }
    }
    burst(world.player.x, world.player.y, COLORS.ember, 46, 260, 4);
    burst(world.player.x, world.player.y, COLORS.wisp, 24, 180, 3);
    world.shake = 14;
    world.flash = 0.5;
  }

  function loseLife(reason) {
    world.lives -= 1;
    world.combo = 0;
    world.comboTimer = 0;
    world.player.invuln = PLAYER.hitInvuln;
    world.shake = 12;
    world.flash = 0.45;
    burst(world.player.x, world.player.y, COLORS.danger, 26, 220, 4);
    popup(world.player.x, world.player.y - 30, 'SNUFFED OUT!', COLORS.danger);
    if (world.lives <= 0) {
      gameOver(reason);
    }
  }

  function collectOrb(orb, audio) {
    world.orbsCollected += 1;
    world.orbsThisWave += 1;
    world.combo = Math.min(world.combo + 1, ORB.comboMax);
    world.comboTimer = ORB.comboWindow;
    const gained = ORB.baseValue * world.combo;
    world.score += gained;
    popup(orb.x, orb.y - 14, `+${gained}`, world.combo > 1 ? COLORS.combo : COLORS.orb);
    burst(orb.x, orb.y, COLORS.orb, 10, 140, 3);
    if (audio) audio.collect(world.combo);
    if (world.orbsThisWave >= WAVES.orbsPerWave) {
      world.orbsThisWave = 0;
      world.wave += 1;
      setBanner(`WAVE ${world.wave}`);
      if (audio) audio.wave();
      for (let i = 0; i < 2; i++) spawnOrb();
    }
  }

  function snuffWisp(wisp, audio) {
    world.snuffed += 1;
    const gained = WISP.snuffValue * Math.max(world.combo, 1);
    world.score += gained;
    popup(wisp.x, wisp.y - 18, `+${gained} SNUFFED`, COLORS.gold);
    burst(wisp.x, wisp.y, COLORS.wisp, 18, 200, 3.5);
    burst(wisp.x, wisp.y, COLORS.ember, 10, 160, 3);
    if (audio) audio.snuff();
  }

  function updatePlaying(dt, input, audio) {
    const p = world.player;
    const now = world.time;

    // --- steering: keys win, otherwise the pointer steers ---
    const mv = input.moveVector();
    let wantX = 0;
    let wantY = 0;
    if (mv.fromKeys) {
      wantX = mv.x;
      wantY = mv.y;
    } else {
      const target = input.pointerTarget(now);
      if (target) {
        const dx = target.x - p.x;
        const dy = target.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 8) {
          const slow = Math.min(1, dist / 90);
          wantX = (dx / dist) * slow;
          wantY = (dy / dist) * slow;
        }
      }
    }

    if (input.takeDash() && p.dashCooldown <= 0 && p.dashTime <= 0) {
      const dx = wantX !== 0 || wantY !== 0 ? wantX : p.faceX;
      const dy = wantX !== 0 || wantY !== 0 ? wantY : p.faceY;
      const len = Math.hypot(dx, dy) || 1;
      p.vx = (dx / len) * PLAYER.dashSpeed;
      p.vy = (dy / len) * PLAYER.dashSpeed;
      p.dashTime = PLAYER.dashTime;
      p.dashCooldown = PLAYER.dashCooldown;
      p.invuln = Math.max(p.invuln, PLAYER.dashInvuln);
      if (audio) audio.dash();
      burst(p.x, p.y, COLORS.emberTrail, 8, 120, 3);
    }

    if (p.dashTime > 0) {
      p.dashTime -= dt;
    } else {
      p.vx += wantX * PLAYER.accel * dt;
      p.vy += wantY * PLAYER.accel * dt;
      const speed = Math.hypot(p.vx, p.vy);
      const max = PLAYER.speed;
      if (speed > max) {
        p.vx = (p.vx / speed) * max;
        p.vy = (p.vy / speed) * max;
      }
      if (wantX === 0 && wantY === 0) {
        const f = Math.max(0, 1 - (PLAYER.friction * dt) / Math.max(speed, 1));
        p.vx *= f;
        p.vy *= f;
      }
    }

    p.x = Math.min(Math.max(p.x + p.vx * dt, ARENA.margin + p.radius), ARENA.width - ARENA.margin - p.radius);
    p.y = Math.min(Math.max(p.y + p.vy * dt, ARENA.margin + 46 + p.radius), ARENA.height - ARENA.margin - p.radius);
    const moving = Math.hypot(p.vx, p.vy);
    if (moving > 40) {
      p.faceX = p.vx / moving;
      p.faceY = p.vy / moving;
    }
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.invuln = Math.max(0, p.invuln - dt);

    p.trailTimer -= dt;
    if (moving > 120 && p.trailTimer <= 0) {
      p.trailTimer = PLAYER.trailEvery;
      world.particles.push({
        x: p.x - p.faceX * p.radius,
        y: p.y - p.faceY * p.radius,
        vx: -p.faceX * 40 + range(rng, -20, 20),
        vy: -p.faceY * 40 + range(rng, -20, 20),
        life: 0.4,
        maxLife: 0.4,
        color: p.dashTime > 0 ? COLORS.gold : COLORS.emberTrail,
        size: range(rng, 2, 4.5),
      });
    }

    // --- combo decay ---
    if (world.comboTimer > 0) {
      world.comboTimer -= dt;
      if (world.comboTimer <= 0) world.combo = 0;
    }

    // --- orb spawning ---
    world.orbTimer -= dt;
    const orbEvery = Math.max(ORB.minSpawnEvery, ORB.spawnEvery - (world.wave - 1) * ORB.spawnFasterPerWave);
    if (world.orbTimer <= 0 && world.orbs.length < ORB.maxOnField) {
      world.orbTimer = orbEvery;
      spawnOrb();
    }

    // --- wisp spawning ---
    const wispTarget = Math.min(WISP.maxCount, WISP.baseCount + world.wave - 1);
    world.wispTimer -= dt;
    const wispEvery = Math.max(WISP.minSpawnEvery, WISP.spawnEvery - (world.wave - 1) * WISP.spawnFasterPerWave);
    if (world.wispTimer <= 0 && world.wisps.length < wispTarget) {
      world.wispTimer = wispEvery;
      spawnWisp();
    }

    // --- orbs: collect ---
    for (let i = world.orbs.length - 1; i >= 0; i--) {
      const orb = world.orbs[i];
      if (Math.hypot(orb.x - p.x, orb.y - p.y) < ORB.collectRadius) {
        world.orbs.splice(i, 1);
        collectOrb(orb, audio);
      }
    }

    // --- wisps: home in, wobble, collide ---
    const wispSpeed = Math.min(WISP.maxSpeed, WISP.baseSpeed + (world.wave - 1) * WISP.speedPerWave);
    for (let i = world.wisps.length - 1; i >= 0; i--) {
      const w = world.wisps[i];
      const dx = p.x - w.x;
      const dy = p.y - w.y;
      const dist = Math.hypot(dx, dy) || 1;
      const wobble = Math.sin(world.time * WISP.wobble + w.wobbleSeed) * 0.7;
      const hx = dx / dist;
      const hy = dy / dist;
      const px = -hy * wobble;
      const py = hx * wobble;
      w.vx += (hx + px * 0.4) * wispSpeed * 2.4 * dt;
      w.vy += (hy + py * 0.4) * wispSpeed * 2.4 * dt;
      const ws = Math.hypot(w.vx, w.vy);
      if (ws > wispSpeed) {
        w.vx = (w.vx / ws) * wispSpeed;
        w.vy = (w.vy / ws) * wispSpeed;
      }
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.x = Math.min(Math.max(w.x, ARENA.margin + WISP.radius), ARENA.width - ARENA.margin - WISP.radius);
      w.y = Math.min(Math.max(w.y, ARENA.margin + 46 + WISP.radius), ARENA.height - ARENA.margin - WISP.radius);

      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d < WISP.radius + p.radius - 2) {
        if (p.dashTime > 0) {
          world.wisps.splice(i, 1);
          snuffWisp(w, audio);
        } else if (p.invuln <= 0) {
          if (audio) audio.hit();
          loseLife('A cinder wisp caught your ember.');
          if (world.state !== 'playing') return;
        }
      }
    }

    // --- particles and popups ---
    for (let i = world.particles.length - 1; i >= 0; i--) {
      const pt = world.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      if (pt.life <= 0) world.particles.splice(i, 1);
    }
    for (let i = world.popups.length - 1; i >= 0; i--) {
      const pp = world.popups[i];
      pp.life -= dt;
      pp.y -= 34 * dt;
      if (pp.life <= 0) world.popups.splice(i, 1);
    }
    if (world.bannerTime > 0) world.bannerTime -= dt;
    world.shake = Math.max(0, world.shake - dt * 26);
    world.flash = Math.max(0, world.flash - dt * 1.4);
  }

  function update(dt, input, audio) {
    world.time += dt;
    if (world.state === 'title') {
      // Idle drift: a few embers wander the title screen.
      if (world.particles.length < 24 && Math.random() < dt * 6) {
        world.particles.push({
          x: range(rng, 60, ARENA.width - 60),
          y: range(rng, 120, ARENA.height - 60),
          vx: range(rng, -12, 12),
          vy: range(rng, -26, -6),
          life: range(rng, 1.5, 3),
          maxLife: 3,
          color: Math.random() < 0.5 ? COLORS.ember : COLORS.orb,
          size: range(rng, 1.5, 3.5),
        });
      }
      for (let i = world.particles.length - 1; i >= 0; i--) {
        const pt = world.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) world.particles.splice(i, 1);
      }
      if (input.takeConfirm() || input.pointerRecentlyDown(world.time)) {
        if (audio) {
          audio.unlock();
          audio.start();
          audio.startMusic();
        }
        startGame();
      }
    } else if (world.state === 'playing') {
      updatePlaying(dt, input, audio);
    } else if (world.state === 'over') {
      for (let i = world.particles.length - 1; i >= 0; i--) {
        const pt = world.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) world.particles.splice(i, 1);
      }
      world.shake = Math.max(0, world.shake - dt * 26);
      world.flash = Math.max(0, world.flash - dt * 1.4);
      if (input.takeConfirm()) {
        if (audio) audio.start();
        startGame();
      }
    }
    input.takeDash();
  }

  // Stage a fixed scene for screenshots: ?shot=start|play|end&seed=N.
  // The scene is built from the seeded RNG, so the same URL always shows
  // the same arrangement.
  function stageShot(kind) {
    resetPlayer();
    world.particles = [];
    world.popups = [];
    world.orbs = [];
    world.wisps = [];
    if (kind === 'start') {
      world.state = 'title';
      world.score = 0;
      world.lives = LIVES;
      world.wave = 1;
      world.combo = 0;
      // Park the ember below the title text, clear of the instructions.
      world.player.x = ARENA.width * 0.5;
      world.player.y = ARENA.height * 0.87;
    } else if (kind === 'play') {
      world.state = 'playing';
      world.score = SHOT.playScore;
      world.wave = SHOT.playWave;
      world.combo = SHOT.playCombo;
      world.comboTimer = 2.2;
      world.lives = LIVES;
      world.orbsCollected = SHOT.playOrbsCollected;
      world.orbsThisWave = 1;
      world.player.x = ARENA.width * 0.42;
      world.player.y = ARENA.height * 0.55;
      world.player.vx = 190;
      world.player.vy = -60;
      world.player.faceX = 0.95;
      world.player.faceY = -0.3;
      world.player.dashTime = 0.1;
      // Staged scenes are for the camera: no death may interrupt them.
      world.player.invuln = 10;
      const orbSpots = [
        [0.62, 0.4],
        [0.7, 0.62],
        [0.3, 0.32],
        [0.55, 0.72],
        [0.82, 0.35],
      ];
      for (const [fx, fy] of orbSpots) {
        world.orbs.push({ x: ARENA.width * fx, y: ARENA.height * fy, phase: rng() * TAU, born: 0 });
      }
      const wispSpots = [
        [0.24, 0.62, 40, -20],
        [0.78, 0.5, -50, 30],
        [0.58, 0.28, 30, 40],
        [0.88, 0.72, -40, -30],
      ];
      for (const [fx, fy, vx, vy] of wispSpots) {
        world.wisps.push({ x: ARENA.width * fx, y: ARENA.height * fy, vx, vy, phase: rng() * TAU, wobbleSeed: rng() * 100 });
      }
      burst(world.player.x - 40, world.player.y + 10, COLORS.emberTrail, 10, 120, 3);
      setBanner('WAVE 3');
      world.bannerTime = 1.6;
    } else if (kind === 'end') {
      world.state = 'over';
      world.score = SHOT.endScore;
      world.wave = SHOT.endWave;
      world.orbsCollected = SHOT.endOrbsCollected;
      world.lives = 0;
      world.deathReason = 'A cinder wisp caught your ember.';
      if (world.score > world.best) world.best = world.score;
      burst(ARENA.width / 2, ARENA.height / 2, COLORS.ember, 30, 220, 4);
    }
  }

  resetPlayer();
  return { world, update, startGame, stageShot };
}
