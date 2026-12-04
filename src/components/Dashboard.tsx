import { useContext, useEffect, useRef, useState, type FC } from "react";
import { SettingsContext } from "../settings";
import { sfx } from "../sound";
import "./Dashboard.css";
import halamann3 from "../assets/halamann3.png";
import halamann3Mobile from "../assets/halamann3-mobile.png";

type Tab = "beranda" | "kuis" | "peringkat" | "profil";

interface Topic {
  id: string;
  title: string;
  emoji: string;
  lessons: number;
  done: number;
  color: string;
}

interface Question {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

const USER = { level: 7, xp: 680, xpNext: 1000, streak: 5, badges: 12 };
const LEADERBOARD_STORAGE_KEY = "dolan-pti-rankings-v2";

interface QuizRun {
  playerName: string;
  topicId: string;
  points: number;
  correct: number;
  total: number;
  completedAt: string;
}

interface PlayerProgress {
  points: number;
  games: number;
  best: number;
  runs: QuizRun[];
}

const DEFAULT_PLAYER_PROGRESS: PlayerProgress = { points: 0, games: 0, best: 0, runs: [] };

function loadPlayerProgress(): PlayerProgress {
  try {
    const stored = localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    if (!stored) return DEFAULT_PLAYER_PROGRESS;
    const parsed = JSON.parse(stored) as Partial<PlayerProgress>;
    const runs = Array.isArray(parsed.runs)
      ? parsed.runs.filter((run) =>
          typeof run?.topicId === "string" &&
          Number.isFinite(run.points) &&
          Number.isFinite(run.correct) &&
          Number.isFinite(run.total) &&
          typeof run.completedAt === "string"
        ).map((run) => ({
          ...run,
          playerName: typeof run.playerName === "string" && run.playerName.trim() ? run.playerName.trim() : "Pemain",
        })).slice(0, 50) as QuizRun[]
      : [];
    return {
      points: typeof parsed.points === "number" && Number.isFinite(parsed.points) && parsed.points >= 0 ? parsed.points : 0,
      games: typeof parsed.games === "number" && Number.isFinite(parsed.games) && parsed.games >= 0 ? parsed.games : runs.length,
      best: typeof parsed.best === "number" && Number.isFinite(parsed.best) && parsed.best >= 0 ? parsed.best : 0,
      runs,
    };
  } catch {
    return DEFAULT_PLAYER_PROGRESS;
  }
}

function savePlayerProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    /* penyimpanan tidak tersedia, abaikan */
  }
}

const TOPICS: Topic[] = [
  { id: "logika", title: "Pola & Logika", emoji: "🧩", lessons: 12, done: 9, color: "#3b82f6" },
  { id: "algo", title: "Langkah & Urutan", emoji: "🔁", lessons: 15, done: 6, color: "#8b5cf6" },
  { id: "prog", title: "Kenalan dengan Kode", emoji: "💻", lessons: 20, done: 8, color: "#06b6d4" },
  { id: "web", title: "Kreasi Halaman Web", emoji: "🎨", lessons: 10, done: 3, color: "#ec4899" },
  { id: "db", title: "Mengenal Data", emoji: "🗂️", lessons: 14, done: 2, color: "#f59e0b" },
  { id: "net", title: "Internet Aman", emoji: "🌐", lessons: 11, done: 0, color: "#10b981" },
];

