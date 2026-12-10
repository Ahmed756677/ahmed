import test from 'node:test';
import assert from 'node:assert/strict';
import { OpenSky, StarRound } from '../assets/sky-game.js';

test('a new round lasts 60 seconds and an ordinary miss scores zero', () => {
  const round = new StarRound(400, 300, () => .1);
  round.resume(500);
  round.advance(1500);
  assert.equal(round.remaining, 59_000);
  assert.equal(round.score, 0);
  assert.deepEqual(round.renderPosition(round.player), { x: 200, y: 150 });
  assert.equal(round.player.vx, 0);
  assert.equal(round.player.vy, 0);
});

test('a hit earns one, respawns the collectible and grows the player', () => {
  const round = new StarRound(400, 300, () => .1);
  Object.assign(round.stars[0], { x: 200, y: 150, vx: 0, vy: 0 });
  round.resume(0);
  round.advance(17);
  assert.equal(round.score, 1);
  assert.equal(round.radius, 4.75);
  assert.equal(round.stars[0].x, 40);
  round.advance(34);
  assert.equal(round.score, 1);
});

test('pointer and keyboard directions both receive the original dash impulse', () => {
  const round = new StarRound(400, 300);
  round.keys.add('ArrowRight');
  round.dash();
  assert.equal(round.player.vx, 6.2);
  round.target = { x: 200, y: 100 };
  round.dash();
  assert.equal(round.player.vy, -6.2);
  round.resume(0);
  round.advance(17);
  assert.ok(round.player.y < 150);
});

test('resize preserves time, score, player, targets and in-progress stars', () => {
  const round = new StarRound(400, 300, () => .1);
  round.resume(0);
  Object.assign(round.stars[0], { x: 200, y: 150, vx: 0, vy: 0 });
  round.advance(17);
  round.target = { x: 90, y: 30 };
  round.resize(800, 150);
  assert.deepEqual(round.target, { x: 180, y: 15 });
  assert.equal(round.stars[0].x, 80);
  assert.equal(round.player.y, 75);
  assert.equal(round.remaining, 59_983);
  assert.equal(round.score, 1);
});

test('hidden time contributes neither motion nor countdown and expiry freezes scoring', () => {
  const round = new StarRound(400, 300, () => .2);
  round.resume(100);
  round.pause(10_100);
  const position = { ...round.stars[0] };
  round.advance(120_100);
  assert.deepEqual(round.stars[0], position);
  assert.equal(round.remaining, 50_000);
  round.resume(120_100);
  round.advance(170_099);
  assert.equal(round.remaining, 1);
  round.advance(170_100);
  assert.equal(round.remaining, 0);
  Object.assign(round.stars[0], round.player);
  round.advance(195_000);
  assert.equal(round.score, 0);
});

test('120 Hz samples interpolate the player and drifting stars between 60 Hz steps', () => {
  const round = new StarRound(400, 300, () => .1);
  const step = 1000 / 60;
  round.keys.add('ArrowRight');
  round.resume(0);
  round.advance(step);
  const playerFrom = round.renderPosition(round.player);
  const starFrom = round.renderPosition(round.stars[0]);
  const playerTo = round.player.x;
  const starTo = round.stars[0].x;
  round.advance(step * 1.5);
  const half = round.renderPosition(round.player);
  assert.ok(playerFrom.x < half.x && half.x < playerTo);
  assert.equal(half.x, (playerFrom.x + playerTo) / 2);
  assert.equal(round.renderPosition(round.stars[0]).x, (starFrom.x + starTo) / 2);
  assert.equal(round.player.x, playerTo);
  assert.equal(round.stars[0].x, starTo);
  round.resize(800, 150);
  assert.deepEqual(round.renderPosition(round.player), { x: half.x * 2, y: half.y / 2 });
});

test('wrap and respawn start new drawing segments at their destinations', () => {
  const round = new StarRound(400, 300, () => .1);
  Object.assign(round.player, { x: 419, vx: 4 });
  Object.assign(round.stars[0], { y: -9.99, vy: -.1 });
  Object.assign(round.stars[1], { x: -9, y: 150, vx: 0, vy: 0 });
  round.resume(0);
  round.advance(25);
  assert.equal(round.renderPosition(round.player).x, -20);
  assert.equal(round.renderPosition(round.stars[0]).y, 310);
  assert.equal(round.score, 1);
  assert.deepEqual(round.renderPosition(round.stars[1]), { x: 40, y: 30 });
});

test('activating the field reuses visible idle stars and places covered bodies in open sky', () => {
  const card = { left: 60, top: 80, right: 330, bottom: 220 };
  const pins = [
    { x: 45, y: 22, r: 3, vx: .1, vy: 0 },
    { x: 190, y: 150, r: 2.5, vx: 0, vy: -.1 },
  ];
  const round = new StarRound(390, 300, () => .5, pins);
  round.setSky(new OpenSky(390, 300, card));
  assert.deepEqual(round.renderPosition(round.stars[0]), { x: 45, y: 22 });
  for (const body of [round.player, ...round.stars]) {
    assert.ok(body.x < card.left || body.x > card.right || body.y < card.top || body.y > card.bottom);
    assert.deepEqual(round.renderPosition(body), { x: body.x, y: body.y });
  }
});

test('collected stars respawn outside the card even when the random sample is underneath it', () => {
  const blocked = { left: 20, top: 70, right: 370, bottom: 240 };
  const round = new StarRound(390, 300, () => .5, [{ x: 30, y: 30, r: 3, vx: 0, vy: 0 }]);
  round.setSky(new OpenSky(390, 300, blocked));
  Object.assign(round.player, { x: 30, y: 30 });
  round.resume(0);
  round.advance(17);
  const star = round.stars[0];
  assert.equal(round.score, 1);
  assert.ok(star.x < 20 || star.x > 370 || star.y < 70 || star.y > 240);
  const previousScore = round.score, previousTime = round.remaining;
  round.resize(300, 390);
  round.setSky(new OpenSky(300, 390, { left: 6, top: 6, right: 294, bottom: 350 }));
  assert.ok(star.y >= 356);
  assert.equal(round.score, previousScore);
  assert.equal(round.remaining, previousTime);
});
