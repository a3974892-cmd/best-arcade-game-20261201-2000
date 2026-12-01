// EMBER DASH — all canvas drawing: background, entities, HUD, screens.
// This file only draws what the world holds; it never changes game state.

import { ARENA, COLORS } from './config.js';

const TAU = Math.PI * 2;

function glowCircle(ctx, x, y, radius, color, coreColor) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.4);
  g.addColorStop(0, coreColor);
  g.addColorStop(0.35, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.62, 0, TAU);
  ctx.fill();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? COLORS.danger : 'rgba(255,77,109,0.18)';
  ctx.fill();
  ctx.strokeStyle = COLORS.danger;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawBackground(ctx, world, time) {
  const g = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  g.addColorStop(0, COLORS.bgTop);
  g.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  for (const star of world.stars) {
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * star.speed + star.twinkle));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillStyle = '#cfc8ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Arena frame.
  ctx.strokeStyle = COLORS.arenaLine;
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA.margin, ARENA.margin + 46, ARENA.width - ARENA.margin * 2, ARENA.height - ARENA.margin * 2 - 46);
}

function drawOrbs(ctx, world, time) {
  for (const orb of world.orbs) {
    const pulse = 1 + 0.18 * Math.sin(time * 3 + orb.phase);
    glowCircle(ctx, orb.x, orb.y, 9 * pulse, COLORS.orb, COLORS.orbCore);
    ctx.strokeStyle = 'rgba(57,230,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, 15 * pulse, 0, TAU);
    ctx.stroke();
  }
}

function drawWisps(ctx, world, time) {
  for (const w of world.wisps) {
    const flicker = 1 + 0.12 * Math.sin(time * 9 + w.phase);
    const r = 16 * flicker;
    const g = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, r * 2.2);
    g.addColorStop(0, COLORS.wispCore);
    g.addColorStop(0.4, COLORS.wisp);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w.x, w.y, r * 2.2, 0, TAU);
    ctx.fill();
    // Wisp body: a dark ember with angry eyes — the threat must read fast.
    ctx.fillStyle = '#3d0a18';
    ctx.beginPath();
    ctx.arc(w.x, w.y, r * 0.85, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = COLORS.wisp;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(w.x - r * 0.32, w.y - r * 0.15, r * 0.16, 0, TAU);
    ctx.arc(w.x + r * 0.32, w.y - r * 0.15, r * 0.16, 0, TAU);
    ctx.fill();
  }
}

function drawPlayer(ctx, world, time) {
  const p = world.player;
  if (!p) return;
  if (p.invuln > 0 && world.state === 'playing' && Math.floor(time * 12) % 2 === 0 && p.dashTime <= 0) {
    // Invulnerability blink: the player is safe but the game says so.
    ctx.globalAlpha = 0.45;
  }
  const dashing = p.dashTime > 0;
  const flame = 1 + 0.15 * Math.sin(time * 11);
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * (dashing ? 3.4 : 2.6) * flame);
  g.addColorStop(0, COLORS.emberCore);
  g.addColorStop(0.35, COLORS.ember);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius * (dashing ? 3.4 : 2.6) * flame, 0, TAU);
  ctx.fill();
  // Coal core with a bright rim.
  ctx.fillStyle = '#4a1503';
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = COLORS.emberCore;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = COLORS.emberCore;
  ctx.beginPath();
  ctx.arc(p.x + p.faceX * 4, p.y + p.faceY * 4, p.radius * 0.45, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (p.dashCooldown > 0 && world.state === 'playing') {
    // Dash recharge ring under the player.
    const frac = 1 - p.dashCooldown / 0.9;
    ctx.strokeStyle = 'rgba(255,209,102,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 7, -Math.PI / 2, -Math.PI / 2 + TAU * frac);
    ctx.stroke();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px Arial, sans-serif';
  for (const pp of world.popups) {
    ctx.globalAlpha = Math.min(1, pp.life / pp.maxLife);
    ctx.fillStyle = pp.color;
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  // Score, top centre, always the biggest number on screen.
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(String(world.score).padStart(6, '0'), ARENA.width / 2, 44);
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('S C O R E', ARENA.width / 2, 20);

  // Lives, top left, as hearts.
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('LIVES', ARENA.margin + 4, 20);
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, ARENA.margin + 16 + i * 30, 36, 15, i < world.lives);
  }

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('WAVE', ARENA.width - ARENA.margin - 4, 20);
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(String(world.wave), ARENA.width - ARENA.margin - 4, 46);

  // Combo meter under the score.
  if (world.combo > 1) {
    const frac = Math.max(0, world.comboTimer / 3);
    const w = 150;
    const x = ARENA.width / 2 - w / 2;
    const y = 54;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(x, y, w, 6);
    ctx.fillStyle = COLORS.combo;
    ctx.fillRect(x, y, w * frac, 6);
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillStyle = COLORS.combo;
    ctx.fillText(`COMBO x${world.combo}`, ARENA.width / 2, 78);
  }
}