const QUIZ: Record<string, Question[]> = {
  logika: [
    { q: "Perhatikan pola: 🔴 🔵 🔴 🔵. Bentuk berikutnya adalah ...", options: ["🔴", "🔵", "🟡", "🟢"], answer: 0, explain: "Pola ini bergantian merah, biru. Setelah biru, kembali ke merah." },
    { q: "Angka berikutnya: 2, 4, 6, 8, ...", options: ["9", "10", "11", "12"], answer: 1, explain: "Setiap angka bertambah 2. Jadi, 8 + 2 = 10." },
    { q: "Rani lebih tinggi dari Bima. Bima lebih tinggi dari Sita. Siapa yang paling pendek?", options: ["Rani", "Bima", "Sita", "Sama tinggi"], answer: 2, explain: "Urutannya Rani, Bima, lalu Sita. Jadi Sita paling pendek." },
    { q: "Ada 3 apel di meja. Kamu mengambil 1. Berapa apel yang kamu punya?", options: ["1", "2", "3", "4"], answer: 0, explain: "Kamu mengambil 1 apel, jadi apel yang kamu punya adalah 1." },
  ],
  algo: [
    { q: "Apa langkah pertama sebelum berangkat ke sekolah?", options: ["Memakai sepatu", "Bangun tidur", "Tiba di sekolah", "Belajar di kelas"], answer: 1, explain: "Kita perlu bangun tidur dulu sebelum bersiap dan berangkat." },
    { q: "Agar teh manis, apa yang sebaiknya dilakukan setelah menuang teh?", options: ["Tambahkan gula lalu aduk", "Masukkan ke tas", "Cuci gelasnya", "Minum air putih"], answer: 0, explain: "Menambahkan gula lalu mengaduk adalah langkah yang tepat." },
    { q: "Instruksi 'tepuk tangan 3 kali' meminta kita ...", options: ["Berhenti", "Mengulang tepuk 3 kali", "Melompat 3 kali", "Menghitung sampai 10"], answer: 1, explain: "Kita mengulang gerakan tepuk tangan sebanyak tiga kali." },
    { q: "Robot bergerak maju 2 langkah lalu belok kanan. Setelah maju, robot harus ...", options: ["Belok kiri", "Berhenti", "Belok kanan", "Mundur"], answer: 2, explain: "Ikuti instruksi berikutnya: belok ke kanan." },
  ],
  prog: [
    { q: "Urutan perintah agar lampu menyala adalah ...", options: ["Matikan lampu", "Tekan sakelar", "Tutup jendela", "Rapikan meja"], answer: 1, explain: "Menekan sakelar memberi perintah agar lampu menyala." },
    { q: "Dalam permainan, karakter berkata 'Halo!'. Komputer sedang menampilkan ...", options: ["Angka", "Gambar", "Teks", "Suara saja"], answer: 2, explain: "Kata 'Halo!' adalah teks." },
    { q: "Kita ingin karakter melompat saat tombol panah ditekan. Perintah lompat dijalankan ketika ...", options: ["Tombol ditekan", "Layar mati", "Musik berhenti", "Komputer tidur"], answer: 0, explain: "Karakter melompat sebagai tanggapan saat tombol ditekan." },
    { q: "Perintah yang diulang terus dapat membuat karakter ...", options: ["Bergerak berulang", "Menghilang selamanya", "Mematikan komputer", "Menghapus permainan"], answer: 0, explain: "Perintah berulang membuat aksi dilakukan lagi dan lagi." },
  ],
  web: [
    { q: "Halaman web bisa berisi ...", options: ["Teks dan gambar", "Hanya suara", "Hanya angka", "Makanan sungguhan"], answer: 0, explain: "Halaman web dapat berisi banyak hal, seperti tulisan, gambar, dan video." },
    { q: "Agar judul terlihat berbeda dari isi tulisan, kita bisa membuatnya ...", options: ["Lebih besar", "Tidak terlihat", "Sama sekali kosong", "Berbunyi"], answer: 0, explain: "Ukuran judul biasanya dibuat lebih besar agar mudah ditemukan." },
    { q: "Warna dan tata letak membuat halaman web terlihat ...", options: ["Menarik dan rapi", "Lebih berat", "Seperti kertas", "Tidak bisa dibuka"], answer: 0, explain: "Warna dan tata letak membantu halaman web terlihat menarik dan mudah dibaca." },
    { q: "Tautan pada halaman web berguna untuk ...", options: ["Membuka halaman lain", "Mematikan layar", "Mencetak gambar", "Mengisi daya"], answer: 0, explain: "Tautan membantu kita berpindah ke halaman atau informasi lain." },
  ],
  db: [
    { q: "Daftar nama teman sekelas adalah contoh ...", options: ["Data", "Permainan", "Gambar bergerak", "Perintah suara"], answer: 0, explain: "Nama teman adalah informasi yang bisa kita kumpulkan sebagai data." },
    { q: "Agar mudah mencari buku, perpustakaan mencatat ...", options: ["Judul dan nama penulis", "Warna dinding", "Cuaca kemarin", "Menu makan siang"], answer: 0, explain: "Judul dan penulis membantu kita menemukan buku yang dicari." },
    { q: "Foto, nama, dan kelas seorang siswa merupakan ...", options: ["Informasi tentang siswa", "Tombol komputer", "Jaringan internet", "Bahasa pemrograman"], answer: 0, explain: "Foto, nama, dan kelas adalah informasi mengenai siswa." },
    { q: "Mengelompokkan buku berdasarkan jenisnya membuat buku lebih ...", options: ["Mudah ditemukan", "Sulit dibaca", "Berat", "Berwarna"], answer: 0, explain: "Pengelompokan membuat barang atau data lebih mudah dicari." },
  ],
  net: [
    { q: "Jika orang tak dikenal meminta kata sandi, sebaiknya kita ...", options: ["Memberikannya", "Menyimpannya di chat", "Menolak dan memberi tahu orang tua/guru", "Mengirim foto"], answer: 2, explain: "Kata sandi bersifat rahasia. Minta bantuan orang tua atau guru." },
    { q: "Saat menemukan pesan yang membuat tidak nyaman di internet, kita bisa ...", options: ["Membalas dengan marah", "Menutupnya dan bercerita ke orang dewasa tepercaya", "Menyebarkannya", "Memberi alamat rumah"], answer: 1, explain: "Tutup pesan dan ceritakan kepada orang dewasa yang kamu percaya." },
    { q: "Sebelum mengunggah foto teman, kita sebaiknya ...", options: ["Meminta izin", "Langsung mengunggah", "Mengirim ke semua orang", "Menambahkan kata sandi"], answer: 0, explain: "Kita harus meminta izin sebelum membagikan foto orang lain." },
    { q: "Informasi yang sebaiknya dijaga saat bermain online adalah ...", options: ["Alamat rumah", "Warna kesukaan", "Nama hewan kartun", "Judul buku"], answer: 0, explain: "Jangan membagikan alamat rumah kepada orang yang kamu temui online." },
  ],
};

