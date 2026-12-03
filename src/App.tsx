import { useEffect, useMemo, useState, type FC } from "react";
import SplashScreen from "./components/SplashScreen";
import menuImg from "./assets/dolan-menu.jpeg";
import "./App.css";

type TeamKey = "A" | "B" | "C" | "D";

const TEAMS: Record<TeamKey, string> = {
  A: "Tim Komering",
  B: "Tim Ogan",
  C: "Tim Lematang",
  D: "Tim Musi",
};
const KEYS = Object.keys(TEAMS) as TeamKey[];
const SLIDES = ["1 · Menu", "2 · Arena", "3 · Hasil akhir"];
const TOTAL_ROUNDS = 12;
const QUESTION_TIME = 30; // detik per soal
const FAST_AT = 20; // sisa waktu minimal untuk bonus cepat
const FAST_BONUS = 50;

// A100 = milik tim A (100 poin) | s300 = petak bertunas | e300 = kosong | h500 = lumbung
const START_BOARD: string[][] = [
  ["A100", "A100", "s200", "B100", "B100"],
  ["A100", "s300", "e300", "e300", "B100"],
  ["s200", "e300", "h500", "e300", "e200"],
  ["C100", "e300", "e300", "e300", "D100"],
  ["C100", "e100", "e200", "D100", "D100"],
];

interface Question {
  q: string;
  options: string[];
  answer: number; // indeks jawaban benar
}

// Bank soal berdasarkan poin petak
const QUESTIONS: Record<string, Question[]> = {
  "100": [
    { q: "Jika f(x) = 2x + 1, berapakah f(3)?", options: ["5", "6", "7", "8"], answer: 2 },
    { q: "Jika f(x) = x − 4, berapakah f(10)?", options: ["4", "6", "14", "40"], answer: 1 },
    { q: "Jika f(x) = 5x, berapakah f(4)?", options: ["9", "20", "25", "45"], answer: 1 },
  ],
  "200": [
    { q: "Jika f(x) = x² dan g(x) = x + 1, berapakah (f ∘ g)(2)?", options: ["5", "6", "9", "4"], answer: 2 },
    { q: "Jika f(x) = 3x dan g(x) = x − 2, berapakah (g ∘ f)(4)?", options: ["10", "12", "6", "14"], answer: 0 },
    { q: "Jika f(x) = x + 5 dan g(x) = 2x, berapakah (f ∘ g)(3)?", options: ["11", "16", "13", "10"], answer: 0 },
  ],
  "300": [
    { q: "Jika f(x) = x² − 3x, berapakah f(5)?", options: ["10", "15", "25", "20"], answer: 0 },
    { q: "Jika f(x) = 2x + 3, berapakah f⁻¹(11)?", options: ["4", "7", "5", "19"], answer: 0 },
    { q: "Jika f(x) = (x + 1) / 2, berapakah f⁻¹(3)?", options: ["5", "7", "2", "8"], answer: 0 },
  ],
  "500": [
    { q: "Jika f(x) = 2x − 1 dan g(x) = x² + 1, berapakah (f ∘ g)(3)?", options: ["19", "17", "21", "11"], answer: 0 },
    { q: "Jika f(x) = x + 2 dan g(x) = 3x, berapakah (g ∘ f)(4)?", options: ["14", "18", "12", "20"], answer: 1 },
    { q: "Jika f(x) = x² dan g(x) = 2x − 3, berapakah (g ∘ f)(4)?", options: ["13", "5", "29", "19"], answer: 2 },
  ],
};

interface Result {
  ok: boolean;
  picked: number; // -1 = waktu habis
  gain: number;
  bonus: number;
  from: TeamKey | null; // tim yang petaknya direbut
}

interface GridProps {
  board: string[][];
  canPick: (r: number, c: number) => boolean;
  target: [number, number] | null;
  onPick: (r: number, c: number) => void;
}

