// Staged scenes for screenshots: each one sets the match to a real,
// playable state (kickoff, a shot on goal, a goal celebration, full time)
// so a screenshot shows the game itself at its best. The scenes only move
// the players and the ball; the game then runs on from there.
import { PITCH } from './config.js';

function place(match, positions) {
  for (const [teamKey, slot, x, y] of positions) {
    const player = match.teams[teamKey].players[slot];
    player.x = x;
    player.y = y;
  }
}

export function stageShot(match, shot) {
  match.sounds.ensure();
  if (shot === 'cover') {
    // Kickoff shape: both teams in formation, ball on the centre spot.
    match.startMatch();
    match.phase = 'play';
    match.elapsed = 8;
    match.ball.x = PITCH.width / 2 + 60;
    match.ball.y = PITCH.height / 2 - 40;
    match.owner = match.teams.home.players[3];
    match.controlled.facing = 0.4;
  } else if (shot === 'action') {
    // The Ember striker bears down on goal with the keeper set.
    match.startMatch();
    match.phase = 'play';
    match.elapsed = 47;
    match.score = { home: 1, away: 0 };
    const striker = match.teams.home.players[4];
    striker.x = PITCH.width - 330;
    striker.y = PITCH.height / 2 + 30;
    striker.facing = -0.15;
    match.ball.x = striker.x + 22;
    match.ball.y = striker.y - 6;
    match.owner = striker;
    place(match, [
      ['home', 3, PITCH.width - 520, PITCH.height / 2 - 110],
      ['home', 1, PITCH.width - 560, PITCH.height / 2 + 130],
      ['away', 0, PITCH.width - PITCH.margin - 16, PITCH.height / 2 + 20],
      ['away', 1, PITCH.width - 260, PITCH.height / 2 - 90],
      ['away', 2, PITCH.width - 300, PITCH.height / 2 + 120],
      ['away', 4, PITCH.width - 420, PITCH.height / 2 - 40],
    ]);
  } else if (shot === 'goal') {
    // The ball has just crossed the line: celebration and the crowd up.
    match.startMatch();
    match.phase = 'goal';
    match.phaseTimer = 2.4;
    match.elapsed = 63;
    match.score = { home: 2, away: 1 };
    match.goalText = 'Ember Foxes score! EMB 2 — 1 AZU';
    match.ball.x = PITCH.width - PITCH.margin - 8;
    match.ball.y = PITCH.height / 2 - 12;
    match.ball.vx = 0;
    match.ball.vy = 0;
    const striker = match.teams.home.players[4];
    striker.x = PITCH.width - 300;
    striker.y = PITCH.height / 2 - 60;
    striker.facing = Math.PI;
    match.teams.away.players[0].x = PITCH.width - PITCH.margin - 30;
    match.teams.away.players[0].y = PITCH.height / 2 + 40;
  } else if (shot === 'end') {
    // Full time: the final score on the board, restart offered.
    match.startMatch();
    match.elapsed = 120;
    match.score = { home: 3, away: 2 };
    match.resultText = 'Ember Foxes take the sunset derby!';
    match.phase = 'fulltime';
    match.ball.x = PITCH.width / 2 + 120;
    match.ball.y = PITCH.height / 2 + 60;
  }
}
