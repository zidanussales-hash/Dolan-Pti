import { useEffect, useMemo, useState, type FC } from "react";
import "./RebutSawah.css";

type TeamKey = "A" | "B" | "C" | "D";

const TEAMS: Record<TeamKey, string> = {
  A: "Tim Komering",
  B: "Tim Ogan",
  C: "Tim Lematang",
  D: "Tim Musi",
};
const KEYS = Object.keys(TEAMS) as TeamKey[];
const MEMBERS: Record<TeamKey, number> = { A: 7, B: 6, C: 8, D: 6 };
const ANSWERS: number[] = [5, 6, 9, 4];
const SLIDES = ["1 · Lobi", "2 · Arena", "3 · Hasil akhir"];

// A100 = milik tim A (100 poin) | s300 = petak bertunas | e300 = kosong | h500 = lumbung
const BOARD: string[][] = [
  ["A100", "A100", "s200", "B100", "B100"],
  ["A100", "s300", "e300", "e300", "B100"],
  ["s200", "e300", "h500", "e300", "e200"],
  ["C100", "e300", "e300", "e300", "D100"],
  ["C100", "e100", "e200", "D100", "D100"],
];

interface GridProps {
  small?: boolean;
  picked?: string | null;
  onPick?: (id: string) => void;
}

const Grid: FC<GridProps> = ({ small = false, picked = null, onPick }) => (
  <div className="grid">
    {BOARD.flatMap((row, r) =>
      row.map((cell, c) => {
        const id = `${r}-${c}`;
        const t = cell[0];
        const pts = cell.slice(1);
        const own = "ABCD".includes(t);
        const selectable = small && (t === "s" || t === "e");
        const cls = [
          "tile",
          own ? `own ${t}` : "",
          t === "h" ? "home" : "",
          t === "s" ? "sprout" : "",
          selectable ? "sel" : "",
          small && picked === id ? "pick" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <div
            key={id}
            className={cls}
            onClick={selectable ? () => onPick?.(id) : undefined}
          >
            {own && <span className="badge">{t}</span>}
            {t === "h" && <span className="ico">🌾</span>}
            {t === "s" && <span className="ico">🌱</span>}
            <span className="pt">
              {t === "h" && !small ? `Lumbung ${pts}` : pts}
            </span>
          </div>
        );
      })
    )}
  </div>
);