const Grid: FC<GridProps> = ({ board, canPick, target, onPick }) => (
  <div className="grid">
    {board.flatMap((row, r) =>
      row.map((cell, c) => {
        const t = cell[0];
        const pts = cell.slice(1);
        const own = "ABCD".includes(t);
        const selectable = canPick(r, c);
        const cls = [
          "tile",
          own ? `own ${t}` : "",
          t === "h" ? "home" : "",
          t === "s" ? "sprout" : "",
          selectable ? "sel" : "",
          selectable && own ? "steal" : "",
          target && target[0] === r && target[1] === c ? "pick" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <div
            key={`${r}-${c}`}
            className={cls}
            onClick={selectable ? () => onPick(r, c) : undefined}
          >
            {own && <span className="badge">{t}</span>}
            {t === "h" && <span className="ico">🌾</span>}
            {t === "s" && <span className="ico">🌱</span>}
            <span className="pt">{t === "h" ? `Lumbung ${pts}` : pts}</span>
          </div>
        );
      })
    )}
  </div>
);

const RebutSawah: FC = () => {
  const [slide, setSlide] = useState<number>(0); // 0 = Menu, 1 = Arena, 2 = Hasil akhir
  const [board, setBoard] = useState<string[][]>(START_BOARD);
  const [round, setRound] = useState<number>(1);
  const [turn, setTurn] = useState<number>(0);
  const [target, setTarget] = useState<[number, number] | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [stats, setStats] = useState<{ right: number; total: number }>({ right: 0, total: 0 });
  const [timeLeft, setTimeLeft] = useState<number>(QUESTION_TIME);
  const [bonus, setBonus] = useState<Record<TeamKey, number>>({ A: 0, B: 0, C: 0, D: 0 });

  const team = KEYS[turn % KEYS.length];
  const done = round > TOTAL_ROUNDS;
  const go = (i: number) => setSlide(Math.max(0, Math.min(2, i)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setSlide((s) => Math.min(2, s + 1));
      if (e.key === "ArrowLeft") setSlide((s) => Math.max(0, s - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // hitung mundur soal; saat habis dianggap salah
  useEffect(() => {
    if (!question || result) return;
    const id = window.setTimeout(() => {
      if (timeLeft <= 1) {
        setTimeLeft(0);
        setResult({ ok: false, picked: -1, gain: 0, bonus: 0, from: null });
        setStats((s) => ({ ...s, total: s.total + 1 }));
      } else {
        setTimeLeft(timeLeft - 1);
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [question, result, timeLeft]);

  const score = useMemo(() => {
    const s: Record<TeamKey, { n: number; s: number }> = {
      A: { n: 0, s: 0 }, B: { n: 0, s: 0 }, C: { n: 0, s: 0 }, D: { n: 0, s: 0 },
    };
    board.flat().forEach((c) => {
      if ("ABCD".includes(c[0])) {
        const k = c[0] as TeamKey;
        s[k].n += 1;
        s[k].s += Number(c.slice(1));
      }
    });
    KEYS.forEach((k) => {
      s[k].s += bonus[k];
    });
    return s;
  }, [board, bonus]);

  const ranking = useMemo(
    () => KEYS.map((k) => ({ k, s: score[k].s })).sort((a, b) => b.s - a.s),
    [score]
  );
  const podiumOrder = [1, 0, 2, 3];
  const podiumHeights = [260, 200, 160, 120];
  const accuracy = stats.total ? Math.round((stats.right / stats.total) * 100) : 0;

  // petak boleh dipilih bila belum dimiliki dan bersebelahan dengan sawah tim yang sedang giliran
  const canPick = (r: number, c: number): boolean => {
    if (done || question) return false;
    if (board[r][c][0] === team) return false;
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(
      ([dr, dc]) => board[r + dr]?.[c + dc]?.[0] === team
    );
  };

  const reset = (to: number) => {
    setBoard(START_BOARD);
    setRound(1);
    setTurn(0);
    setTarget(null);
    setQuestion(null);
    setResult(null);
    setStats({ right: 0, total: 0 });
    setBonus({ A: 0, B: 0, C: 0, D: 0 });
    setTimeLeft(QUESTION_TIME);
    setSlide(to);
  };

  const pick = (r: number, c: number) => {
    if (!canPick(r, c)) return;
    const list = QUESTIONS[board[r][c].slice(1)];
    setQuestion(list[Math.floor(Math.random() * list.length)]);
    setTarget([r, c]);
    setResult(null);
    setTimeLeft(QUESTION_TIME);
  };

  const answer = (i: number) => {
    if (!question || !target || result) return;
    const [r, c] = target;
    const cell = board[r][c];
    const ok = i === question.answer;
    const pts = Number(cell.slice(1));
    const prev = "ABCD".includes(cell[0]) ? (cell[0] as TeamKey) : null;
    const extra = ok && timeLeft >= FAST_AT ? FAST_BONUS : 0;
    setResult({ ok, picked: i, gain: ok ? pts : 0, bonus: extra, from: ok ? prev : null });
    setStats((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1 }));
    if (ok) {
      // petak langsung jadi milik tim, skor naik saat itu juga
      setBoard((b) =>
        b.map((row, y) => row.map((v, x) => (y === r && x === c ? `${team}${v.slice(1)}` : v)))
      );
      if (extra) setBonus((bn) => ({ ...bn, [team]: bn[team] + extra }));
    }
  };

  const advance = () => {
    setQuestion(null);
    setTarget(null);
    setResult(null);
    const next = round + 1;
    setRound(next);
    setTurn((n) => n + 1);
    if (next > TOTAL_ROUNDS) setSlide(2);
  };

  // Slide 1: foto menu layar penuh
  if (slide === 0) return <MainMenu onStart={() => reset(1)} />;

  return (
    <div className="rs">
      <div className="stage">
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

            {/* Slide 2: Arena */}
            <div className={`main slide ${slide === 1 ? "show" : ""}`}>
              <Grid board={board} canPick={canPick} target={target} onPick={pick} />
              <div className="side">
                <div className="turn">
                  <small>
                    {done ? "Permainan selesai" : `Musim tanam ${round} / ${TOTAL_ROUNDS} · Giliran menanam`}
                  </small>
                  <h2>{done ? "Panen selesai" : TEAMS[team]}</h2>
                  <p>
                    {done
                      ? "Buka tab Hasil akhir untuk melihat juara."
                      : "Kapten memilih petak yang bersebelahan dengan sawah tim, lalu menjawab soal."}
                  </p>
                </div>
                <div className="info">
                  Ketuk petak yang menyala untuk membuka soal. Petak bertanda ⚔ milik tim lain bisa direbut. Jawab benar dalam {QUESTION_TIME - FAST_AT} detik pertama untuk bonus +{FAST_BONUS}. Petak tengah adalah <b>lumbung padi (500)</b>.
                  {!done && (
                    <div style={{ marginTop: 12 }}>
                      <button className="skip" onClick={() => advance()} disabled={!!question}>
                        Lewati giliran
                      </button>
                    </div>
                  )}
                </div>
                <div className="rank">
                  <h4>Hasil panen sementara</h4>
                  {KEYS.map((k) => (
                    <div className="row" key={k}>
                      <span className={`badge b${k}`}>{k}</span>
                      <span className="n">{TEAMS[k]}</span>
                      <span className="c">{score[k].n} petak{bonus[k] ? ` · bonus ${bonus[k]}` : ""}</span>
                      <span className="s">{score[k].s}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Slide 3: Hasil akhir */}
            <div className={`result slide block ${slide === 2 ? "show" : ""}`}>
              <h2>{done ? "Panen selesai, selamat!" : "Peringkat sementara"}</h2>
              <p>
                {done
                  ? `Musim tanam ${TOTAL_ROUNDS} dari ${TOTAL_ROUNDS} telah berakhir. Ini peringkat akhir tiap tim.`
                  : `Musim tanam ${round} dari ${TOTAL_ROUNDS} sedang berjalan.`}
              </p>
              <div className="podium">
                {podiumOrder.map((o) => {
                  const f = ranking[o];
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
              <div className="prog"><i style={{ width: `${accuracy}%` }} /></div>
              <div className="bar-note">
                {stats.total
                  ? `${accuracy}% soal dijawab benar (${stats.right} dari ${stats.total})`
                  : "Belum ada soal yang dijawab"}
              </div>
              <button className="start" onClick={() => reset(0)}>Main lagi</button>
            </div>

            {/* Soal */}
            {question && target && (
              <div className="modal">
                <div className="dialog">
                  <div className="dhead">
                    <small>
                      {TEAMS[team]} · petak {target[0] + 1}-{target[1] + 1} · {board[target[0]][target[1]].slice(1)} poin
                    </small>
                    <span className={`clock ${timeLeft <= 10 && !result ? "warn" : ""}`}>{timeLeft} dtk</span>
                  </div>
                  <div className="tbar"><i style={{ width: `${(timeLeft / QUESTION_TIME) * 100}%` }} /></div>
                  <p>{question.q}</p>
                  {question.options.map((o, i) => (
                    <button
                      key={o}
                      className={`dopt ${result ? (i === question.answer ? "ok" : i === result.picked ? "bad" : "") : ""}`}
                      disabled={!!result}
                      onClick={() => answer(i)}
                    >
                      <span className={`badge b${KEYS[i]}`}>{KEYS[i]}</span>
                      {o}
                    </button>
                  ))}
                  {result && (
                    <>
                      <div className="feedback">
                        {result.ok
                          ? `Benar! +${result.gain} poin${result.bonus ? `, bonus cepat +${result.bonus}` : ""}${result.from ? `, petak direbut dari ${TEAMS[result.from]}` : ""}.`
                          : result.picked < 0
                            ? "Waktu habis. Petak tidak berubah."
                            : "Belum tepat. Petak tidak berubah."}
                      </div>
                      <button className="start" onClick={() => advance()}>Lanjut</button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

// Menu awal: gambar penuh dengan area klik transparan di atas tombol "Mulai"
const MainMenu: FC<{ onStart: () => void }> = ({ onStart }) => (
  <div className="menu">
    <div className="menu-frame">
      <img src={menuImg} alt="Dolan PTI: Digital Olah Logika Ajar Nusantara" draggable={false} />
      <button type="button" className="menu-start" aria-label="Mulai" onClick={onStart} />
      {/* Logo Rebut Sawah: menutupi avatar "R" pada gambar */}
      <span className="menu-logo">
        <svg viewBox="0 0 100 100" role="img" aria-label="Logo Rebut Sawah">
          <circle cx="50" cy="50" r="48" fill="#241B3D" stroke="#fff" strokeWidth="5" />
          <rect x="22" y="22" width="26" height="26" rx="7" fill="#FF6B5B" />
          <rect x="52" y="22" width="26" height="26" rx="7" fill="#FFC247" />
          <rect x="22" y="52" width="26" height="26" rx="7" fill="#1FB5A8" />
          <rect x="52" y="52" width="26" height="26" rx="7" fill="#8A6CFF" />
          <circle cx="50" cy="50" r="15" fill="#fff" />
          <path d="M50 59V47" stroke="#2F9E44" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path d="M50 49C50 42 44 40 40 41C40 47 44 50 50 49Z" fill="#51CF66" />
          <path d="M50 47C50 40 56 38 60 39C60 45 56 48 50 47Z" fill="#2F9E44" />
        </svg>
      </span>
    </div>
  </div>
);

const App: FC = () => {
  const [loading, setLoading] = useState<boolean>(true);

  if (loading) {
    return <SplashScreen duration={3000} onFinish={() => setLoading(false)} />;
  }

  return <RebutSawah />;
};

export default App;