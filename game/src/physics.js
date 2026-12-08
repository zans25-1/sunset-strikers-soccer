// Ball and player physics for Sunset Strikers: plain 2D motion, friction,
// pitch bounds, goal mouths and tackles. No randomness here — the only
// seeded choice is which way a loose ball deflects after a tackle.
import { BALL, PITCH, PLAYER } from './config.js';

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

// A body with a position and a velocity, stepped with a fixed dt.
export function stepBody(body, dt) {
  body.x += body.vx * dt;
  body.y += body.vy * dt;
}

export function slowBall(ball, dt) {
  const keep = Math.pow(BALL.friction, dt);
  ball.vx *= keep;
  ball.vy *= keep;
  if (Math.hypot(ball.vx, ball.vy) < BALL.stopSpeed) {
    ball.vx = 0;
    ball.vy = 0;
  }
}

// Keep a player inside the pitch (goalkeepers may step into their goal).
export function clampPlayerToPitch(player, isGoalkeeper) {
  const left = PITCH.margin + PLAYER.radius;
  const right = PITCH.width - PITCH.margin - PLAYER.radius;
  const top = PITCH.margin + PLAYER.radius;
  const bottom = PITCH.height - PITCH.margin - PLAYER.radius;
  const goalTop = PITCH.height / 2 - PITCH.goalWidth / 2;
  const goalBottom = PITCH.height / 2 + PITCH.goalWidth / 2;
  player.x = clamp(player.x, left, right);
  player.y = clamp(player.y, top, bottom);
  // Outfield players may not run through a goal mouth from the side.
  if (!isGoalkeeper && player.y > goalTop && player.y < goalBottom) {
    if (player.x < left + PITCH.goalDepth) player.x = left;
    if (player.x > right - PITCH.goalDepth) player.x = right;
  }
}

// Bounce the ball off the touchlines and goal lines, except through a goal
// mouth, where it crosses the line and scores. Returns 'home' | 'away' |
// null when the ball has crossed a goal line inside the mouth.
export function bounceBall(ball) {
  const left = PITCH.margin;
  const right = PITCH.width - PITCH.margin;
  const top = PITCH.margin;
  const bottom = PITCH.height - PITCH.margin;
  const goalTop = PITCH.height / 2 - PITCH.goalWidth / 2;
  const goalBottom = PITCH.height / 2 + PITCH.goalWidth / 2;
  const inMouth = ball.y > goalTop && ball.y < goalBottom;

  if (ball.x - BALL.radius < left) {
    if (inMouth) return 'away'; // ball crossed the home goal line
    ball.x = left + BALL.radius;
    ball.vx = Math.abs(ball.vx) * 0.72;
  }
  if (ball.x + BALL.radius > right) {
    if (inMouth) return 'home'; // ball crossed the away goal line
    ball.x = right - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * 0.72;
  }
  if (ball.y - BALL.radius < top) {
    ball.y = top + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.72;
  }
  if (ball.y + BALL.radius > bottom) {
    ball.y = bottom - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.72;
  }
  return null;
}

// Push two overlapping players apart so they cannot stand inside each other.
export function separatePlayers(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = PLAYER.radius * 2 - 2;
  if (d === 0 || d >= min) return;
  const push = (min - d) / 2;
  const nx = dx / d;
  const ny = dy / d;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
}

// The ball rolls with the player who owns it; a loose ball can be trapped
// by the nearest player inside the control radius.
export function trapBall(ball, player) {
  const d = distance(ball.x, ball.y, player.x, player.y);
  return d < PLAYER.controlRadius && Math.hypot(ball.vx, ball.vy) < 420;
}

// Kick the ball from a player toward a point with a given power.
export function kickBall(ball, fromX, fromY, toX, toY, power) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const d = Math.hypot(dx, dy) || 1;
  const speed = Math.min(power, BALL.maxSpeed);
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  // The ball leaves the kicker's feet so it is not trapped again at once.
  ball.x = fromX + (dx / d) * (PLAYER.radius + BALL.radius + 2);
  ball.y = fromY + (dy / d) * (PLAYER.radius + BALL.radius + 2);
}

// A tackle: the defender wins a loose ball and knocks it sideways.
export function tackle(rng, ball, defender, attacker) {
  const d = distance(defender.x, defender.y, attacker.x, attacker.y);
  if (d > PLAYER.tackleRange) return false;
  const angle = Math.atan2(ball.y - defender.y, ball.x - defender.x) + (rng() - 0.5) * 1.4;
  ball.vx = Math.cos(angle) * 340;
  ball.vy = Math.sin(angle) * 340;
  return true;
}