const WEEK = [
  { d: "Sen", v: 40 },
  { d: "Sel", v: 70 },
  { d: "Rab", v: 55 },
  { d: "Kam", v: 90 },
  { d: "Jum", v: 65 },
  { d: "Sab", v: 0 },
  { d: "Min", v: 0 },
];

const BADGES = ["🏅", "🔥", "⭐", "🧠", "🚀", "🎯", "💡", "🏆"];

const NAV: { id: Tab; label: string; icon: string }[] = [
  { id: "beranda", label: "Beranda", icon: "🏠" },
  { id: "kuis", label: "Kuis", icon: "🎮" },
  { id: "peringkat", label: "Peringkat", icon: "🏆" },
  { id: "profil", label: "Profil", icon: "🙂" },
];

const Ring: FC<{ pct: number; color: string; children?: React.ReactNode }> = ({ pct, color, children }) => (
  <div className="ring" style={{ background: `conic-gradient(${color} ${pct * 3.6}deg, var(--blue-100) 0)` }}>
    <div className="ring-in">{children}</div>
  </div>
);

const TopicCard: FC<{ t: Topic; onPlay: (id: string) => void }> = ({ t, onPlay }) => {
  const pct = Math.round((t.done / t.lessons) * 100);
  return (
    <button className="topic" style={{ ["--c" as string]: t.color }} onClick={() => onPlay(t.id)}>
      <Ring pct={pct} color={t.color}>
        <span className="topic-emoji">{t.emoji}</span>
      </Ring>
      <div className="topic-body">
        <h3>{t.title}</h3>
        <p>{t.done}/{t.lessons} kuis selesai · {pct}%</p>
      </div>
      <span className="chev">›</span>
    </button>
  );
};