const RebutSawah: FC = () => {
  const [slide, setSlide] = useState<number>(1);
  const [picked, setPicked] = useState<string | null>(null);
  const [votes, setVotes] = useState<number[]>([0, 1, 3, 0]);
  const [timer, setTimer] = useState<number>(38);

  const go = (i: number) => setSlide(Math.max(0, Math.min(2, i)));

  useEffect(() => {
    const t = window.setInterval(() => setTimer((s) => (s > 0 ? s - 1 : 38)), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setSlide((s) => Math.min(2, s + 1));
      if (e.key === "ArrowLeft") setSlide((s) => Math.max(0, s - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const score = useMemo(() => {
    const s: Record<TeamKey, { n: number; s: number }> = {
      A: { n: 0, s: 0 }, B: { n: 0, s: 0 }, C: { n: 0, s: 0 }, D: { n: 0, s: 0 },
    };
    BOARD.flat().forEach((c) => {
      if ("ABCD".includes(c[0])) {
        const k = c[0] as TeamKey;
        s[k].n += 1;
        s[k].s += Number(c.slice(1));
      }
    });
    return s;
  }, []);

  const final = useMemo(
    () =>
      KEYS.map((k) => ({ k, s: score[k].s + (k === "C" ? 300 : k === "A" ? 100 : 0) }))
        .sort((a, b) => b.s - a.s),
    [score]
  );
  const podiumOrder = [1, 0, 2, 3];
  const podiumHeights = [260, 200, 160, 120];
  const maxVote = Math.max(...votes);

  return (
    <div className="rs">
      <div className="stage">
        {/* ---------- Smartboard ---------- */}
        <section>
          <p className="label">Web · Territory Grid di smartboard</p>
          <div className="board-screen">
            <div className="top">
              <div className="brand">
                Rebut Sawah <small>Matematika · Bab 2 Fungsi · Mode Arena</small>
              </div>
              <div className="code">
                Kode ruang <b>615 207</b>
              </div>
            </div>

            <div className="nav">
              {SLIDES.map((name, i) => (
                <button key={name} className={slide === i ? "act" : ""} onClick={() => go(i)}>
                  {name}
                </button>
              ))}
              <button className="arr" aria-label="Sebelumnya" onClick={() => go(slide - 1)}>‹</button>
              <button className="arr" aria-label="Berikutnya" onClick={() => go(slide + 1)}>›</button>
            </div>

            {/* Slide 1: Lobi */}
            <div className={`lobby slide block ${slide === 0 ? "show" : ""}`}>
              <h2>Menunggu semua tim siap</h2>
              <p>Minta siswa membuka aplikasi dan memasukkan kode ruang <b>615 207</b>.</p>
              <div className="teams">
                {KEYS.map((k) => (
                  <div key={k} className={`tcard ${k}`} style={{ background: `var(--${k})` }}>
                    <span className="badge" style={{ color: "var(--ink)" }}>{k}</span>
                    <b>{TEAMS[k]}</b>
                    <small>{MEMBERS[k]} anggota · siap</small>
                  </div>
                ))}
              </div>
              <button className="start" onClick={() => go(1)}>Mulai permainan</button>
            </div>

            {/* Slide 2: Arena */}
            <div className={`main slide ${slide === 1 ? "show" : ""}`}>
              <Grid />
              <div className="side">
                <div className="turn">
                  <small>Giliran menanam</small>
                  <h2>Tim Komering</h2>
                  <p>Kapten memilih petak bertunas yang bersebelahan dengan sawah tim.</p>
                </div>
                <div className="info">
                  Ketuk petak bertunas untuk membuka soal. Petak tengah adalah <b>lumbung padi (500)</b>: soal tersulit, panen terbesar.
                </div>
                <div className="rank">
                  <h4>Hasil panen sementara</h4>
                  {KEYS.map((k) => (
                    <div className="row" key={k}>
                      <span className={`badge b${k}`}>{k}</span>
                      <span className="n">{TEAMS[k]}</span>
                      <span className="c">{score[k].n} petak</span>
                      <span className="s">{score[k].s}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Slide 3: Hasil akhir */}
            <div className={`result slide block ${slide === 2 ? "show" : ""}`}>
              <h2>Panen selesai, selamat!</h2>
              <p>Musim tanam 12 dari 12 telah berakhir. Ini peringkat akhir tiap tim.</p>
              <div className="podium">
                {podiumOrder.map((o) => {
                  const f = final[o];
                  return (
                    <div
                      key={f.k}
                      className={`pod ${f.k}`}
                      style={{ background: `var(--${f.k})`, height: podiumHeights[o], animationDelay: `${o * 0.12}s` }}
                    >
                      <span className="rk">Juara {o + 1}</span>
                      <b>{TEAMS[f.k]}</b>
                      <span className="sc">{f.s}</span>
                    </div>
                  );
                })}
              </div>
              <div className="prog"><i /></div>
              <div className="bar-note">84% soal dijawab benar oleh seluruh kelas</div>
              <button className="start" onClick={() => go(0)}>Main lagi</button>
            </div>
          </div>
        </section>

        {/* ---------- Mobile kapten ---------- */}
        <section>
          <p className="label">Mobile · Kapten pilih petak</p>
          <div className="phone">
            <div className="chip">
              <div><small>Giliran menanam</small><b>Tim Komering</b></div>
              <span>Kapten</span>
            </div>
            <p className="hint">Pilih satu petak bertunas yang bersebelahan dengan sawah timmu.</p>
            <Grid small picked={picked} onPick={setPicked} />
            <button className={`btn ${picked ? "on" : ""}`} disabled={!picked}>
              {picked ? "Tanam di petak ini" : "Pilih petak dulu"}
            </button>
          </div>
        </section>

        {/* ---------- Mobile diskusi ---------- */}
        <section>
          <p className="label">Mobile · Diskusi dan voting</p>
          <div className="phone">
            <div className="meta">
              <span>Tim Komering · petak 2-2 · 300 poin</span>
              <b>{timer} dtk</b>
            </div>
            <div className="q">
              <small>Soal</small>
              <p>Jika f(x) = x² dan g(x) = x + 1, berapakah (f ∘ g)(2)?</p>
            </div>
            <p className="hint">Pilih jawabanmu. Suara tim terlihat oleh semua anggota.</p>
            <div>
              {KEYS.map((k, i) => (
                <button
                  key={k}
                  className={`opt ${votes[i] === maxVote && maxVote > 0 ? "top" : ""}`}
                  style={{ marginBottom: 8 }}
                  onClick={() => setVotes((v) => v.map((n, j) => (j === i ? n + 1 : n)))}
                >
                  <span className={`badge b${k}`}>{k}</span>
                  {ANSWERS[i]}
                  <span className="v">{votes[i]} suara</span>
                </button>
              ))}
            </div>
            <div className="note">
              Kapten mengirim jawaban akhir tim. Jawaban dengan suara terbanyak ditandai sebagai saran.
            </div>
            <button className="btn on">Kirim jawaban tim (kapten)</button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default RebutSawah;