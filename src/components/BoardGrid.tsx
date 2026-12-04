import { BOARD, teamVar } from './sawahData';
import './RebutSawah.css';
import './RebutSawahMobile.css';

export const SproutIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#eafffa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 22v-9" />
    <path d="M12 13c0-4 3-6 7-6 0 4-3 6-7 6z" />
    <path d="M12 15c0-3-2-5-6-5 0 3 2 5 6 5z" />
  </svg>
);

export const BarnIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#3a2504" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 11l9-7 9 7" />
    <path d="M5 10v10h14V10" />
    <path d="M10 20v-6h4v6" />
  </svg>
);

interface Props {
  selected: number | null;
  onSelect: (index: number | null) => void;
  compact?: boolean; // versi kecil untuk layar HP
  readOnly?: boolean; // anggota tim hanya melihat
}

export default function BoardGrid({ selected, onSelect, compact = false, readOnly = false }: Props) {
  return (
    <section
      className={`rs__field ${compact ? 'rs__field--compact' : ''}`}
      aria-label="Papan sawah 5 kali 5"
    >
      {BOARD.map((cell, i) => {
        const isSelected = selected === i;

        if (cell.kind === 'owned') {
          return (
            <div key={i} className="rs__cell rs__cell--owned" style={teamVar(cell.team)}>
              <span className="rs__badge">{cell.team}</span>
              <span className="rs__pts">{cell.points}</span>
            </div>
          );
        }

        if (cell.kind === 'empty') {
          return (
            <div key={i} className="rs__cell rs__cell--empty">
              <span className="rs__pts">{cell.points}</span>
            </div>
          );
        }

        const isBarn = cell.kind === 'barn';
        const cls = isBarn ? 'rs__cell rs__cell--barn' : 'rs__cell rs__cell--sprout';

        return (
          <button
            key={i}
            type="button"
            disabled={readOnly}
            className={`${cls} ${isSelected ? 'rs__cell--selected' : ''}`}
            onClick={() => onSelect(isSelected ? null : i)}
            aria-pressed={isSelected}
            aria-label={isBarn ? 'Lumbung 500 poin' : `Petak ${cell.points} poin`}
          >
            {isBarn ? <BarnIcon /> : <SproutIcon />}
            <span className="rs__pts">{isBarn && !compact ? 'Lumbung 500' : cell.points}</span>
          </button>
        );
      })}
    </section>
  );
}