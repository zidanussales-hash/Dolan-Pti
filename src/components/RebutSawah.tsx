import { useMemo, useState } from 'react';
import BoardGrid from './BoardGrid';
import {
  BOARD,
  CURRENT_TEAM,
  ROOM_CODE,
  SEASON,
  TEAMS,
  canPick,
  getRanking,
  teamVar,
} from './sawahData';
import './RebutSawah.css';

/* Layar 1: tampilan smartboard (web) */
export default function RebutSawah() {
  const [selected, setSelected] = useState<number | null>(null);

  const ranking = useMemo(() => getRanking(), []);
  const maxTotal = Math.max(...ranking.map((r) => r.total), 1);
  const selectedCell = selected !== null ? BOARD[selected] : null;

  return (
    <div className="rs">
      <header className="rs__header">
        <div className="rs__brand">
          <h1 className="rs__title">
            Rebut <span>Sawah</span>
          </h1>
          <div className="rs__chips">
            <span className="rs__chip rs__chip--accent">Territory Grid</span>
            <span className="rs__chip">Matematika</span>
            <span className="rs__chip">Bab 2 Fungsi</span>
            <span className="rs__chip">Mode Arena</span>
          </div>
        </div>

        <div className="rs__status">
          <div className="rs__season">
            Musim tanam
            <b>
              {SEASON.now} / {SEASON.total}
            </b>
          </div>
          <div className="rs__room">
            <small>Kode room</small>
            <b>{ROOM_CODE}</b>
          </div>
        </div>
      </header>

      <main className="rs__layout">
        <BoardGrid selected={selected} onSelect={setSelected} />

        <aside className="rs__side">
          <div className="rs__turn" style={teamVar(CURRENT_TEAM)}>
            <small>Giliran menanam</small>
            <h2>{TEAMS[CURRENT_TEAM].name}</h2>
            <p>Kapten memilih petak bertunas yang bersebelahan dengan sawah tim.</p>
          </div>

          <p className="rs__hint">
            Ketuk petak bertunas untuk membuka soal. Petak tengah adalah <b>lumbung padi (500)</b>:
            soal tersulit, panen terbesar.
          </p>

          <button
            type="button"
            className="rs__action"
            disabled={!canPick(selectedCell)}
            onClick={() => alert(`Buka soal untuk petak ${selectedCell?.points} poin`)}
          >
            {selectedCell ? `Buka soal (${selectedCell.points} poin)` : 'Pilih petak dulu'}
          </button>

          <div className="rs__score">
            <h3>Hasil panen sementara</h3>
            {ranking.map((r, idx) => (
              <div className="rs__row" key={r.id} style={teamVar(r.id)}>
                <span className="rs__rank">{idx + 1}</span>
                <span className="rs__badge">{r.id}</span>
                <div className="rs__who">
                  <span>
                    {TEAMS[r.id].name}
                    <small>{r.count} petak</small>
                  </span>
                  <div className="rs__bar">
                    <i style={{ width: `${(r.total / maxTotal) * 100}%` }} />
                  </div>
                </div>
                <span className="rs__total">{r.total}</span>
              </div>
            ))}
          </div>
        </aside>
      </main>
    </div>
  );
}