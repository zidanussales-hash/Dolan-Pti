import { useEffect, useMemo, useState, type FC, type ReactNode } from "react";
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
const FAST_BONUS = 50;

type Panel = "pengaturan" | "profil" | "materi" | "keluar";

interface Settings {
  sound: boolean;
  questionTime: number; // detik per soal
  rounds: number; // jumlah musim tanam
}
interface Profile {
  name: string;
  stars: number;
  diamonds: number;
  games: number;
  best: number;
}
const DEFAULT_SETTINGS: Settings = { sound: true, questionTime: 30, rounds: 12 };
const DEFAULT_PROFILE: Profile = { name: "Pemain", stars: 0, diamonds: 0, games: 0, best: 0 };

function load<T extends object>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: object) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* penyimpanan tidak tersedia */
  }
}

// efek suara sederhana (tanpa file audio)
function beep(ok: boolean) {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    (ok ? [660, 880] : [220, 160]).forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = ok ? "triangle" : "sawtooth";
      o.frequency.value = f;
      g.gain.value = 0.08;
      o.connect(g);
      g.connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.12);
      o.stop(ctx.currentTime + i * 0.12 + 0.12);
    });
    window.setTimeout(() => ctx.close(), 600);
  } catch {
    /* audio tidak tersedia */
  }
}

