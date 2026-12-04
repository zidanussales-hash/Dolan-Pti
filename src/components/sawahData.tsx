import type { CSSProperties } from 'react';

/* ---------- Tipe ---------- */
export type TeamId = 'A' | 'B' | 'C' | 'D';

export type Cell =
  | { kind: 'owned'; team: TeamId; points: number }
  | { kind: 'empty'; points: number }
  | { kind: 'sprout'; points: number }
  | { kind: 'barn'; points: number };

export interface Team {
  name: string;
  color: string;
}

/* ---------- Data tim ---------- */
export const TEAMS: Record<TeamId, Team> = {
  A: { name: 'Tim Komering', color: '#9db4ff' },
  B: { name: 'Tim Ogan', color: '#ffb27a' },
  C: { name: 'Tim Lematang', color: '#5eead4' },
  D: { name: 'Tim Musi', color: '#ff9ecb' },
};

export const teamVar = (team: TeamId): CSSProperties => ({
  ['--team' as string]: TEAMS[team].color,
});

/* ---------- Papan 5 x 5 ---------- */
const o = (team: TeamId, points: number): Cell => ({ kind: 'owned', team, points });
const e = (points: number): Cell => ({ kind: 'empty', points });
const s = (points: number): Cell => ({ kind: 'sprout', points });
const barn: Cell = { kind: 'barn', points: 500 };

export const BOARD: Cell[] = [
  o('A', 100), o('A', 100), s(200), o('B', 100), o('B', 100),
  o('A', 100), s(300),      e(300), e(300),      o('B', 100),
  s(200),      e(300),      barn,   e(300),      e(200),
  o('C', 100), e(300),      e(300), e(300),      o('D', 100),
  o('C', 100), e(100),      e(200), o('D', 100), o('D', 100),
];

export const canPick = (cell: Cell | null | undefined) =>
  !!cell && (cell.kind === 'sprout' || cell.kind === 'barn');

/* ---------- Info permainan ---------- */
export const ROOM_CODE = '615 207';
export const CURRENT_TEAM: TeamId = 'A';
export const SEASON = { now: 4, total: 12 };

/* ---------- Soal ---------- */
export interface Question {
  text: string;
  options: { id: TeamId; label: string }[]; // id dipakai juga sebagai huruf pilihan A-D
  answer: TeamId;
}

export const QUESTION: Question = {
  text: 'Jika f(x) = x² dan g(x) = x + 1, berapakah (f∘g)(2)?',
  options: [
    { id: 'A', label: '5' },
    { id: 'B', label: '6' },
    { id: 'C', label: '9' },
    { id: 'D', label: '4' },
  ],
  answer: 'C',
};

/* ---------- Papan skor ---------- */
export function getRanking() {
  const totals: Record<TeamId, { count: number; total: number }> = {
    A: { count: 0, total: 0 },
    B: { count: 0, total: 0 },
    C: { count: 0, total: 0 },
    D: { count: 0, total: 0 },
  };
  BOARD.forEach((cell) => {
    if (cell.kind === 'owned') {
      totals[cell.team].count += 1;
      totals[cell.team].total += cell.points;
    }
  });
  return (Object.keys(totals) as TeamId[])
    .map((id) => ({ id, ...totals[id] }))
    .sort((a, b) => b.total - a.total);
}