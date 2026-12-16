import type { Difficulty } from './types';

export const colors = {
  primary: '#1f6f4a',
  primaryDark: '#14513a',
  background: '#f5f7f4',
  card: '#ffffff',
  text: '#16231c',
  muted: '#5f6f66',
  border: '#dde4de',
  danger: '#b3261e',
};

export const difficultyColor: Record<Difficulty, string> = {
  EASY: '#2e9e5b',
  MODERATE: '#d9a000',
  HARD: '#e5622d',
  EXTREME: '#b3261e',
};
