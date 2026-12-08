// Canvas rendering for Sunset Strikers: the pitch, the crowd, the players,
// the ball and the scoreboard. Everything is drawn with canvas paths — no
// image files — so the game has nothing to fetch.
import { BALL, CROWD, MATCH, PITCH, PLAYER, TEAMS } from './config.js';

const STRIPES = ['#3da35d', '#359453'];

function drawPitch(ctx, time) {
  const { margin, width, height } = PITCH;
  // Grass only inside the touchlines; the stands fill the rest.
  ctx.fillStyle = '#359453';
  ctx.fillRect(margin, margin, width - 2 * margin, height - 2 * margin);
  // Mowing stripes across the grass.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = STRIPES[i % 2];
    ctx.fillRect(margin + (i * (width - 2 * margin)) / 10, margin, (width - 2 * margin) / 10, height - 2 * margin);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  // Touchlines and halfway line.
  ctx.strokeRect(margin, margin, width - 2 * margin, height - 2 * margin);
  ctx.beginPath();
  ctx.moveTo(width / 2, margin);
  ctx.lineTo(width / 2, height - margin);
  ctx.stroke();
  // Centre circle and spot.
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, PITCH.centerRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? margin : width - margin;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(
      Math.min(x0, x0 + dir * PITCH.boxWidth), height / 2 - PITCH.boxHeight / 2,
      PITCH.boxWidth, PITCH.boxHeight,
    );
    ctx.strokeRect(
      Math.min(x0, x0 + dir * 52), height / 2 - 84,
      52, 168,
    );
    ctx.beginPath();
    ctx.arc(x0 + dir * PITCH.spotDistance, height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [margin, margin, 0], [width - margin, margin, Math.PI / 2],
    [width - margin, height - margin, Math.PI], [margin, height - margin, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
  void time;
}

function drawGoals(ctx) {
  const goalTop = PITCH.height / 2 - PITCH.goalWidth / 2;
  const goalBottom = PITCH.height / 2 + PITCH.goalWidth / 2;
  for (const side of [0, 1]) {
    const x = side === 0 ? PITCH.margin : PITCH.width - PITCH.margin;
    const outer = side === 0 ? x - PITCH.goalDepth : x;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(outer, goalTop, PITCH.goalDepth, PITCH.goalWidth);
    ctx.strokeStyle = '#f8f9fa';
    ctx.lineWidth = 4;
    ctx.strokeRect(outer, goalTop, PITCH.goalDepth, PITCH.goalWidth);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(outer + (i * PITCH.goalDepth) / 5, goalTop);
      ctx.lineTo(outer + (i * PITCH.goalDepth) / 5, goalBottom);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(outer, goalTop + (i * PITCH.goalWidth) / 6);
      ctx.lineTo(outer + PITCH.goalDepth, goalTop + (i * PITCH.goalWidth) / 6);
      ctx.stroke();
    }
  }
}

// The stands: rows of coloured spectator dots that bounce when excited.
function drawCrowd(ctx, excitement, time) {
  const { margin, width, height } = PITCH;
  const colors = CROWD.colors;
  let seat = 0;
  const bounce = (x, y) => {
    const wave = Math.sin(time * 2 + x * 0.05 + y * 0.03) * excitement * 6;
    return y - Math.abs(wave);
  };
  // The stands behind everything: dark surround, then the seat rows.
  ctx.fillStyle = '#20304a';
  ctx.fillRect(0, 0, width, height);
  for (let row = 0; row < CROWD.rows; row++) {
    const yTop = 8 + row * 12;
    const yBottom = height - 10 - row * 12;
    for (let x = 10; x < width - 10; x += CROWD.seatGap) {
      ctx.fillStyle = colors[seat++ % colors.length];
      ctx.beginPath();
      ctx.arc(x, bounce(x, yTop), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colors[seat++ % colors.length];
      ctx.beginPath();
      ctx.arc(x, bounce(x, yBottom), 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let row = 0; row < CROWD.rows; row++) {
    const xLeft = 8 + row * 12;
    const xRight = width - 10 - row * 12;
    for (let y = 60; y < height - 60; y += CROWD.seatGap) {
      ctx.fillStyle = colors[seat++ % colors.length];
      ctx.beginPath();
      ctx.arc(bounce(y, xLeft), y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colors[seat++ % colors.length];
      ctx.beginPath();
      ctx.arc(bounce(y, xRight), y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlayer(ctx, player, team, isControlled) {
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + PLAYER.radius * 0.8, PLAYER.radius * 0.9, PLAYER.radius * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: shirt circle with trim ring, shorts arc below.
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fillStyle = team.kit;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = team.trim;
  ctx.stroke();
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.arc(player.x, player.y + PLAYER.radius * 0.55, PLAYER.radius * 0.62, 0, Math.PI);
  ctx.fill();
  // Facing tick so the direction of play reads at a glance.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(player.x + Math.cos(player.facing) * (PLAYER.radius + 5), player.y + Math.sin(player.facing) * (PLAYER.radius + 5));
  ctx.stroke();
  // Shirt number.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y - 1);
  // Ring and stamina bar for the player you control.
  if (isControlled) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    const barW = 34;
    const barX = player.x - barW / 2;
    const barY = player.y - PLAYER.radius - 14;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, 7);
    ctx.fillStyle = player.stamina > 30 ? '#06d6a0' : '#ef476f';
    ctx.fillRect(barX, barY, barW * (player.stamina / 100), 5);
  }
}

function drawBall(ctx, ball) {
  // A rising shot casts a smaller, fainter shadow: the ball reads at speed.
  const lift = ball.lift ?? 0;
  ctx.fillStyle = `rgba(0,0,0,${0.3 - lift * 0.15})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL.radius * 0.9, BALL.radius * (1 - lift * 0.3), BALL.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  const y = ball.y - lift * 26;
  ctx.beginPath();
  ctx.arc(ball.x, y, BALL.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#f8f9fa';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#212529';
  ctx.stroke();
  // Classic pentagon patches, rotated by the ball's roll.
  ctx.fillStyle = '#212529';
  const rot = ball.roll ?? 0;
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 5, y + Math.sin(a) * 5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, state) {
  const { width } = PITCH;
  const remaining = Math.max(0, MATCH.lengthSeconds - state.elapsed);
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(Math.floor(remaining % 60)).padStart(2, '0');
  const boxW = 340;
  const boxH = 44;
  const x = (width - boxW) / 2;
  const y = 6;
  ctx.fillStyle = 'rgba(10,16,28,0.88)';
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.home.kit;
  ctx.fillText(TEAMS.home.short, x + 52, y + boxH / 2 + 1);
  ctx.fillStyle = '#fff';
  ctx.fillText(`${state.score.home}  -  ${state.score.away}`, x + boxW / 2, y + boxH / 2 + 1);
  ctx.fillStyle = TEAMS.away.kit;
  ctx.fillText(TEAMS.away.short, x + boxW - 52, y + boxH / 2 + 1);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`${mm}:${ss}`, x + boxW / 2, y + boxH + 16);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const phaseLabels = { play: 'MATCH', kickoff: 'KICK OFF', goal: 'GOAL', fulltime: 'FULL TIME', title: 'SUNSET DERBY' };
  const phase = phaseLabels[state.phase] ?? state.phase;
  ctx.fillText(phase, x + boxW / 2, y - 2 + boxH + 32);
}

// Big centre-screen messages: goal, full time, and the title screen.
function drawBanner(ctx, state) {
  const { width, height } = PITCH;
  ctx.textAlign = 'center';
  if (state.phase === 'title') {
    ctx.fillStyle = 'rgba(8,12,24,0.72)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText('SUNSET STRIKERS', width / 2, height / 2 - 96);
    ctx.fillStyle = '#fff';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Ember Foxes vs Azure Sharks — a five-a-side sunset derby', width / 2, height / 2 - 52);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = '#8ecae6';
    ctx.fillText('Move: WASD / arrows    Sprint: Shift (watch stamina)', width / 2, height / 2 + 2);
    ctx.fillText('Shoot: Space or click toward the goal    Pass: K', width / 2, height / 2 + 30);
    ctx.fillText('First to the most goals in 2:00 wins. You are #9, the Ember striker.', width / 2, height / 2 + 58);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('Press ENTER or click to kick off', width / 2, height / 2 + 108);
    return;
  }
  if (state.phase === 'goal') {
    ctx.fillStyle = 'rgba(8,12,24,0.45)';
    ctx.fillRect(0, height / 2 - 64, width, 128);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('GOAL!', width / 2, height / 2 - 2);
    ctx.fillStyle = '#fff';
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText(state.goalText, width / 2, height / 2 + 42);
    return;
  }
  if (state.phase === 'fulltime') {
    ctx.fillStyle = 'rgba(8,12,24,0.78)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText('FULL TIME', width / 2, height / 2 - 70);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`${TEAMS.home.name} ${state.score.home} — ${state.score.away} ${TEAMS.away.name}`, width / 2, height / 2 - 8);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillStyle = '#8ecae6';
    ctx.fillText(state.resultText, width / 2, height / 2 + 34);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Press R to play again', width / 2, height / 2 + 84);
  }
}

export function render(ctx, state, time) {
  const excitement = state.phase === 'goal' ? 1 : state.phase === 'fulltime' ? 0.6 : 0.12;
  drawCrowd(ctx, excitement, time);
  drawPitch(ctx, time);
  drawGoals(ctx);
  for (const player of state.allPlayers) {
    const team = player.teamKey === 'home' ? TEAMS.home : TEAMS.away;
    drawPlayer(ctx, player, team, player === state.controlled);
  }
  drawBall(ctx, state.ball);
  drawScoreboard(ctx, state);
  if (state.phase === 'kickoff') {
    ctx.fillStyle = 'rgba(8,12,24,0.4)';
    ctx.fillRect(0, PITCH.height / 2 - 30, PITCH.width, 60);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.kickoffText, PITCH.width / 2, PITCH.height / 2);
  }
  drawBanner(ctx, state);
}
