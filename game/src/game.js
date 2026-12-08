// Match state for Sunset Strikers: kickoff, play, goal, full time.
// The human controls the home #9 striker. Possession, goals, the clock and
// stamina all live here; physics and AI live in their own files.
import { BALL, FORMATION, MATCH, PITCH, PLAYER, TEAMS } from './config.js';
import { makeRng } from './random.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import {
  bounceBall, clampPlayerToPitch, distance, kickBall, separatePlayers,
  slowBall, stepBody, tackle, trapBall,
} from './physics.js';
import { pickPassTarget, steerPlayer } from './ai.js';

const GOAL_TOP = PITCH.height / 2 - PITCH.goalWidth / 2;
const GOAL_BOTTOM = PITCH.height / 2 + PITCH.goalWidth / 2;

function makePlayer(teamKey, slot, x, y) {
  return {
    teamKey,
    slot,
    role: FORMATION[slot].role,
    number: FORMATION[slot].number,
    x, y,
    vx: 0, vy: 0,
    facing: teamKey === 'home' ? 0 : Math.PI,
    stamina: 100,
    isHuman: false,
    decision: 0,
    wantShoot: false,
    wantPass: false,
  };
}

export class Match {
  constructor(canvas) {
    this.canvas = canvas;
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.rng = makeRng(20261207);
    this.phase = 'title'; // title | kickoff | play | goal | fulltime
    this.elapsed = 0;
    this.score = { home: 0, away: 0 };
    this.goalText = '';
    this.resultText = '';
    this.kickoffText = '';
    this.phaseTimer = 0;
    this.ball = { x: PITCH.width / 2, y: PITCH.height / 2, vx: 0, vy: 0, lift: 0, roll: 0 };
    this.teams = { home: { key: 'home', players: [] }, away: { key: 'away', players: [] } };
    this.allPlayers = [];
    this.owner = null; // the player currently dribbling the ball
    this.kickCooldown = 0;
    this.frozen = false; // screenshots stage a scene and hold it still
    this.setupTeams();
    this.controlled = this.teams.home.players.find((p) => p.number === 9);
    this.controlled.isHuman = true;
  }

  setupTeams() {
    for (const teamKey of ['home', 'away']) {
      const players = [];
      FORMATION.forEach((slot, i) => {
        const fx = teamKey === 'home' ? slot.x : 1 - slot.x;
        const x = PITCH.margin + fx * (PITCH.width - 2 * PITCH.margin);
        const y = PITCH.margin + slot.y * (PITCH.height - 2 * PITCH.margin);
        players.push(makePlayer(teamKey, i, x, y));
      });
      this.teams[teamKey].players = players;
    }
    this.allPlayers = [...this.teams.home.players, ...this.teams.away.players];
  }

  startMatch() {
    this.score = { home: 0, away: 0 };
    this.elapsed = 0;
    this.sounds.ensure();
    this.sounds.startCrowdBed();
    this.kickoff('home');
    this.sounds.whistle(1);
  }

  kickoff(teamKey) {
    this.setupTeams();
    this.controlled = this.teams.home.players.find((p) => p.number === 9);
    this.controlled.isHuman = true;
    this.ball = { x: PITCH.width / 2, y: PITCH.height / 2, vx: 0, vy: 0, lift: 0, roll: 0 };
    this.owner = null;
    this.phase = 'kickoff';
    this.phaseTimer = MATCH.kickoffPauseSeconds;
    const taker = this.teams[teamKey].players.find((p) => p.role === 'midfielder');
    taker.x = PITCH.width / 2 - (teamKey === 'home' ? 26 : -26);
    taker.y = PITCH.height / 2;
    this.kickoffText = teamKey === 'home'
      ? 'Kickoff — Ember Foxes to start'
      : 'Kickoff — Azure Sharks to start';
  }

  // Human input: move, sprint, pass, shoot. Called every frame in play.
  updateHuman(dt) {
    const p = this.controlled;
    const mx = this.input.moveX;
    const my = this.input.moveY;
    const moving = mx !== 0 || my !== 0;
    const wantSprint = this.input.sprint && moving && p.stamina > 1;
    const speed = wantSprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
    if (moving) {
      const len = Math.hypot(mx, my);
      p.x += (mx / len) * speed * dt;
      p.y += (my / len) * speed * dt;
      p.facing = Math.atan2(my, mx);
    }
    if (wantSprint) p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
    else p.stamina = Math.min(100, p.stamina + PLAYER.staminaRegen * dt);
    clampPlayerToPitch(p, false);

    if (this.owner === p && this.kickCooldown <= 0) {
      if (this.input.consumeClick()) {
        this.shootAt(p, this.input.mouse.x, this.input.mouse.y, true);
      } else if (this.input.shootPressed) {
        const goalX = PITCH.width - PITCH.margin;
        const goalY = PITCH.height / 2 + (this.rng() - 0.5) * PITCH.goalWidth * 0.7;
        this.shootAt(p, goalX, goalY, true);
      } else if (this.input.passPressed) {
        const target = pickPassTarget(p, this.teams.home.players, this.teams.away.players);
        if (target) this.passTo(p, target);
      }
    }
  }