/* ===================== KUIS GAME EDUKASI ===================== */
const Kuis: FC<{ initialTopic: string | null; onComplete: (run: QuizRun) => void }> = ({ initialTopic, onComplete }) => {
  const { timePerQuestion: TIME_PER_QUESTION } = useContext(SettingsContext);
  // Nama harus diisi sebelum kuis dimulai, termasuk saat topik dikirim dari beranda.
  const [topicId, setTopicId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState("");
  const [nameError, setNameError] = useState("");
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [left, setLeft] = useState(TIME_PER_QUESTION);
  const [done, setDone] = useState(false);
  const recorded = useRef(false);

  const questions = topicId ? QUIZ[topicId] : [];
  const topic = TOPICS.find((t) => t.id === topicId);
  const answered = picked !== null || left <= 0;

  // hitung mundur waktu menjawab
  useEffect(() => {
    if (!topicId || done || answered) return;
    const t = window.setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => window.clearTimeout(t);
  }, [topicId, done, answered, left]);

  const start = (id: string) => {
    const name = playerName.trim();
    if (!name) {
      setNameError("Isi nama pemain sebelum memulai kuis.");
      return;
    }
    setPlayerName(name.slice(0, 24));
    setNameError("");
    setTopicId(id);
    setIdx(0);
    setPicked(null);
    setScore(0);
    setCorrect(0);
    setLeft(TIME_PER_QUESTION);
    setDone(false);
    recorded.current = false;
  };

  const backToMenu = () => {
    setTopicId(null);
    setDone(false);
  };

  const pick = (i: number) => {
    if (answered) return;
    setPicked(i);
    if (i === questions[idx].answer) {
      setScore((s) => s + 10 + left); // makin cepat, makin banyak poin
      setCorrect((c) => c + 1);
      sfx.correct();
    } else {
      sfx.wrong();
    }
  };

  const next = () => {
    if (idx + 1 >= questions.length) {
      setDone(true);
      if (!recorded.current) {
        recorded.current = true;
        onComplete({
          playerName: playerName.trim().slice(0, 24),
          topicId: topicId ?? "",
          points: score + 5,
          correct,
          total: questions.length,
          completedAt: new Date().toISOString(),
        });
      }
    } else {
      setIdx((n) => n + 1);
      setPicked(null);
      setLeft(TIME_PER_QUESTION);
    }
  };

  /* --- Menu pilih topik --- */
  if (!topicId || !topic) {
    return (
      <>
        <div className="quiz-intro">
          <span className="quiz-intro-icon" aria-hidden="true">✦</span>
          <div><p className="quiz-eyebrow">BELAJAR SAMBIL BERMAIN</p><h1 className="page-title">Yuk, pilih tantangan!</h1>
            <p className="muted">Pilih topik yang kamu suka. Jawab soal, kumpulkan bintang, dan temukan hal baru.</p></div>
        </div>
        <label className="quiz-name-field">
          <span>Nama pemain untuk peringkat</span>
          <input
            value={playerName}
            maxLength={24}
            placeholder="Masukkan nama pemain"
            aria-invalid={!!nameError}
            onChange={(event) => {
              setPlayerName(event.target.value);
              if (event.target.value.trim()) setNameError("");
            }}
          />
          {nameError && <small role="alert">{nameError}</small>}
        </label>
        {initialTopic && TOPICS.some((item) => item.id === initialTopic) && (
          <button className="cta quiz-start-named" onClick={() => start(initialTopic)}>
            Mulai kuis {TOPICS.find((item) => item.id === initialTopic)?.title}
          </button>
        )}
        <div className="quiz-grid">
          {TOPICS.map((t) => (
            <button key={t.id} className="quiz-card" style={{ ["--c" as string]: t.color }} onClick={() => start(t.id)}>
              <span className="quiz-emoji">{t.emoji}</span>
              <h3>{t.title}</h3>
              <p>{QUIZ[t.id].length} soal singkat · {TIME_PER_QUESTION} detik/soal</p>
              <span className="play-pill">Mulai belajar <span aria-hidden="true">→</span></span>
            </button>
          ))}
        </div>
      </>
    );
  }

  /* --- Hasil akhir --- */
  if (done) {
    const ratio = correct / questions.length;
    const stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : correct > 0 ? 1 : 0;
    return (
      <div className="card result">
        <div className="trophy">{stars === 3 ? "🏆" : stars === 2 ? "🎉" : "💪"}</div>
        <h1 className="page-title">
          {stars === 3 ? "Luar biasa!" : stars === 2 ? "Bagus sekali!" : "Ayo coba lagi!"}
        </h1>
        <div className="stars">
          {[1, 2, 3].map((n) => (
            <span key={n} className={n <= stars ? "star on" : "star"} style={{ animationDelay: `${n * 0.15}s` }}>★</span>
          ))}
        </div>
        <div className="result-stats">
          <div><b>{correct}/{questions.length}</b><small>Benar</small></div>
          <div><b>+{score + 5}</b><small>XP didapat</small></div>
        </div>
        <p className="result-player-name">Hasil ini tercatat atas nama <b>{playerName}</b> di peringkat.</p>
        <div className="result-actions">
          <button className="cta" onClick={() => start(topic.id)}>🔄 Main Lagi</button>
          <button className="cta ghost" onClick={backToMenu}>Pilih Topik</button>
        </div>
      </div>
    );
  }

  /* --- Sedang bermain --- */
  const q = questions[idx];
  const timeUp = picked === null && left <= 0;

  return (
    <div className="quiz">
      <div className="quiz-top">
        <button className="back" onClick={backToMenu}>← Keluar</button>
        <span className="quiz-title">{topic.emoji} {topic.title}</span>
        <span className="quiz-score">⭐ {score}</span>
      </div>

      <div className="quiz-progress">
        <div style={{ width: `${((idx + (answered ? 1 : 0)) / questions.length) * 100}%` }} />
      </div>

      <div className="card qcard">
        <div className="qmeta">
          <span>Soal {idx + 1} dari {questions.length}</span>
          <span className={left <= 5 ? "timer hot" : "timer"}>⏱ {Math.max(left, 0)}s</span>
        </div>
        <div className="time-bar"><div style={{ width: `${(Math.max(left, 0) / TIME_PER_QUESTION) * 100}%` }} /></div>

        <h2 className="question">{q.q}</h2>

        <div className="options">
          {q.options.map((opt, i) => {
            let state = "";
            if (answered) {
              if (i === q.answer) state = "right";
              else if (i === picked) state = "wrong";
              else state = "dim";
            }
            return (
              <button key={i} className={`option ${state}`} onClick={() => pick(i)} disabled={answered}>
                <span className="letter">{String.fromCharCode(65 + i)}</span>
                <span className="otext">{opt}</span>
                {state === "right" && <span className="mark">✓</span>}
                {state === "wrong" && <span className="mark">✗</span>}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className={`feedback ${picked === q.answer ? "ok" : "no"}`}>
            <b>{timeUp ? "⏰ Waktu habis!" : picked === q.answer ? "🎉 Benar!" : "😅 Belum tepat"}</b>
            <p>{q.explain}</p>
            <button className="cta" onClick={next}>{idx + 1 >= questions.length ? "Lihat Hasil" : "Soal Berikutnya ▶"}</button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ===================== HALAMAN ===================== */
const Beranda: FC<{
  onPlay: () => void;
  onNavigate: (tab: Tab) => void;
  onBackToMenu?: () => void;
}> = ({ onPlay, onNavigate, onBackToMenu }) => (
  <section className="home-image-stage" aria-label="Menu utama Dolan PTI">
    <picture className="home-picture">
      <source media="(orientation: portrait)" srcSet={halamann3Mobile} />
      <img src={halamann3} alt="Beranda Dolan PTI" className="home-image" />
    </picture>
    <button className="home-hotspot start" aria-label="Mulai kuis" onClick={onPlay} />
    <button className="home-hotspot avatar" aria-label="Buka Profil" onClick={() => onNavigate("profil")} />
    <button className="home-hotspot stars" aria-label="Lihat Peringkat" onClick={() => onNavigate("peringkat")} />
    <button className="home-hotspot gems" aria-label="Lihat Peringkat" onClick={() => onNavigate("peringkat")} />
    {onBackToMenu && <button className="home-hotspot settings" aria-label="Pengaturan" onClick={onBackToMenu} />}
    <button className="home-hotspot home-nav" aria-label="Beranda" onClick={() => onNavigate("beranda")} />
    <button className="home-hotspot quiz-nav" aria-label="Kuis" onClick={() => onNavigate("kuis")} />
    <button className="home-hotspot rank-nav" aria-label="Peringkat" onClick={() => onNavigate("peringkat")} />
    <button className="home-hotspot profile-nav" aria-label="Profil" onClick={() => onNavigate("profil")} />
  </section>
);
const Peringkat: FC<{ progress: PlayerProgress; onDeleteRun: (run: QuizRun) => void }> = ({ progress, onDeleteRun }) => {
  const runs = [...progress.runs].sort((a, b) => b.points - a.points || b.correct - a.correct || b.completedAt.localeCompare(a.completedAt));
  return (
    <>
      <div className="rank-heading">
        <p className="rank-eyebrow">HASIL PERMAINANMU</p>
        <h1 className="page-title">Peringkat Kuis</h1>
        <p className="rank-description">Hasil kuis diurutkan berdasarkan XP dan tersimpan di perangkat ini.</p>
      </div>
      <div className="rank-summary">
        <div className="rank-summary-card"><span>⭐</span><small>Total XP</small><b>{progress.points.toLocaleString("id-ID")}</b></div>
        <div className="rank-summary-card"><span>🎮</span><small>Kuis selesai</small><b>{progress.games}</b></div>
        <div className="rank-summary-card"><span>🏆</span><small>Skor terbaik</small><b>{progress.best.toLocaleString("id-ID")} XP</b></div>
      </div>
      <section className="card rank-history">
        <div className="rank-history-heading"><div><h2>Urutan hasil kuis</h2><p>Skor tertinggi berada di posisi pertama</p></div><span>{runs.length} permainan</span></div>
        {runs.length ? (
          <ol className="rank-run-list">
            {runs.slice(0, 20).map((run, index) => {
              const topic = TOPICS.find((item) => item.id === run.topicId);
              const date = new Date(run.completedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
              return (
                <li className="rank-run" key={run.completedAt + index}>
                  <span className="rank-position">{index + 1}</span>
                  <span className="rank-topic-icon">{topic?.emoji ?? "🎮"}</span>
                  <div className="rank-run-info"><b>{run.playerName}</b><small>{topic?.title ?? "Kuis"} · {run.correct} dari {run.total} benar · {date}</small></div>
                  <strong className="rank-run-points">+{run.points.toLocaleString("id-ID")} XP</strong>
                  <button className="rank-delete" type="button" aria-label={`Hapus hasil kuis ${run.playerName}`} title="Hapus hasil ini" onClick={() => onDeleteRun(run)}>Hapus</button>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="rank-empty"><span>🎯</span><b>Belum ada hasil kuis</b><p>Selesaikan satu kuis. Skor dan hasilnya akan muncul di sini.</p></div>
        )}
      </section>
    </>
  );
};

const Profil: FC<{ progress: PlayerProgress }> = ({ progress }) => {
  const { name } = useContext(SettingsContext);
  return (
  <>
    <h1 className="page-title">🙂 Profil</h1>
    <div className="card profile">
      <div className="big-avatar">🦉</div>
      <h2>{name}</h2>
      <p className="sub">Level {USER.level} · {progress.points.toLocaleString("id-ID")} XP</p>
      <p className="sub">{progress.games} kuis selesai · rekor {progress.best.toLocaleString("id-ID")} XP</p>
      <h3>Lencana</h3>
      <div className="badges">
        {BADGES.map((b, i) => <span key={i} className="badge">{b}</span>)}
      </div>
    </div>
  </>
  );
};

interface DashboardProps {
  /** Tab yang dibuka pertama kali */
  initialTab?: Tab;
  /** Kembali ke halaman menu utama */
  onBackToMenu?: () => void;
}

const Dashboard: FC<DashboardProps> = ({ initialTab = "beranda", onBackToMenu }) => {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [quizTopic, setQuizTopic] = useState<string | null>(null);
  const [quizKey, setQuizKey] = useState(0);
  const [progress, setProgress] = useState<PlayerProgress>(loadPlayerProgress);
  const { name } = useContext(SettingsContext);

  useEffect(() => savePlayerProgress(progress), [progress]);

  const recordQuiz = (run: QuizRun) => {
    setProgress((current) => ({
      points: current.points + run.points,
      games: current.games + 1,
      best: Math.max(current.best, run.points),
      runs: [run, ...current.runs].slice(0, 50),
    }));
  };

  const deleteQuizRun = (runToDelete: QuizRun) => {
    setProgress((current) => {
      const runs = current.runs.filter((run) => run !== runToDelete);
      return {
        points: runs.reduce((total, run) => total + run.points, 0),
        games: runs.length,
        best: runs.reduce((best, run) => Math.max(best, run.points), 0),
        runs,
      };
    });
  };

  // buka tab kuis; kalau ada id topik, langsung mulai main
  const playQuiz = (id?: string) => {
    setQuizTopic(id ?? null);
    setQuizKey((k) => k + 1);
    setTab("kuis");
  };

  const go = (t: Tab) => (t === "kuis" ? playQuiz() : setTab(t));

  return (
    <div className={`app ${tab === "beranda" ? "home-mode" : ""}`}>
      <aside className="sidebar">
        <div className="brand"><span className="logo">D</span><div><b>DOLAN PTI</b><small>Belajar jadi seru</small></div></div>
        <nav>
          {NAV.map((n) => (
            <button key={n.id} className={tab === n.id ? "active" : ""} onClick={() => go(n.id)}>
              <span>{n.icon}</span>{n.label}
            </button>
          ))}
        </nav>
        {onBackToMenu && (
          <button className="menu-back" onClick={onBackToMenu}>🏠 Menu Utama</button>
        )}
        <div className="side-card">💡 <b>Tips</b><p>Jawab cepat untuk mendapat poin lebih banyak di setiap soal!</p></div>
      </aside>

      <header className="topbar">
        <div className="brand"><span className="logo">D</span><b>DOLAN PTI</b></div>
        <div className="chips">{onBackToMenu && <button className="chip" onClick={onBackToMenu} aria-label="Menu Utama">🏠</button>}<span className="chip">🔥 {USER.streak}</span><span className="chip">⭐ {progress.points.toLocaleString("id-ID")}</span></div>
      </header>

      <main className={`main ${tab === "beranda" ? "home-main" : ""} ${tab === "kuis" ? "quiz-main" : ""}`}>
        {tab === "beranda" && <Beranda onPlay={() => playQuiz()} onNavigate={go} onBackToMenu={onBackToMenu} />}
        {tab === "kuis" && <Kuis key={quizKey} initialTopic={quizTopic} onComplete={recordQuiz} />}
        {tab === "peringkat" && <Peringkat progress={progress} onDeleteRun={deleteQuizRun} />}
        {tab === "profil" && <Profil progress={progress} />}
      </main>

      <nav className="bottomnav">
        {NAV.map((n) => (
          <button key={n.id} className={tab === n.id ? "active" : ""} onClick={() => go(n.id)}>
            <span>{n.icon}</span><small>{n.label}</small>
          </button>
        ))}
      </nav>
    </div>
  );
};

export default Dashboard;