const MATERI: { title: string; body: string[]; example: string[] }[] = [
  {
    title: "Apa itu fungsi?",
    body: [
      "Fungsi adalah aturan yang memasangkan setiap anggota himpunan asal (domain) dengan tepat satu anggota himpunan tujuan (kodomain).",
      "Notasi f(x) dibaca “f dari x” dan menyatakan hasil aturan f untuk masukan x.",
    ],
    example: ["f(x) = 2x + 1", "f(3) = 2·3 + 1 = 7"],
  },
  {
    title: "Fungsi komposisi",
    body: [
      "Komposisi menggabungkan dua fungsi. (f ∘ g)(x) berarti kerjakan g lebih dulu, lalu hasilnya dimasukkan ke f.",
      "Urutan penting: (f ∘ g)(x) biasanya berbeda dari (g ∘ f)(x).",
    ],
    example: ["f(x) = x² dan g(x) = x + 1", "(f ∘ g)(2) = f(g(2)) = f(3) = 9"],
  },
  {
    title: "Fungsi invers",
    body: [
      "Invers f⁻¹ membalik kerja fungsi f. Jika f(a) = b maka f⁻¹(b) = a.",
      "Cara mencari: tulis y = f(x), jadikan x sebagai subjek, lalu tukar x dan y.",
    ],
    example: ["f(x) = 2x + 3 → x = (y − 3) / 2", "f⁻¹(x) = (x − 3) / 2, sehingga f⁻¹(11) = 4"],
  },
  {
    title: "Cara bermain Rebut Sawah",
    body: [
      "Tiap giliran, tim memilih petak yang bersebelahan dengan sawahnya, lalu menjawab soal sebelum waktu habis.",
      "Jawaban benar merebut petak dan menambah skor sebesar poin petak. Petak lawan (⚔) juga bisa direbut.",
    ],
    example: ["Jawab cepat di awal waktu untuk bonus +50", "Petak tengah (lumbung padi) bernilai 500"],
  },
];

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
  const [panel, setPanel] = useState<Panel | null>(null);
  const [settings, setSettings] = useState<Settings>(() => load("dolan-settings", DEFAULT_SETTINGS));
  const [profile, setProfile] = useState<Profile>(() => load("dolan-profile", DEFAULT_PROFILE));
  const fastAt = Math.max(1, settings.questionTime - 10);
  const level = 1 + Math.floor(profile.stars / 20);
  const [board, setBoard] = useState<string[][]>(START_BOARD);
  const [round, setRound] = useState<number>(1);
  const [turn, setTurn] = useState<number>(0);
  const [target, setTarget] = useState<[number, number] | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [stats, setStats] = useState<{ right: number; total: number }>({ right: 0, total: 0 });
  const [timeLeft, setTimeLeft] = useState<number>(settings.questionTime);
  const [bonus, setBonus] = useState<Record<TeamKey, number>>({ A: 0, B: 0, C: 0, D: 0 });

  const team = KEYS[turn % KEYS.length];
  const done = round > settings.rounds;
  const go = (i: number) => setSlide(Math.max(0, Math.min(2, i)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setSlide((s) => Math.min(2, s + 1));
      if (e.key === "ArrowLeft") setSlide((s) => Math.max(0, s - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => save("dolan-settings", settings), [settings]);
  useEffect(() => save("dolan-profile", profile), [profile]);

  // hitung mundur soal; saat habis dianggap salah
  useEffect(() => {
    if (!question || result) return;
    const id = window.setTimeout(() => {
      if (timeLeft <= 1) {
        setTimeLeft(0);
        setResult({ ok: false, picked: -1, gain: 0, bonus: 0, from: null });
        setStats((s) => ({ ...s, total: s.total + 1 }));
        if (settings.sound) beep(false);
      } else {
        setTimeLeft(timeLeft - 1);
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [question, result, timeLeft, settings.sound]);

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
    setTimeLeft(settings.questionTime);
    setSlide(to);
  };

  const pick = (r: number, c: number) => {
    if (!canPick(r, c)) return;
    const list = QUESTIONS[board[r][c].slice(1)];
    setQuestion(list[Math.floor(Math.random() * list.length)]);
    setTarget([r, c]);
    setResult(null);
    setTimeLeft(settings.questionTime);
  };

  const answer = (i: number) => {
    if (!question || !target || result) return;
    const [r, c] = target;
    const cell = board[r][c];
    const ok = i === question.answer;
    const pts = Number(cell.slice(1));
    const prev = "ABCD".includes(cell[0]) ? (cell[0] as TeamKey) : null;
    const extra = ok && timeLeft >= fastAt ? FAST_BONUS : 0;
    setResult({ ok, picked: i, gain: ok ? pts : 0, bonus: extra, from: ok ? prev : null });
    setStats((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1 }));
    if (settings.sound) beep(ok);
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
    if (next > settings.rounds) {
      // permainan selesai: perbarui profil
      const top = Math.max(...KEYS.map((k) => score[k].s));
      setProfile((p) => ({
        ...p,
        stars: p.stars + stats.right,
        diamonds: p.diamonds + 1,
        games: p.games + 1,
        best: Math.max(p.best, top),
      }));
      setSlide(2);
    }
  };

  // Slide 1: foto menu layar penuh, dan slide Pengaturan / Profil / Materi / Keluar
  if (slide === 0) {
    const back = () => setPanel(null);
    if (panel === "pengaturan") {
      return (
        <PengaturanPanel
          settings={settings}
          onChange={setSettings}
          onBack={back}
          onReset={() => {
            if (window.confirm("Hapus semua pengaturan dan data profil?")) {
              setSettings(DEFAULT_SETTINGS);
              setProfile(DEFAULT_PROFILE);
            }
          }}
        />
      );
    }
    if (panel === "profil") return <ProfilPanel profile={profile} level={level} onChange={setProfile} onBack={back} />;
    if (panel === "materi") {
      return (
        <MateriPanel
          onBack={back}
          onPlay={() => {
            setPanel(null);
            reset(1);
          }}
        />
      );
    }
    if (panel === "keluar") return <KeluarPanel onBack={back} />;
    return <MainMenu onStart={() => reset(1)} onOpen={setPanel} profile={profile} level={level} />;
  }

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
                    {done ? "Permainan selesai" : `Musim tanam ${round} / ${settings.rounds} · Giliran menanam`}
                  </small>
                  <h2>{done ? "Panen selesai" : TEAMS[team]}</h2>
                  <p>
                    {done
                      ? "Buka tab Hasil akhir untuk melihat juara."
                      : "Kapten memilih petak yang bersebelahan dengan sawah tim, lalu menjawab soal."}
                  </p>
                </div>
                <div className="info">
                  Ketuk petak yang menyala untuk membuka soal. Petak bertanda ⚔ milik tim lain bisa direbut. Jawab benar dalam {settings.questionTime - fastAt} detik pertama untuk bonus +{FAST_BONUS}. Petak tengah adalah <b>lumbung padi (500)</b>.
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
                  ? `Musim tanam ${settings.rounds} dari ${settings.rounds} telah berakhir. Ini peringkat akhir tiap tim.`
                  : `Musim tanam ${round} dari ${settings.rounds} sedang berjalan.`}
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
                  <div className="tbar"><i style={{ width: `${(timeLeft / settings.questionTime) * 100}%` }} /></div>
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

// Menu awal: gambar penuh dengan area klik transparan di atas tombol pada gambar
const HOTSPOTS: { id: Panel; label: string; cls: string }[] = [
  { id: "pengaturan", label: "Pengaturan", cls: "hs-set" },
  { id: "profil", label: "Profil", cls: "hs-profil" },
  { id: "materi", label: "Materi", cls: "hs-materi" },
  { id: "keluar", label: "Keluar", cls: "hs-keluar" },
];

interface MainMenuProps {
  onStart: () => void;
  onOpen: (p: Panel) => void;
  profile: Profile;
  level: number;
}

const MainMenu: FC<MainMenuProps> = ({ onStart, onOpen, profile, level }) => (
  <div className="menu">
    <div className="menu-frame">
      <img src={menuImg} alt="Dolan PTI: Digital Olah Logika Ajar Nusantara" draggable={false} />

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

      {/* Angka bintang, berlian, dan level dari profil */}
      <span className="menu-num menu-stars">{profile.stars}</span>
      <span className="menu-num menu-gems">{profile.diamonds}</span>
      <span className="menu-num menu-level">Level {level}</span>

      <button type="button" className="menu-start" aria-label="Mulai" onClick={onStart} />
      {HOTSPOTS.map((h) => (
        <button
          key={h.id}
          type="button"
          className={`menu-hot ${h.cls}`}
          aria-label={h.label}
          onClick={() => onOpen(h.id)}
        />
      ))}
      <button
        type="button"
        className="menu-hot hs-gear"
        aria-label="Pengaturan"
        onClick={() => onOpen("pengaturan")}
      />
    </div>
  </div>
);

// ---------- Slide Pengaturan, Profil, Materi, Keluar ----------
const PanelShell: FC<{ title: string; sub: string; onBack: () => void; children: ReactNode }> = ({
  title,
  sub,
  onBack,
  children,
}) => (
  <div className="rs">
    <div className="stage">
      <section>
        <div className="board-screen">
          <div className="top">
            <div className="brand">
              {title} <small>{sub}</small>
            </div>
            <button type="button" className="skip" onClick={onBack}>← Kembali ke menu</button>
          </div>
          <div className="panel">{children}</div>
        </div>
      </section>
    </div>
  </div>
);

interface PengaturanProps {
  settings: Settings;
  onChange: (s: Settings) => void;
  onReset: () => void;
  onBack: () => void;
}

const PengaturanPanel: FC<PengaturanProps> = ({ settings, onChange, onReset, onBack }) => (
  <PanelShell title="Pengaturan" sub="Atur permainan sesukamu" onBack={onBack}>
    <div className="set-card">
      <div><b>Efek suara</b><small>Bunyi saat jawaban benar atau salah</small></div>
      <button
        type="button"
        role="switch"
        aria-checked={settings.sound}
        aria-label="Efek suara"
        className={`switch ${settings.sound ? "on" : ""}`}
        onClick={() => onChange({ ...settings, sound: !settings.sound })}
      />
    </div>
    <div className="set-card">
      <div><b>Waktu menjawab</b><small>Batas waktu tiap soal</small></div>
      <div className="seg">
        {[20, 30, 45].map((v) => (
          <button key={v} type="button" className={settings.questionTime === v ? "on" : ""} onClick={() => onChange({ ...settings, questionTime: v })}>
            {v} dtk
          </button>
        ))}
      </div>
    </div>
    <div className="set-card">
      <div><b>Jumlah musim tanam</b><small>Makin banyak, makin lama permainannya</small></div>
      <div className="seg">
        {[6, 9, 12].map((v) => (
          <button key={v} type="button" className={settings.rounds === v ? "on" : ""} onClick={() => onChange({ ...settings, rounds: v })}>
            {v} musim
          </button>
        ))}
      </div>
    </div>
    <div className="set-card">
      <div><b>Hapus data</b><small>Kembalikan pengaturan dan profil ke awal</small></div>
      <button type="button" className="danger" onClick={onReset}>Hapus data</button>
    </div>
    <p className="bar-note">Pengaturan tersimpan otomatis dan berlaku mulai permainan berikutnya.</p>
  </PanelShell>
);

const ProfilPanel: FC<{ profile: Profile; level: number; onChange: (p: Profile) => void; onBack: () => void }> = ({
  profile,
  level,
  onChange,
  onBack,
}) => (
  <PanelShell title="Profil" sub="Data dan pencapaianmu" onBack={onBack}>
    <div className="prof">
      <div className="avatar">{(profile.name.trim()[0] ?? "P").toUpperCase()}</div>
      <div>
        <small className="bar-note">Nama pemain</small>
        <input
          className="name-input"
          value={profile.name}
          maxLength={16}
          onChange={(e) => onChange({ ...profile, name: e.target.value })}
          aria-label="Nama pemain"
        />
      </div>
    </div>
    <div>
      <div className="bar-note">Level {level}: {profile.stars % 20} / 20 bintang menuju level berikutnya</div>
      <div className="prog"><i style={{ width: `${((profile.stars % 20) / 20) * 100}%` }} /></div>
    </div>
    <div className="stats">
      <div className="stat"><b>{level}</b><small>Level</small></div>
      <div className="stat"><b>⭐ {profile.stars}</b><small>Bintang (1 per jawaban benar)</small></div>
      <div className="stat"><b>💎 {profile.diamonds}</b><small>Berlian (1 per permainan selesai)</small></div>
      <div className="stat"><b>{profile.games}</b><small>Permainan selesai</small></div>
      <div className="stat"><b>{profile.best}</b><small>Skor tim tertinggi</small></div>
    </div>
  </PanelShell>
);

const MateriPanel: FC<{ onBack: () => void; onPlay: () => void }> = ({ onBack, onPlay }) => {
  const [i, setI] = useState<number>(0);
  const m = MATERI[i];
  const last = i === MATERI.length - 1;
  return (
    <PanelShell title="Materi" sub="Bab 2 · Fungsi" onBack={onBack}>
      <div className="mcard">
        <h3>{i + 1}. {m.title}</h3>
        {m.body.map((p) => <p key={p}>{p}</p>)}
        <div className="mex">{m.example.map((l) => <div key={l}>{l}</div>)}</div>
      </div>
      <div className="mnav">
        <button type="button" className="skip" disabled={i === 0} onClick={() => setI(i - 1)}>‹ Sebelumnya</button>
        <div className="dots">
          {MATERI.map((x, n) => <i key={x.title} className={n === i ? "on" : ""} />)}
        </div>
        {last ? (
          <button type="button" className="start" onClick={onPlay}>Mulai bermain</button>
        ) : (
          <button type="button" className="skip" onClick={() => setI(i + 1)}>Berikutnya ›</button>
        )}
      </div>
    </PanelShell>
  );
};

const KeluarPanel: FC<{ onBack: () => void }> = ({ onBack }) => {
  const [bye, setBye] = useState<boolean>(false);
  const quit = () => {
    setBye(true);
    try {
      window.close(); // hanya berhasil bila tab dibuka lewat skrip
    } catch {
      /* diabaikan */
    }
  };
  return (
    <PanelShell title="Keluar" sub="Sampai jumpa lagi" onBack={onBack}>
      <div className="bye">
        {bye ? (
          <>
            <h2>Sampai jumpa! 👋</h2>
            <p>Terima kasih sudah bermain Dolan PTI. Kamu boleh menutup tab ini. Progresmu sudah tersimpan.</p>
            <button type="button" className="start" onClick={onBack}>Kembali ke menu</button>
          </>
        ) : (
          <>
            <h2>Yakin mau keluar?</h2>
            <p>Permainan yang sedang berjalan tidak akan dilanjutkan, tetapi profil dan pengaturanmu tetap tersimpan.</p>
            <div className="row-btn">
              <button type="button" className="start" onClick={onBack}>Tetap bermain</button>
              <button type="button" className="danger" onClick={quit}>Ya, keluar</button>
            </div>
          </>
        )}
      </div>
    </PanelShell>
  );
};

const App: FC = () => {
  const [loading, setLoading] = useState<boolean>(true);

  if (loading) {
    return <SplashScreen duration={3000} onFinish={() => setLoading(false)} />;
  }

  return <RebutSawah />;
};

export default App;