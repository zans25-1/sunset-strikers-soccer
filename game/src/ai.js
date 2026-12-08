// Team AI for Sunset Strikers: simple, readable roles.
// - The outfield player nearest the ball chases it; the rest hold their
//   formation spot, shifted toward the ball so the team stays compact.
// - The player with the ball dribbles toward the opponent goal and shoots
//   when close, or passes when a marker closes in.
// - Goalkeepers track the ball along their line and rush out on slow balls.
// - The human player is never moved by the AI.
import { FORMATION, PITCH, PLAYER } from './config.js';
import { clamp, distance } from './physics.js';

function formationSpot(player, ball, attackingLeft) {
  const slot = FORMATION[player.slot];
  const baseX = attackingLeft
    ? PITCH.margin + slot.x * (PITCH.width - 2 * PITCH.margin)
    : PITCH.width - PITCH.margin - slot.x * (PITCH.width - 2 * PITCH.margin);
  const baseY = PITCH.margin + slot.y * (PITCH.height - 2 * PITCH.margin);
  // Shift the whole shape a little toward the ball so the team stays compact.
  const pull = 0.22;
  const x = baseX + (ball.x - baseX) * pull * (slot.role === 'goalkeeper' ? 0 : 1);
  const y = slot.role === 'goalkeeper' ? baseY : baseY + (ball.y - baseY) * pull * 0.5;
  return { x, y };
}

function moveToward(player, tx, ty, dt, speed) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return;
  const step = Math.min(d, speed * dt);
  player.x += (dx / d) * step;
  player.y += (dy / d) * step;
  player.facing = Math.atan2(dy, dx);
}

// Steer one AI player for a frame. `owner` is the player holding the ball
// (or null), `isHuman` marks the player the human controls.
export function steerPlayer(player, team, opponents, ball, owner, dt, rng) {
  if (player.isHuman) return;
  const attackingLeft = team.key === 'away'; // away attacks the left goal
  const goalX = attackingLeft ? PITCH.margin : PITCH.width - PITCH.margin;
  const goalY = PITCH.height / 2;

  if (player.role === 'goalkeeper') {
    // A goalkeeper who has caught the ball distributes it upfield at once:
    // standing on the line holding it would stall the match.
    if (owner === player) {
      player.decision = (player.decision ?? 0) + dt;
      if (player.decision > 0.5) {
        player.wantPass = true;
        player.decision = 0;
      }
      return;
    }
    const lineX = attackingLeft
      ? PITCH.margin + 14
      : PITCH.width - PITCH.margin - 14;
    // Track the ball's height along the goal line, but stay near the posts.
    const targetY = clamp(
      PITCH.height / 2 + (ball.y - PITCH.height / 2) * 0.55,
      PITCH.height / 2 - PITCH.goalWidth / 2 + 12,
      PITCH.height / 2 + PITCH.goalWidth / 2 - 12,
    );
    const ballNear = distance(ball.x, ball.y, lineX, targetY) < 130;
    if (ballNear && Math.hypot(ball.vx, ball.vy) < 260) {
      moveToward(player, ball.x, ball.y, dt, PLAYER.walkSpeed * 1.05);
    } else {
      moveToward(player, lineX, targetY, dt, PLAYER.walkSpeed * 0.9);
    }
    player.facing = attackingLeft ? 0 : Math.PI;
    return;
  }

  // Nearest outfield teammate to the ball presses it.
  const mates = team.players.filter((p) => p.role !== 'goalkeeper' && !p.isHuman);
  const nearest = mates.reduce((best, p) =>
    distance(p.x, p.y, ball.x, ball.y) < distance(best.x, best.y, ball.x, ball.y) ? p : best, mates[0]);
  const ballLoose = owner === null;
  const pressing = ballLoose && nearest === player;

  if (owner === player) {
    // With the ball: dribble at goal, shoot in range, pass when pressed.
    const distToGoal = distance(player.x, player.y, goalX, goalY);
    const marker = opponents.reduce((best, p) =>
      distance(p.x, p.y, player.x, player.y) < distance(best.x, best.y, player.x, player.y) ? p : best, opponents[0]);
    const pressed = distance(marker.x, marker.y, player.x, player.y) < 46;
    player.decision = (player.decision ?? 0) + dt;
    if (distToGoal < 210 && player.decision > 0.4) {
      player.wantShoot = true;
      player.decision = 0;
    } else if (pressed && player.decision > 0.6) {
      player.wantPass = true;
      player.decision = 0;
    }
    const dribbleTarget = { x: goalX, y: goalY + (rng() - 0.5) * 60 };
    moveToward(player, dribbleTarget.x, dribbleTarget.y, dt, PLAYER.walkSpeed * 0.95);
    return;
  }

  if (pressing) {
    moveToward(player, ball.x, ball.y, dt, PLAYER.sprintSpeed * 0.94);
    return;
  }

  // Everyone else: hold the shape, drifting toward the ball.
  const spot = formationSpot(player, ball, attackingLeft);
  moveToward(player, spot.x, spot.y, dt, PLAYER.walkSpeed * 0.8);
}

// Pick the best pass target: the teammate furthest upfield who is not
// tightly marked, preferring one in front of the passer.
export function pickPassTarget(passer, mates, opponents) {
  const forward = passer.teamKey === 'home' ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    if (mate === passer || mate.role === 'goalkeeper') continue;
    const progress = (mate.x - passer.x) * forward;
    const marker = opponents.reduce((min, p) => Math.min(min, distance(p.x, p.y, mate.x, mate.y)), Infinity);
    const score = progress * 1.4 + Math.min(marker, 120) - distance(passer.x, passer.y, mate.x, mate.y) * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}
