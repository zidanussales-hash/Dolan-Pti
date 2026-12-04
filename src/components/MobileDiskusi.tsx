import { useEffect, useMemo, useState } from 'react';
import { CURRENT_TEAM, QUESTION, TEAMS, teamVar, type TeamId } from './sawahData';
import './RebutSawahMobile.css';

const START_SECONDS = 38;

// Suara anggota lain yang sudah masuk (contoh data)
const INITIAL_VOTES: Record<TeamId, number> = { A: 0, B: 1, C: 3, D: 0 };

/* Layar 3: HP tim, diskusi dan voting jawaban */
export default function MobileDiskusi() {
  const [seconds, setSeconds] = useState(START_SECONDS);
  const [myVote, setMyVote] = useState<TeamId | null>(null);
  const [submitted, setSubmitted] = useState<TeamId | null>(null);
  const [note, setNote] = useState('');

  // Hitung mundur
  useEffect(() => {
    if (submitted || seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds, submitted]);

  const votes = useMemo(() => {
    const v = { ...INITIAL_VOTES };
    if (myVote) v[myVote] += 1;
    return v;
  }, [myVote]);

  // Pilihan dengan suara terbanyak menjadi saran untuk kapten
  const suggested = useMemo(() => {
    const entries = Object.entries(votes) as [TeamId, number][];
    const max = Math.max(...entries.map(([, n]) => n));
    return max > 0 ? entries.find(([, n]) => n === max)![0] : null;
  }, [votes]);

  const locked = submitted !== null || seconds <= 0;
  const correct = submitted === QUESTION.answer;

  return (
    <div className="rsm rsm--dark">
      <div className="rsm__topline">
        <span>
          {TEAMS[CURRENT_TEAM].name} · petak 2·2 · 300 poin
        </span>
        <b className={`rsm__timer ${seconds <= 10 ? 'rsm__timer--low' : ''}`}>{seconds} dtk</b>
      </div>

      <div className="rsm__question">{QUESTION.text}</div>

      <p className="rsm__hint">Pilih jawabanmu. Suara tim terlihat oleh semua anggota.</p>

      <div className="rsm__options" role="radiogroup" aria-label="Pilihan jawaban">
        {QUESTION.options.map((opt) => {
          const isMine = myVote === opt.id;
          const isSuggested = suggested === opt.id;
          const isFinal = submitted === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isMine}
              disabled={locked}
              style={teamVar(opt.id)}
              className={[
                'rsm__option',
                isMine ? 'rsm__option--mine' : '',
                isSuggested ? 'rsm__option--suggested' : '',
                isFinal ? 'rsm__option--final' : '',
              ].join(' ')}
              onClick={() => setMyVote(isMine ? null : opt.id)}
            >
              <span className="rs__badge">{opt.id}</span>
              <span className="rsm__option-label">{opt.label}</span>
              <span className="rsm__option-votes">{votes[opt.id]} suara</span>
            </button>
          );
        })}
      </div>

      <textarea
        className="rsm__discuss"
        placeholder="Tulis alasanmu untuk tim..."
        value={note}
        onChange={(e) => setNote(e.target.value)}
        disabled={locked}
        rows={3}
      />

      <p className="rsm__note">
        Kapten mengirim jawaban akhir tim. Jawaban dengan suara terbanyak ditandai sebagai saran.
      </p>

      {submitted && (
        <div className={`rsm__result ${correct ? 'rsm__result--ok' : 'rsm__result--no'}`}>
          {correct ? 'Benar! Petak berhasil direbut.' : 'Belum tepat. Petak tetap kosong.'}
        </div>
      )}

      {seconds <= 0 && !submitted && (
        <div className="rsm__result rsm__result--no">Waktu habis.</div>
      )}

      <button
        type="button"
        className="rsm__cta rsm__cta--orange"
        disabled={locked || !suggested}
        onClick={() => suggested && setSubmitted(suggested)}
      >
        Kirim jawaban tim (kapten)
      </button>
    </div>
  );
}