  shootAt(player, tx, ty, hard) {
    kickBall(this.ball, player.x, player.y, tx, ty, hard ? PLAYER.shootPower : PLAYER.kickPower);
    this.ball.lift = hard ? 0.85 : 0.3; // a hard shot rises off the grass
    this.owner = null;
    this.kickCooldown = 0.35;
    this.sounds.kick(hard);
  }

  passTo(player, target) {
    // Lead the receiver so the pass arrives where they are running.
    const leadX = target.x + (target.x - player.x) * 0.15;
    const leadY = target.y + (target.y - player.y) * 0.15;
    kickBall(this.ball, player.x, player.y, leadX, leadY, PLAYER.passPower);
    this.ball.lift = 0.15;
    this.owner = null;
    this.kickCooldown = 0.3;
    this.sounds.kick(false);
  }

  update(dt) {
    if (this.frozen) return;
    if (this.phase === 'title') {
      if (this.input.held('enter') || this.input.consumeClick()) this.startMatch();
      return;
    }
    if (this.phase === 'fulltime') {
      if (this.input.held('r')) this.startMatch();
      return;
    }
    if (this.phase === 'kickoff') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) this.phase = 'play';
      return;
    }
    if (this.phase === 'goal') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) this.kickoff(this.concededBy);
      return;
    }

    // --- play ---
    this.elapsed += dt;
    if (this.elapsed >= MATCH.lengthSeconds) {
      this.endMatch();
      return;
    }
    this.kickCooldown = Math.max(0, this.kickCooldown - dt);
    if (this.input.held('m') && !this._muteHeld) {
      this.sounds.toggleMute();
      this._muteHeld = true;
    } else if (!this.input.held('m')) {
      this._muteHeld = false;
    }

    this.updateHuman(dt);

    // AI for everyone except the human.
    for (const player of this.allPlayers) {
      const team = this.teams[player.teamKey];
      const foes = this.teams[player.teamKey === 'home' ? 'away' : 'home'].players;
      steerPlayer(player, team, foes, this.ball, this.owner, dt, this.rng);
      if (player.wantShoot && this.owner === player) {
        const goalX = player.teamKey === 'home' ? PITCH.width - PITCH.margin : PITCH.margin;
        const goalY = PITCH.height / 2 + (this.rng() - 0.5) * PITCH.goalWidth * 0.7;
        this.shootAt(player, goalX, goalY, true);
      } else if (player.wantPass && this.owner === player) {
        const mates = team.players;
        const target = pickPassTarget(player, mates, foes);
        if (target) this.passTo(player, target);
      }
      player.wantShoot = false;
      player.wantPass = false;
      clampPlayerToPitch(player, player.role === 'goalkeeper');
    }

    // The ball follows its owner; otherwise it rolls free.
    if (this.owner) {
      const o = this.owner;
      this.ball.x = o.x + Math.cos(o.facing) * (PLAYER.radius + BALL.radius - 2);
      this.ball.y = o.y + Math.sin(o.facing) * (PLAYER.radius + BALL.radius - 2);
      this.ball.vx = 0;
      this.ball.vy = 0;
    } else {
      stepBody(this.ball, dt);
      slowBall(this.ball, dt);
      this.ball.lift = Math.max(0, this.ball.lift - dt * 1.4);
      this.ball.roll += Math.hypot(this.ball.vx, this.ball.vy) * dt * 0.02;
    }

    // Goal?
    const scorer = bounceBall(this.ball);
    if (scorer) {
      this.onGoal(scorer);
      return;
    }

    // Trap a loose ball.
    if (!this.owner) {
      let best = null;
      let bestD = Infinity;
      for (const player of this.allPlayers) {
        const d = distance(this.ball.x, this.ball.y, player.x, player.y);
        if (d < bestD && trapBall(this.ball, player)) {
          bestD = d;
          best = player;
        }
      }
      if (best) {
        this.owner = best;
        this.ball.vx = 0;
        this.ball.vy = 0;
      }
    }

    // Tackles: a defender close to the ball carrier can win it loose.
    if (this.owner) {
      const carrier = this.owner;
      const foes = this.teams[carrier.teamKey === 'home' ? 'away' : 'home'].players;
      for (const foe of foes) {
        if (tackle(this.rng, this.ball, foe, carrier)) {
          this.owner = null;
          break;
        }
      }
    }

    // Keep players out of each other.
    for (let i = 0; i < this.allPlayers.length; i++) {
      for (let j = i + 1; j < this.allPlayers.length; j++) {
        separatePlayers(this.allPlayers[i], this.allPlayers[j]);
      }
    }
  }

  onGoal(scorer) {
    this.score[scorer] += 1;
    this.concededBy = scorer === 'home' ? 'away' : 'home';
    const team = TEAMS[scorer];
    this.goalText = `${team.name} score! ${TEAMS.home.short} ${this.score.home} — ${this.score.away} ${TEAMS.away.short}`;
    this.phase = 'goal';
    this.phaseTimer = MATCH.goalPauseSeconds;
    this.owner = null;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.sounds.cheer();
    this.sounds.whistle(1);
  }

  endMatch() {
    this.phase = 'fulltime';
    this.owner = null;
    const { home, away } = this.score;
    this.resultText = home > away
      ? 'Ember Foxes take the sunset derby!'
      : away > home
        ? 'Azure Sharks steal it at the death!'
        : 'Honours even under the sunset lights.';
    this.sounds.whistle(2);
  }
}
