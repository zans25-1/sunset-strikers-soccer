// Sunset Strikers — match configuration.
// One place for every number that shapes the game: pitch size, teams,
// match length, speeds and stamina. Nothing here is read from the network.
export const PITCH = {
  width: 960,
  height: 600,
  margin: 46, // grass border around the touchlines
  goalWidth: 170,
  goalDepth: 26,
  centerRadius: 70,
  boxWidth: 120,
  boxHeight: 250,
  spotDistance: 84,
};

export const MATCH = {
  // A full match lasts 120 real seconds; the clock counts down from 02:00.
  lengthSeconds: 120,
  // After a goal the match pauses this long for the celebration.
  goalPauseSeconds: 3.2,
  kickoffPauseSeconds: 1.2,
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Ember Foxes',
    short: 'EMB',
    kit: '#e8491d', // ember orange shirts
    trim: '#ffd166',
    shorts: '#2b2d42',
  },
  away: {
    key: 'away',
    name: 'Azure Sharks',
    short: 'AZU',
    kit: '#1d6fe8', // azure blue shirts
    trim: '#8ecae6',
    shorts: '#14213d',
  },
};

// Five-a-side: one goalkeeper and four outfield players per team.
// homeX/homeY are fractions of the pitch (0..1) from the home goal.
export const FORMATION = [
  { role: 'goalkeeper', x: 0.06, y: 0.5, number: 1 },
  { role: 'defender', x: 0.24, y: 0.22, number: 4 },
  { role: 'defender', x: 0.24, y: 0.78, number: 2 },
  { role: 'midfielder', x: 0.48, y: 0.5, number: 8 },
  { role: 'striker', x: 0.68, y: 0.5, number: 9 },
];

export const PLAYER = {
  radius: 13,
  walkSpeed: 205, // pixels per second
  sprintSpeed: 295,
  sprintDrain: 34, // stamina per second while sprinting
  staminaRegen: 22, // stamina per second while not sprinting
  accel: 1500,
  kickPower: 620, // ball speed given by a firm kick
  shootPower: 880,
  passPower: 520,
  tackleRange: 30,
  controlRadius: 26, // how close the ball must be to trap it
};

export const BALL = {
  radius: 9,
  friction: 0.92, // velocity kept per second (exponential decay)
  stopSpeed: 6,
  maxSpeed: 950,
};

// Crowd: rows of spectators drawn around the pitch, purely decorative.
export const CROWD = {
  rows: 3,
  seatGap: 15,
  colors: ['#ffd166', '#ef476f', '#06d6a0', '#f8f9fa', '#118ab2', '#ff9f1c'],
};
