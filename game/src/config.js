// Tidebound tuning: stage size, palette, and the numbers every other module reads.
export const STAGE_W = 1280;
export const STAGE_H = 720;

export const PALETTE = {
  deep: '#07182b',
  abyss: '#0b2440',
  sea: '#11486e',
  foam: '#cfeef5',
  sand: '#f2d492',
  coral: '#ff6b5e',
  coralDark: '#c9402f',
  teal: '#2ec4b6',
  tealDark: '#12836f',
  violet: '#9b7ede',
  violetDark: '#6a4fb5',
  gold: '#ffc53d',
  ink: '#0a1626',
  paper: '#fdf6e3',
  danger: '#ff4757',
  ok: '#3ddc84',
};

export const TUNING = {
  playerMaxHp: 84,
  baseEnergy: 3,
  handSize: 5,
  startGold: 40,
  mapRows: 12, // rows 0..11, boss sits above row 11
  mapCols: 5,
  rewardGoldMin: 14,
  rewardGoldMax: 30,
  eliteGoldMin: 28,
  eliteGoldMax: 44,
  cardRemovePrice: 75,
  restHealFraction: 0.35,
};
