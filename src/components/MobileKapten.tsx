import { useState } from 'react';
import BoardGrid from './BoardGrid';
import { BOARD, CURRENT_TEAM, TEAMS, canPick, teamVar } from './sawahData';
import './RebutSawahMobile.css';

interface Props {
  onOpenQuestion?: (points: number) => void;
}

/* Layar 2: HP kapten, memilih petak */
export default function MobileKapten({ onOpenQuestion }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const cell = selected !== null ? BOARD[selected] : null;
  const ready = canPick(cell);

  return (
    <div className="rsm">
      <div className="rsm__turn" style={teamVar(CURRENT_TEAM)}>
        <div>
          <small>Giliran menanam</small>
          <h2>{TEAMS[CURRENT_TEAM].name}</h2>
        </div>
        <span className="rsm__role">Kapten</span>
      </div>

      <p className="rsm__hint">Pilih satu petak yang bersebelahan dengan sawah timmu.</p>

      <BoardGrid compact selected={selected} onSelect={setSelected} />

      <div className="rsm__spacer" />

      {cell && (
        <p className="rsm__picked">
          Petak terpilih: <b>{cell.kind === 'barn' ? 'Lumbung' : `${cell.points} poin`}</b>
        </p>
      )}

      <button
        type="button"
        className="rsm__cta"
        disabled={!ready}
        onClick={() => cell && onOpenQuestion?.(cell.points)}
      >
        {ready ? `Buka soal · ${cell!.points} poin` : 'Pilih petak dulu'}
      </button>
    </div>
  );
}