function drawBanner(ctx, world) {
  if (!world.banner || world.bannerTime <= 0) return;
  const a = Math.min(1, world.bannerTime / 0.5);
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px Arial, sans-serif';
  ctx.fillStyle = COLORS.gold;
  ctx.shadowColor = COLORS.gold;
  ctx.shadowBlur = 24;
  ctx.fillText(world.banner, ARENA.width / 2, ARENA.height / 2 - 40);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, world, time) {
  ctx.textAlign = 'center';
  const bob = Math.sin(time * 1.4) * 6;
  ctx.font = 'bold 92px Arial, sans-serif';
  ctx.fillStyle = COLORS.ember;
  ctx.shadowColor = COLORS.ember;
  ctx.shadowBlur = 34;
  ctx.fillText('EMBER DASH', ARENA.width / 2, 252 + bob);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText('Kindle the dark. Outrun the wisps.', ARENA.width / 2, 302 + bob);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('WASD / arrows or mouse to move  ·  SPACE / click to dash', ARENA.width / 2, 352);
  ctx.fillText('Collect kindling to build a combo  ·  Dash through wisps to snuff them', ARENA.width / 2, 382);
  ctx.fillText('A wisp touch costs a life. Three lives. Every 10 kindling, a new wave.', ARENA.width / 2, 412);
  if (Math.floor(time * 1.6) % 2 === 0) {
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillStyle = COLORS.gold;
    ctx.fillText('PRESS ENTER OR CLICK TO PLAY', ARENA.width / 2, 480);
  }
  if (world.best > 0) {
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText(`BEST  ${world.best}`, ARENA.width / 2, 530);
  }
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(5, 3, 14, 0.72)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.font = 'bold 72px Arial, sans-serif';
  ctx.fillStyle = COLORS.danger;
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', ARENA.width / 2, 238);
  ctx.shadowBlur = 0;
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText(world.deathReason, ARENA.width / 2, 282);
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('FINAL SCORE', ARENA.width / 2, 348);
  ctx.font = 'bold 64px Arial, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(String(world.score), ARENA.width / 2, 418);
  ctx.font = '20px Arial, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`Wave ${world.wave}  ·  ${world.orbsCollected} kindling gathered  ·  ${world.snuffed} wisps snuffed`, ARENA.width / 2, 462);
  ctx.font = 'bold 19px Arial, sans-serif';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(`BEST  ${world.best}`, ARENA.width / 2, 500);
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    ctx.font = 'bold 23px Arial, sans-serif';
    ctx.fillStyle = COLORS.text;
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', ARENA.width / 2, 566);
  }
}

export function render(ctx, world, time) {
  ctx.save();
  if (world.shake > 0.3) {
    const s = world.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, world, time);
  drawOrbs(ctx, world, time);
  drawWisps(ctx, world, time);
  if (world.state !== 'over') drawPlayer(ctx, world, time);
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  if (world.state !== 'title') drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world, time);
  if (world.state === 'over') drawGameOver(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 40, 70, ${world.flash * 0.5})`;
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  }
  ctx.restore();
}
