import { useCallback, useContext, useEffect, useRef, useState, type ChangeEvent, type CSSProperties, type FC, type FormEvent } from "react";
import { SettingsContext } from "../settings";
import { sfx } from "../sound";
import { loadQuizProgress, recordQuizResult, removeQuizRun, type QuizProgress } from "../quizProgress";
import "./Dashboard.css";
import DolanArena from "./DolanArena";
import BackendPractice from "./BackendPractice";
import { clearStudentSession, DolanApiError, fetchMobileHome, fetchMobileRanking, loadStudentSession, saveStudentSession, type MobileHome, type MobileRanking, type StudentSession } from "../services/dolanApi";

const PROFILE_PHOTO_KEY = "dolan-pti-profile-photo";

const loadProfilePhoto = () => {
  try {
    return localStorage.getItem(PROFILE_PHOTO_KEY) ?? "";
  } catch {
    return "";
  }
};

type Tab = "beranda" | "kuis" | "peringkat" | "profil";
type PracticeCategory = "Semua" | "Pengenalan" | "Bentuk & warna";

interface Topic {
  id: string;
  title: string;
  emoji: string;
  color: string;
}

interface Question {
  q: string;
  options: string[];
  answer: number;
  explain: string;
  visual?: string;
}

interface CropSource {
  url: string;
  width: number;
  height: number;
}

const TOPICS: Topic[] = [
  { id: "gambar", title: "Tebak Gambar", emoji: "🖼️", color: "#3b82f6" },
  { id: "huruf", title: "Tebak Huruf", emoji: "🔤", color: "#8b5cf6" },
  { id: "bentuk", title: "Tebak Bentuk", emoji: "🔷", color: "#06b6d4" },
  { id: "warna", title: "Tebak Warna", emoji: "🎨", color: "#ec4899" },
  { id: "cocok", title: "Cocokkan Bentuk", emoji: "🧩", color: "#f59e0b" },
  { id: "benda", title: "Tebak Benda", emoji: "🔎", color: "#10b981" },
];

const QUIZ: Record<string, Question[]> = {
  gambar: [
    { q: "Gambar apakah ini?", visual: "🍉", options: ["Semangka", "Apel", "Jeruk", "Mangga"], answer: 0, explain: "Betul, ini semangka. Kulitnya hijau dan bagian dalamnya merah." },
    { q: "Hewan apakah yang suka melompat dan punya kantong?", visual: "🦘", options: ["Kelinci", "Kanguru", "Kucing", "Kuda"], answer: 1, explain: "Kanguru dikenal suka melompat dan memiliki kantong untuk anaknya." },
    { q: "Benda apakah yang dipakai saat hujan?", visual: "☂️", options: ["Kacamata", "Payung", "Topi pesta", "Kipas"], answer: 1, explain: "Payung membantu kita tetap terlindung dari hujan." },
    { q: "Buah apakah yang bentuknya kuning dan panjang?", visual: "🍌", options: ["Pisang", "Anggur", "Stroberi", "Kelapa"], answer: 0, explain: "Pisang biasanya berwarna kuning dan bentuknya memanjang." },
  ],
  huruf: [
    { q: "Huruf awal dari nama gambar ini adalah ...", visual: "🍎", options: ["A", "B", "C", "D"], answer: 0, explain: "Apel dimulai dengan huruf A." },
    { q: "Huruf apa yang hilang? A, B, __, D", visual: "?", options: ["E", "C", "F", "G"], answer: 1, explain: "Urutan hurufnya A, B, C, D. Huruf yang hilang adalah C." },
    { q: "Kata 'BOLA' dimulai dengan huruf ...", visual: "⚽", options: ["B", "O", "L", "A"], answer: 0, explain: "Huruf pertama pada kata BOLA adalah B." },
    { q: "Pilih huruf yang sama dengan contoh!", visual: "M", options: ["N", "W", "M", "V"], answer: 2, explain: "Huruf yang sama dengan contoh adalah M." },
  ],
  bentuk: [
    { q: "Bentuk apakah yang punya tiga sisi?", visual: "🔺", options: ["⚪ Lingkaran", "🔺 Segitiga", "🟦 Persegi", "🥚 Oval"], answer: 1, explain: "Segitiga memiliki tiga sisi dan tiga sudut." },
    { q: "Bentuk apakah yang bundar tanpa sudut?", visual: "🟠", options: ["🟦 Persegi", "🔺 Segitiga", "⚪ Lingkaran", "▭ Persegi panjang"], answer: 2, explain: "Lingkaran bundar dan tidak memiliki sudut." },
    { q: "Bentuk apakah yang memiliki empat sisi sama panjang?", visual: "🟦", options: ["🔺 Segitiga", "🟦 Persegi", "⚪ Lingkaran", "⭐ Bintang"], answer: 1, explain: "Persegi mempunyai empat sisi yang sama panjang." },
    { q: "Atap rumah biasanya mirip bentuk ...", visual: "🏠", options: ["🔺 Segitiga", "⚪ Lingkaran", "🥚 Oval", "💜 Hati"], answer: 0, explain: "Banyak atap rumah tampak seperti segitiga." },
  ],
  warna: [
    { q: "Apa nama warna benda ini?", visual: "🟥", options: ["Merah", "Biru", "Kuning", "Hijau"], answer: 0, explain: "Warna pada gambar adalah merah." },
    { q: "Pilih warna langit cerah!", visual: "☀️", options: ["Ungu", "Biru", "Cokelat", "Abu-abu"], answer: 1, explain: "Langit cerah biasanya tampak biru." },
    { q: "Daun segar biasanya berwarna ...", visual: "🍃", options: ["Hijau", "Merah muda", "Hitam", "Jingga"], answer: 0, explain: "Daun segar umumnya berwarna hijau." },
    { q: "Warna matahari pada gambar ini adalah ...", visual: "🟡", options: ["Biru", "Ungu", "Kuning", "Cokelat"], answer: 2, explain: "Matahari sering digambarkan berwarna kuning." },
  ],
  cocok: [
    { q: "Cari bentuk yang sama dengan contoh!", visual: "🔺", options: ["🔵 Lingkaran", "🔺 Segitiga", "🟦 Persegi", "⭐ Bintang"], answer: 1, explain: "Pasangan yang sama adalah segitiga." },
    { q: "Pasangkan bentuk ini dengan bentuk yang sama!", visual: "🟦", options: ["🟩 Persegi", "🔴 Lingkaran", "🔶 Belah ketupat", "🔺 Segitiga"], answer: 0, explain: "Keduanya berbentuk persegi, walaupun warnanya berbeda." },
    { q: "Bentuk mana yang sama dengan contoh?", visual: "⚪", options: ["⬜ Persegi", "⚪ Lingkaran", "🔻 Segitiga", "⭐ Bintang"], answer: 1, explain: "Contoh dan jawabannya sama-sama berbentuk lingkaran." },
    { q: "Temukan pasangan bentuk yang serupa!", visual: "🔶", options: ["🟠 Lingkaran", "🔷 Belah ketupat", "🟥 Persegi", "🔺 Segitiga"], answer: 1, explain: "Keduanya berbentuk belah ketupat." },
  ],
  benda: [
    { q: "Benda apakah yang menunjukkan waktu?", visual: "🕰️", options: ["Jam", "Piring", "Bantal", "Sapu"], answer: 0, explain: "Jam membantu kita mengetahui waktu." },
    { q: "Benda apakah yang dipakai untuk menulis di buku?", visual: "✏️", options: ["Sendok", "Pensil", "Bola", "Sisir"], answer: 1, explain: "Pensil digunakan untuk menulis atau menggambar." },
    { q: "Benda apakah yang membantu kita menelepon keluarga?", visual: "📱", options: ["Telepon", "Sepatu", "Gelas", "Payung"], answer: 0, explain: "Telepon dapat digunakan untuk menghubungi keluarga." },
    { q: "Benda apakah yang digunakan untuk membawa buku ke sekolah?", visual: "🎒", options: ["Koper", "Tas sekolah", "Panci", "Bantal"], answer: 1, explain: "Tas sekolah digunakan untuk membawa buku dan alat belajar." },
  ],
};

const COLOR_SWATCH: Record<string, string> = {
  Merah: "#ef4444",
  Biru: "#3b82f6",
  Kuning: "#facc15",
  Hijau: "#22c55e",
  Ungu: "#8b5cf6",
  Cokelat: "#9a5b32",
  "Abu-abu": "#94a3b8",
  "Merah muda": "#f472b6",
  Jingga: "#f97316",
  Hitam: "#1e293b",
};

const NAV: { id: Tab; label: string; icon: string }[] = [
  { id: "beranda", label: "Beranda", icon: "🏠" },
  { id: "kuis", label: "Latihan", icon: "🎮" },
  { id: "peringkat", label: "Peringkat", icon: "🏆" },
  { id: "profil", label: "Profil", icon: "🙂" },
];

const NavIcon: FC<{ id: Tab }> = ({ id }) => (
  <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {id === "beranda" && <><path d="m3.5 10 8.5-7 8.5 7" /><path d="M5.5 9v11h5v-6h3v6h5V9" /></>}
    {id === "kuis" && <><path d="M5 6h14M5 12h14M5 18h14" /><path d="M2.5 6h.01M2.5 12h.01M2.5 18h.01" strokeWidth="2.5" /></>}
    {id === "peringkat" && <><path d="M8 4h8v4a4 4 0 0 1-8 0V4Z" /><path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 12v5m-4 3h8m-7-3h6" /></>}
    {id === "profil" && <><circle cx="12" cy="7.5" r="3.5" /><path d="M4.5 21v-1.5a7.5 7.5 0 0 1 15 0V21" /></>}
  </svg>
);

/* ===================== KUIS GAME EDUKASI ===================== */
const Kuis: FC<{
  initialTopic: string | null;
  progress: QuizProgress;
  studentSession: StudentSession | null;
  onOpenBackendPractice: () => void;
  onConnectStudent: () => void;
  onQuizComplete: (topicId: string, score: number, correct: number, total: number, playerName: string) => void;
}> = ({ initialTopic, progress, studentSession, onOpenBackendPractice, onConnectStudent, onQuizComplete }) => {
  const { name: defaultPlayerName, timePerQuestion: TIME_PER_QUESTION } = useContext(SettingsContext);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState(defaultPlayerName);
  const [nameError, setNameError] = useState("");
  const [category, setCategory] = useState<PracticeCategory>("Semua");
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [left, setLeft] = useState(TIME_PER_QUESTION);
  const [done, setDone] = useState(false);
  const [newBadge, setNewBadge] = useState(false);

  const questions = topicId ? QUIZ[topicId] : [];
  const topic = TOPICS.find((t) => t.id === topicId);
  const initialTopicData = TOPICS.find((t) => t.id === initialTopic);
  const answered = picked !== null || left <= 0;

  // hitung mundur waktu menjawab
  useEffect(() => {
    if (!topicId || done || answered) return;
    const t = window.setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => window.clearTimeout(t);
  }, [topicId, done, answered, left]);

  useEffect(() => {
    if (topicId && !done && left === 0 && picked === null) sfx.wrong();
  }, [topicId, done, left, picked]);

  const start = (id: string) => {
    const trimmedName = playerName.trim();
    if (!trimmedName) {
      setNameError("Isi nama pemain sebelum memulai kuis.");
      return;
    }
    setPlayerName(trimmedName.slice(0, 24));
    setNameError("");
    sfx.quizStart();
    setTopicId(id);
    setIdx(0);
    setPicked(null);
    setScore(0);
    setCorrect(0);
    setLeft(TIME_PER_QUESTION);
    setDone(false);
    setNewBadge(false);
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
      sfx.quizComplete();
      if (topicId) {
        setNewBadge(!progress.completedTopics.includes(topicId));
        onQuizComplete(topicId, score, correct, questions.length, playerName.trim().slice(0, 24));
      }
      setDone(true);
    } else {
      setIdx((n) => n + 1);
      setPicked(null);
      setLeft(TIME_PER_QUESTION);
    }
  };

  /* --- Menu pilih topik --- */
  if (!topicId || !topic) {
    const categories: PracticeCategory[] = ["Semua", "Pengenalan", "Bentuk & warna"];
    const filteredTopics = TOPICS.filter((item) => category === "Semua" ||
      (category === "Pengenalan" && ["gambar", "huruf", "benda"].includes(item.id)) ||
      (category === "Bentuk & warna" && ["bentuk", "warna", "cocok"].includes(item.id)));
    const resumeTopic = TOPICS.find((item) => item.id === (initialTopic ?? progress.runs.find((run) => run.topicId !== "arena")?.topicId)) ?? TOPICS[0];
    const hasPlayed = progress.runs.some((run) => run.topicId === resumeTopic.id);
    return (
      <section className="practice-menu-home">
        <div className="practice-page-heading"><h1>Latihan</h1><p>Belajar mandiri dengan permainan singkat. Progres tersimpan di perangkat ini.</p></div>
        <label className="quiz-name-field">
          <span>Nama pemain untuk peringkat</span>
          <input value={playerName} maxLength={24} placeholder="Masukkan nama pemain" aria-invalid={!!nameError} onChange={(event) => { setPlayerName(event.target.value); if (event.target.value.trim()) setNameError(""); }} />
          {nameError && <small role="alert">{nameError}</small>}
        </label>
        <section className="backend-practice-entry"><div><b>Latihan dari kelas</b><small>{studentSession ? `Akun ${studentSession.siswa.nama} · materi dari guru` : "Hubungkan akun siswa untuk memuat kuis dari guru"}</small></div><button type="button" onClick={studentSession ? onOpenBackendPractice : onConnectStudent}>{studentSession ? "Lihat kuis" : "Hubungkan"} →</button></section>
        <div className="practice-filters" aria-label="Filter kategori latihan">{categories.map((item) => <button key={item} className={category === item ? "selected" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>
        <article className="practice-resume"><small>{hasPlayed ? "Lanjutkan latihan terakhir" : "Mulai latihan pilihan"}</small><h2>{resumeTopic.title} · Latihan mandiri</h2>
          <div className="resume-progress"><i style={{ background: hasPlayed ? "linear-gradient(to right,#fff 100%,rgba(255,255,255,.3) 100%)" : "linear-gradient(to right,#fff 0%,rgba(255,255,255,.3) 0%)" }} /><span>{hasPlayed ? `${QUIZ[resumeTopic.id].length}/${QUIZ[resumeTopic.id].length}` : `0/${QUIZ[resumeTopic.id].length}`}</span></div>
          <button onClick={() => start(resumeTopic.id)}>{initialTopicData ? `Mulai ${initialTopicData.title}` : hasPlayed ? "Lanjutkan" : "Mulai latihan"}</button>
        </article>
        <div className="practice-list-heading"><h2>Semua latihan</h2><span>{filteredTopics.length} topik</span></div>
        <div className="practice-topic-list">{filteredTopics.map((item) => {
          const hasRun = progress.runs.some((run) => run.topicId === item.id);
          const complete = progress.completedTopics.includes(item.id);
          return <button className="practice-topic-row" key={item.id} onClick={() => start(item.id)}>
            <span className="practice-topic-symbol" style={{ "--topic-color": item.color } as CSSProperties}>{item.emoji}</span>
            <span className="practice-topic-copy"><b>{item.title}</b><small>{QUIZ[item.id].length} soal · {hasRun ? `rekor ${progress.bestScores[item.id] ?? 0} poin` : `${TIME_PER_QUESTION} detik per soal`}</small></span>
            <span className={`practice-status ${complete ? "complete" : ""}`}>{complete ? "Selesai" : hasRun ? "Lanjut" : "Baru"}</span>
          </button>;
        })}</div>
      </section>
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
        {newBadge && <div className="badge-earned-banner"><span>{topic.emoji}</span><div><b>Lencana baru terbuka!</b><small>{topic.title}</small></div></div>}
        <div className="result-stats">
          <div><b>{correct}/{questions.length}</b><small>Benar</small></div>
          <div><b>+{score}</b><small>Poin Kuis</small></div>
        </div>
        <p className="result-player-name">Hasil ini dicatat atas nama <b>{playerName}</b> di peringkat.</p>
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
    <div className="quiz playing">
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

        {q.visual && <div className={`challenge-visual ${topicId === "warna" ? "color-visual" : ""}`} aria-label={`Petunjuk: ${q.visual}`}>{q.visual}</div>}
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
              <button key={i} className={`option ${state} ${topicId === "warna" ? "color-option" : ""} ${topicId === "cocok" ? "shape-option" : ""}`} onClick={() => pick(i)} disabled={answered}>
                {topicId === "warna" ? <span className="color-swatch" style={{ backgroundColor: COLOR_SWATCH[opt] ?? "#cbd5e1" }} /> : <span className="letter">{String.fromCharCode(65 + i)}</span>}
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
  onArena: () => void;
  onPlay: (topicId?: string) => void;
  onNavigate: (tab: Tab) => void;
  progress: QuizProgress;
  photo: string;
  mobileHome: MobileHome | null;
  onJoinRoom: (code: string) => void;
  onBackToMenu?: () => void;
}> = ({ onArena, onPlay, onNavigate, progress, photo, mobileHome, onJoinRoom }) => {
  const { name } = useContext(SettingsContext);
  const [now] = useState(() => Date.now());
  const level = Math.floor(progress.points / 500) + 1;
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const playerRuns = progress.runs.filter((run) => run.playerName.toLocaleLowerCase() === name.trim().toLocaleLowerCase());
  const recentRuns = playerRuns.filter((run) => run.completedAt >= weekAgo);
  const weeklyPoints = recentRuns.reduce((sum, run) => sum + run.points, 0);
  const answered = playerRuns.reduce((sum, run) => sum + run.total, 0);
  const correct = playerRuns.reduce((sum, run) => sum + run.correct, 0);
  const accuracy = answered ? Math.round((correct / answered) * 100) : 0;
  const standings = Object.entries(progress.runs.reduce<Record<string, number>>((scores, run) => {
    const key = run.playerName.trim().toLocaleLowerCase();
    scores[key] = (scores[key] ?? 0) + run.points;
    return scores;
  }, {})).sort((a, b) => b[1] - a[1]);
  const rank = standings.findIndex(([player]) => player === name.trim().toLocaleLowerCase());
  return <section className="home-dashboard" aria-label="Beranda Dolan PTI">
    <header className="home-welcome">
      <button className="home-avatar" onClick={() => onNavigate("profil")} aria-label="Buka profil pengguna">
        {photo ? <img className="profile-photo-image" src={photo} alt="" /> : name.trim().slice(0, 2).toUpperCase() || "🦉"}
      </button>
      <div className="home-greeting"><small>DOLAN PTI · RUANG BELAJAR</small><h1>Hai, {name}</h1><p>Level {level} · {progress.points.toLocaleString("id-ID")} poin</p></div>
      <span className="home-notification" aria-hidden="true">🔔<i /></span>
    </header>
    <article className="class-challenge">
      <p className="challenge-status"><i /> Tantangan belajar untukmu</p><h2>Speed Clash<br />Matematika · Bab 3</h2>
      <p className="challenge-caption">Mode simulasi kelas · latihan cepat</p><button className="challenge-button" onClick={onArena}>Gabung sekarang <span>→</span></button>
    </article>
    <button className="room-prompt" type="button" onClick={onArena} aria-label="Masukkan kode room">
      <span className="room-icon">⌗</span><span><b>Punya kode room?</b><small>Masukkan kode atau pindai QR dari smartboard</small></span><span className="room-arrow" aria-hidden="true">→</span>
    </button>
    {mobileHome && <section className="backend-home-panel"><header><div><b>Ruang kelas · {mobileHome.siswa.kelas}</b><small>{mobileHome.statistik.sesiDiikuti} sesi diikuti · akurasi {mobileHome.statistik.akurasi}%</small></div><span>LIVE API</span></header>{mobileHome.sesiBerlangsung.length ? mobileHome.sesiBerlangsung.map((session) => <article key={session.id}><div><b>{session.nama}</b><small>{session.kuisJudul} · Room {session.kodeRoom}</small></div><button onClick={() => onJoinRoom(session.kodeRoom)}>Gabung</button></article>) : <p>Tidak ada sesi kelas yang sedang tersedia.</p>}</section>}
    <section className="home-stats" aria-label="Ringkasan progres">
      <article className="home-stat"><small>Poin minggu ini</small><b>{weeklyPoints.toLocaleString("id-ID")}</b><div className="stat-track"><i style={{ width: `${Math.min(weeklyPoints / 10, 100)}%` }} /></div><span>{recentRuns.length ? `${recentRuns.length} permainan` : "Mulai latihan hari ini"}</span></article>
      <article className="home-stat"><small>Peringkat kamu</small><b>{rank >= 0 ? `#${rank + 1}` : "—"}</b><div className="stat-track teal"><i style={{ width: rank >= 0 ? `${Math.max(20, 100 - rank * 12)}%` : "0%" }} /></div><span>{standings.length ? `dari ${standings.length} pemain` : "Mulai latihan untuk masuk"}</span></article>
      <article className="home-stat"><small>Akurasi</small><b>{accuracy}%</b><div className="stat-track navy"><i style={{ width: `${accuracy}%` }} /></div><span>{playerRuns.length ? `${playerRuns.length} latihan selesai` : "Belum ada latihan"}</span></article>
    </section>
    <section className="independent-practice">
      <div className="practice-heading"><h2>Latihan mandiri</h2><button onClick={() => onNavigate("kuis")}>Semua</button></div>
      <div className="practice-list">{TOPICS.slice(0, 2).map((topic) => <article className="practice-card" key={topic.id}>
        <span className="practice-icon" style={{ "--topic-color": topic.color } as CSSProperties}>{topic.emoji}</span>
        <div className="practice-info"><b>{topic.title}</b><small>{QUIZ[topic.id].length} soal · {progress.completedTopics.includes(topic.id) ? "Lencana terbuka" : "Mulai belajar"}</small></div>
        <button onClick={() => onPlay(topic.id)}>Main</button>
      </article>)}</div>
    </section>
  </section>;
};
type RankingMode = "mandiri" | "tim";
const Peringkat: FC<{ progress: QuizProgress; initialMode: RankingMode; studentSession: StudentSession | null; onSessionExpired: () => void; onDeleteRun: (id: string) => void }> = ({ progress, initialMode, studentSession, onSessionExpired, onDeleteRun }) => {
  const [mode, setMode] = useState<RankingMode>(initialMode);
  const [period, setPeriod] = useState<"minggu" | "bulan">("minggu");
  const [serverRanking, setServerRanking] = useState<MobileRanking | null>(null);
  const [serverError, setServerError] = useState("");
  const [serverLoaded, setServerLoaded] = useState(false);
  const [serverView, setServerView] = useState<"siswa" | "tim">("siswa");
  const { name } = useContext(SettingsContext);
  useEffect(() => {
    if (!studentSession) return;
    let active = true;
    fetchMobileRanking(studentSession.token, period).then((data) => {
      if (active) { setServerRanking(data); setServerError(""); }
    }).catch((cause: unknown) => {
      const message = cause instanceof DolanApiError ? cause.message : "Peringkat server gagal dimuat.";
      if (active) { setServerError(message); setServerRanking(null); }
      if (active && cause instanceof DolanApiError && cause.status === 401) onSessionExpired();
    }).finally(() => { if (active) setServerLoaded(true); });
    return () => { active = false; };
  }, [studentSession, period, onSessionExpired]);
  const now = new Date();
  const cutoffDate = period === "minggu" ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)) : new Date(now.getFullYear(), now.getMonth(), 1);
  const modeRuns = progress.runs.filter((run) => (run.topicId === "arena" ? "tim" : "mandiri") === mode && run.completedAt >= cutoffDate.getTime());
  const standings = Object.values(modeRuns.reduce<Record<string, { playerName: string; points: number; games: number }>>((grouped, run) => {
    const key = run.playerName.trim().toLocaleLowerCase();
    const entry = grouped[key] ?? { playerName: run.playerName, points: 0, games: 0 };
    entry.points += run.points; entry.games += 1;
    grouped[key] = entry; return grouped;
  }, {})).sort((a, b) => b.points - a.points || b.games - a.games || a.playerName.localeCompare(b.playerName));
  const currentName = name.trim().toLocaleLowerCase();
  const myRank = standings.findIndex((entry) => entry.playerName.trim().toLocaleLowerCase() === currentName);
  const podium = [standings[1], standings[0], standings[2]];
  const modeLabel = mode === "tim" ? "Arena tim" : "Latihan mandiri";
  const initials = (playerName: string) => playerName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return (
    <section className="leaderboard-page">
      <header className="leaderboard-title"><h1>Peringkat</h1><small>{mode === "tim" ? "ARENA" : "LATIHAN"}</small></header>
      <div className="leaderboard-switch" role="tablist" aria-label="Jenis peringkat">
        <button role="tab" aria-selected={mode === "mandiri"} className={mode === "mandiri" ? "selected" : ""} onClick={() => setMode("mandiri")}>Mandiri</button>
        <button role="tab" aria-selected={mode === "tim"} className={mode === "tim" ? "selected" : ""} onClick={() => setMode("tim")}>Tim</button>
      </div>
      <p className="leaderboard-caption">{mode === "tim" ? "Hasil dari permainan Dolan PTI Arena." : "Hasil dari permainan latihan mandiri."} Skor tersimpan di perangkat ini.</p>
      <div className="leaderboard-period" aria-label="Periode peringkat">
        <button className={period === "minggu" ? "selected" : ""} onClick={() => { setServerLoaded(false); setPeriod("minggu"); }}>Minggu ini</button><button className={period === "bulan" ? "selected" : ""} onClick={() => { setServerLoaded(false); setPeriod("bulan"); }}>Bulan ini</button>
      </div>
      {studentSession && <section className="server-leaderboard" aria-label="Peringkat kelas dari server">
        <header><div><h2>Peringkat kelas</h2><small>Data tersinkron dari backend DOLAN</small></div><span className="server-badge">SERVER</span></header>
        <div className="server-rank-tabs"><button className={serverView === "siswa" ? "selected" : ""} onClick={() => setServerView("siswa")}>Siswa</button><button className={serverView === "tim" ? "selected" : ""} onClick={() => setServerView("tim")}>Tim</button></div>
        {serverError ? <p className="server-rank-message error">{serverError}</p> : !serverLoaded ? <p className="server-rank-message">Memuat peringkat kelas...</p> : serverView === "siswa" ? <ol className="server-rank-list">{serverRanking?.siswa.map((entry) => <li className={entry.saya ? "is-me" : ""} key={entry.id}><b>#{entry.peringkat}</b><span>{entry.nama}<small>{entry.tim ? `Tim ${entry.tim}` : "Siswa"}</small></span><strong>{entry.poin} poin</strong></li>)}</ol> : <ol className="server-rank-list">{serverRanking?.tim.map((entry) => <li key={entry.tim}><b>#{entry.peringkat}</b><span>Tim {entry.tim}<small>{entry.jumlahSiswa} siswa</small></span><strong>{entry.poin} poin</strong></li>)}</ol>}
      </section>}
      {standings.length ? <>
        <div className="leaderboard-podium">{podium.map((entry, index) => {
          if (!entry) return <div className="podium-slot-empty" key={`empty-${index}`} />;
          const place = standings.indexOf(entry) + 1;
          const isMe = entry.playerName.trim().toLocaleLowerCase() === currentName;
          return <article className={`podium-player place-${place} ${isMe ? "is-me" : ""}`} key={entry.playerName}>
            <span className="podium-avatar">{initials(entry.playerName)}</span><b>{isMe ? `${entry.playerName} (kamu)` : entry.playerName}</b><small>{entry.points.toLocaleString("id-ID")} poin</small><div className="podium-block"><strong>{place}</strong></div>
          </article>;
        })}</div>
        {standings.length > 3 && <ol className="leaderboard-list" start={4}>{standings.slice(3, 12).map((entry, index) => {
          const isMe = entry.playerName.trim().toLocaleLowerCase() === currentName;
          return <li className={isMe ? "is-me" : ""} key={entry.playerName}><span className="leaderboard-list-place">{index + 4}</span><span className="leaderboard-list-avatar">{initials(entry.playerName)}</span><b>{entry.playerName}{isMe && <small> · kamu</small>}</b><span className="leaderboard-games">{entry.games} game</span><strong>{entry.points.toLocaleString("id-ID")}</strong></li>;
        })}</ol>}
        {myRank >= 0 && <div className="leaderboard-you"><b>#{myRank + 1}</b><span>{myRank === 0 ? "Kamu berada di posisi pertama" : `Selisih ${standings[0].points - standings[myRank].points} poin dari posisi #1`}</span><strong>{standings[myRank].points.toLocaleString("id-ID")}</strong></div>}
      </> : <div className="rank-empty"><span>🏁</span><b>Belum ada hasil {modeLabel.toLowerCase()}</b><p>{mode === "tim" ? "Selesaikan permainan di Dolan PTI Arena untuk mengisi peringkat tim." : "Selesaikan latihan mandiri untuk mengisi peringkat ini."}</p></div>}
      {modeRuns.length > 0 && <section className="leaderboard-history"><h2>Hasil terbaru</h2>{[...modeRuns].sort((a, b) => b.completedAt - a.completedAt).slice(0, 8).map((run) => {
        const topic = TOPICS.find((item) => item.id === run.topicId);
        const date = new Date(run.completedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
        return <article key={run.id}><span>{run.topicId === "arena" ? "⚡" : topic?.emoji ?? "🎮"}</span><b>{run.playerName}<small>{run.topicId === "arena" ? "Dolan PTI Arena" : topic?.title ?? "Latihan"} · {date}</small></b><strong>+{run.points}</strong><button onClick={() => onDeleteRun(run.id)} aria-label={`Hapus hasil ${run.playerName}`}>Hapus</button></article>;
      })}</section>}
    </section>
  );
};

const ProfileCropDialog: FC<{
  source: CropSource;
  onCancel: () => void;
  onSave: (photo: string) => void;
}> = ({ source, onCancel, onSave }) => {
  const imageRef = useRef<HTMLImageElement>(null);
  const [zoom, setZoom] = useState(1);
  const [horizontal, setHorizontal] = useState(50);
  const [vertical, setVertical] = useState(50);
  const width = (source.width >= source.height ? 100 : source.width / source.height * 100) * zoom;
  const height = (source.height >= source.width ? 100 : source.height / source.width * 100) * zoom;
  const save = () => {
    const image = imageRef.current;
    if (!image?.complete || !image.naturalWidth || !image.naturalHeight) return;
    const size = 512;
    const scale = Math.max(size / image.naturalWidth, size / image.naturalHeight) * zoom;
    const cropWidth = image.naturalWidth * scale;
    const cropHeight = image.naturalHeight * scale;
    const offsetX = (size - cropWidth) * horizontal / 100;
    const offsetY = (size - cropHeight) * vertical / 100;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(image, offsetX, offsetY, cropWidth, cropHeight);
    onSave(canvas.toDataURL("image/jpeg", 0.88));
  };

  return <div className="profile-crop-backdrop" role="dialog" aria-modal="true" aria-labelledby="crop-title">
    <section className="profile-crop-dialog">
      <header className="profile-crop-heading"><div><p className="profile-crop-eyebrow">SESUAIKAN FOTO</p><h2 id="crop-title">Atur foto profil</h2></div><button type="button" className="profile-crop-close" onClick={onCancel} aria-label="Batalkan pemotongan foto">×</button></header>
      <p className="profile-crop-help">Geser pengaturan untuk memilih bagian gambar. Pratinjau ini akan digunakan di seluruh profil.</p>
      <div className="profile-crop-preview" aria-label="Pratinjau foto profil persegi">
        <img ref={imageRef} src={source.url} alt="Pratinjau crop foto profil" style={{ width: `${width}%`, height: `${height}%`, left: `${100 - width ? (100 - width) * horizontal / 100 : 0}%`, top: `${100 - height ? (100 - height) * vertical / 100 : 0}%` }} />
        <span className="profile-crop-frame" aria-hidden="true" />
      </div>
      <label className="crop-control"><span><b>Perbesar foto</b><output>{zoom.toFixed(1)}×</output></span><input type="range" min="1" max="3" step="0.05" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label>
      <label className="crop-control"><span><b>Posisi horizontal</b><output>{Math.round(horizontal)}%</output></span><input type="range" min="0" max="100" value={horizontal} onChange={(event) => setHorizontal(Number(event.target.value))} /></label>
      <label className="crop-control"><span><b>Posisi vertikal</b><output>{Math.round(vertical)}%</output></span><input type="range" min="0" max="100" value={vertical} onChange={(event) => setVertical(Number(event.target.value))} /></label>
      <div className="profile-crop-actions"><button type="button" className="profile-crop-cancel" onClick={onCancel}>Batal</button><button type="button" className="profile-crop-save" onClick={save}>Simpan foto</button></div>
    </section>
  </div>;
};

const Profil: FC<{
  progress: QuizProgress;
  photo: string;
  photoMessage: string;
  cropSource: CropSource | null;
  studentSession: StudentSession | null;
  onStudentSessionChange: (session: StudentSession | null) => void;
  onPhotoChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onCancelCrop: () => void;
  onSaveCrop: (photo: string) => void;
  onUpdateName: (name: string) => void;
}> = ({ progress, photo, photoMessage, cropSource, studentSession, onStudentSessionChange, onPhotoChange, onCancelCrop, onSaveCrop, onUpdateName }) => {
  const { name } = useContext(SettingsContext);
  const level = Math.floor(progress.points / 500) + 1;
  const photoInput = useRef<HTMLInputElement>(null);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(name);
  const [nameError, setNameError] = useState("");

  const saveName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = draftName.trim();
    if (!trimmedName) {
      setNameError("Nama profil tidak boleh kosong. Masukkan nama terlebih dahulu.");
      return;
    }
    onUpdateName(trimmedName);
    setDraftName(trimmedName);
    setNameError("");
    setEditingName(false);
  };

  return (
  <>
    <h1 className="page-title">Profil</h1>
    <div className="card profile">
      <input ref={photoInput} className="profile-photo-input" type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" onChange={onPhotoChange} aria-label="Pilih foto profil" />
      <button type="button" className="big-avatar" onClick={() => photoInput.current?.click()} aria-label="Ganti foto profil">
        {photo ? <img className="profile-photo-image" src={photo} alt="Foto profil" /> : "🦉"}
      </button>
      <button type="button" className="profile-photo-button" onClick={() => photoInput.current?.click()}>Ganti Foto</button>
      {photoMessage && <p className="profile-photo-message" role="status">{photoMessage}</p>}
      {editingName ? (
        <form className="profile-name-form" onSubmit={saveName}>
          <label htmlFor="profile-name">Nama profil</label>
          <input id="profile-name" value={draftName} maxLength={16} autoFocus aria-invalid={!!nameError} aria-describedby={nameError ? "profile-name-error" : undefined} onChange={(event) => { setDraftName(event.target.value); if (event.target.value.trim()) setNameError(""); }} />
          {nameError && <small id="profile-name-error" role="alert">{nameError}</small>}
          <div><button type="submit" className="profile-photo-button">Simpan</button><button type="button" className="profile-edit-cancel" onClick={() => { setEditingName(false); setDraftName(name); setNameError(""); }}>Batal</button></div>
        </form>
      ) : <><h2>Hai, {name}!</h2><button type="button" className="profile-photo-button" onClick={() => { setDraftName(name); setEditingName(true); }}>Edit Profil</button></>}
      <p className="sub">Level {level} · {progress.points.toLocaleString("id-ID")} Poin Kuis</p>
      <div className="profile-quiz-stats">
        <div><b>{progress.completedQuizzes}</b><small>Kuis selesai</small></div>
        <div><b>{progress.correctAnswers}</b><small>Jawaban benar</small></div>
      </div>
      <section className="profile-backend-status">
        <div><b>Akun DOLAN</b><small>{studentSession ? `${studentSession.siswa.nama} · ${studentSession.siswa.kelas} · Tim ${studentSession.siswa.tim ?? "—"}` : "Belum terhubung ke backend kelas"}</small></div>
        {studentSession ? <button type="button" onClick={() => { clearStudentSession(); onStudentSessionChange(null); }}>Keluar</button> : <small>Hubungkan saat masuk ke room Arena</small>}
      </section>
      <h3>Lencana Kuis ({progress.completedTopics.length}/{TOPICS.length})</h3>
      <div className="badges">
        {TOPICS.map((topic) => {
          const unlocked = progress.completedTopics.includes(topic.id);
          return <div key={topic.id} className={`badge ${unlocked ? "unlocked" : "locked"}`} title={unlocked ? `${topic.title} terbuka` : `${topic.title} belum terbuka`}><span>{unlocked ? topic.emoji : "🔒"}</span><small>{topic.title}</small></div>;
        })}
      </div>
    </div>
    {cropSource && <ProfileCropDialog source={cropSource} onCancel={onCancelCrop} onSave={onSaveCrop} />}
  </>
  );
};

interface DashboardProps {
  /** Tab yang dibuka pertama kali */
  initialTab?: Tab;
  /** Kembali ke halaman menu utama */
  onBackToMenu?: () => void;
  /** Simpan nama pemain ke pengaturan aplikasi */
  onUpdateName: (name: string) => void;
}

const Dashboard: FC<DashboardProps> = ({ initialTab = "beranda", onBackToMenu, onUpdateName }) => {
  const { name: profileName } = useContext(SettingsContext);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [quizTopic, setQuizTopic] = useState<string | null>(null);
  const [quizKey, setQuizKey] = useState(0);
  const [progress, setProgress] = useState<QuizProgress>(loadQuizProgress);
  const [profilePhoto, setProfilePhoto] = useState(loadProfilePhoto);
  const [photoMessage, setPhotoMessage] = useState("");
  const [cropSource, setCropSource] = useState<CropSource | null>(null);
  const [arenaOpen, setArenaOpen] = useState(false);
  const [arenaChoiceOpen, setArenaChoiceOpen] = useState(false);
  const [arenaInitialCode, setArenaInitialCode] = useState("");
  const [rankingMode, setRankingMode] = useState<RankingMode>("mandiri");
  const [studentSession, setStudentSession] = useState<StudentSession | null>(loadStudentSession);
  const [mobileHome, setMobileHome] = useState<MobileHome | null>(null);
  const [backendPracticeOpen, setBackendPracticeOpen] = useState(false);

  useEffect(() => {
    if (!cropSource) return;
    return () => URL.revokeObjectURL(cropSource.url);
  }, [cropSource]);

  const handleProfilePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    const hasSupportedExtension = /\.(jpe?g|png)$/i.test(file.name);
    const hasSupportedMime = !file.type || file.type === "image/jpeg" || file.type === "image/png";
    if (!hasSupportedExtension || !hasSupportedMime) {
      setPhotoMessage("Format tidak didukung. Pilih gambar JPG, JPEG, atau PNG.");
      input.value = "";
      return;
    }

    const image = new Image();
    const objectUrl = URL.createObjectURL(file);
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setPhotoMessage("Gambar gagal dimuat. Coba pilih file JPG, JPEG, atau PNG yang lain.");
      input.value = "";
    };
    image.onload = () => {
      if (!image.naturalWidth || !image.naturalHeight) {
        URL.revokeObjectURL(objectUrl);
        setPhotoMessage("Ukuran gambar tidak dapat dibaca. Pilih gambar lain.");
        input.value = "";
        return;
      }
      setCropSource({ url: objectUrl, width: image.naturalWidth, height: image.naturalHeight });
      setPhotoMessage("");
      input.value = "";
    };
    image.src = objectUrl;
  };

  const saveProfilePhoto = (savedPhoto: string) => {
    try {
      localStorage.setItem(PROFILE_PHOTO_KEY, savedPhoto);
      setProfilePhoto(savedPhoto);
      setPhotoMessage("Foto profil berhasil diperbarui.");
    } catch {
      setPhotoMessage("Foto gagal disimpan. Coba gambar yang lebih kecil atau bersihkan ruang penyimpanan browser.");
    }
    setCropSource(null);
  };

  const updateStudentSession = useCallback((session: StudentSession | null) => {
    if (session) {
      try { saveStudentSession(session); } catch { /* token tetap aktif sampai tab ditutup */ }
    } else clearStudentSession();
    setStudentSession(session);
    if (!session) setMobileHome(null);
  }, []);
  const expireStudentSession = useCallback(() => updateStudentSession(null), [updateStudentSession]);

  useEffect(() => {
    if (!studentSession) return;
    let active = true;
    fetchMobileHome(studentSession.token).then((data) => { if (active) setMobileHome(data); }).catch((cause: unknown) => {
      if (active) setMobileHome(null);
      if (active && cause instanceof DolanApiError && cause.status === 401) expireStudentSession();
    });
    return () => { active = false; };
  }, [studentSession, expireStudentSession]);

  // buka tab kuis; kalau ada id topik, langsung mulai main
  const playQuiz = (id?: string) => {
    setQuizTopic(id ?? null);
    setQuizKey((k) => k + 1);
    setTab("kuis");
  };

  const go = (t: Tab) => {
    if (t === "kuis") { playQuiz(); return; }
    if (t === "peringkat") setRankingMode("mandiri");
    setTab(t);
  };
  const onQuizComplete = (topicId: string, score: number, correct: number, total: number, playerName: string) => {
    setProgress(recordQuizResult(topicId, score, correct, total, playerName));
  };
  const deleteQuizRun = (id: string) => setProgress(removeQuizRun(id));
  const openArena = (code = "") => { setArenaInitialCode(code); setArenaChoiceOpen(false); setArenaOpen(true); };
  const finishArena = (score: number, correct: number, total: number, playerName: string) => {
    setProgress(recordQuizResult("arena", score, correct, total, playerName));
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><span className="logo">D</span><div><b>DOLAN PTI</b><small>Belajar jadi seru</small></div></div>
        <nav>
          {NAV.map((n) => (
            <button key={n.id} className={tab === n.id ? "active" : ""} onClick={() => go(n.id)}>
              <span><NavIcon id={n.id} /></span>{n.label}
            </button>
          ))}
        </nav>
        {onBackToMenu && (
          <button className="menu-back" onClick={onBackToMenu}>🏠 Menu Utama</button>
        )}
        <div className="side-card">💡 <b>Tips</b><p>Selesaikan setiap jenis kuis untuk membuka lencana koleksi.</p></div>
      </aside>

      <header className="topbar">
        <div className="brand"><span className="logo">D</span><b>DOLAN PTI</b></div>
        <div className="chips">{onBackToMenu && <button className="chip" onClick={onBackToMenu} aria-label="Menu Utama">🏠</button>}<span className="chip">🧠 {progress.points.toLocaleString("id-ID")}</span><span className="chip">🏅 {progress.completedTopics.length}/6</span></div>
      </header>

      <main className={`main ${tab === "beranda" ? "home-main" : ""} ${tab === "kuis" ? "quiz-main" : ""}`}>
        {tab === "beranda" && <Beranda onArena={() => setArenaChoiceOpen(true)} onJoinRoom={(code) => openArena(code)} onPlay={playQuiz} onNavigate={go} progress={progress} photo={profilePhoto} mobileHome={mobileHome} />}
        {tab === "kuis" && <Kuis key={quizKey} initialTopic={quizTopic} progress={progress} studentSession={studentSession} onOpenBackendPractice={() => setBackendPracticeOpen(true)} onConnectStudent={() => openArena()} onQuizComplete={onQuizComplete} />}
        {tab === "peringkat" && <Peringkat progress={progress} initialMode={rankingMode} studentSession={studentSession} onSessionExpired={expireStudentSession} onDeleteRun={deleteQuizRun} />}
        {tab === "profil" && <Profil progress={progress} photo={profilePhoto} photoMessage={photoMessage} cropSource={cropSource} studentSession={studentSession} onStudentSessionChange={updateStudentSession} onPhotoChange={handleProfilePhotoChange} onCancelCrop={() => setCropSource(null)} onSaveCrop={saveProfilePhoto} onUpdateName={onUpdateName} />}
      </main>

      {arenaChoiceOpen && <div className="arena-choice-backdrop" role="dialog" aria-modal="true" aria-label="Pilih permainan">
        <div className="arena-choice-card"><button className="arena-choice-close" onClick={() => setArenaChoiceOpen(false)} aria-label="Tutup">✕</button><span className="arena-choice-icon">⚡</span><h2>Mau main yang mana?</h2><p>Masuk ke arena kelas atau berlatih sendiri.</p>
          <button className="arena-choice-primary" onClick={() => openArena("482913")}>Gabung sekarang</button>
          <button className="arena-choice-room" onClick={() => openArena("")}>Punya kode room?</button>
          <button className="arena-choice-solo" onClick={() => { setArenaChoiceOpen(false); playQuiz(); }}>Kuis mandiri</button>
        </div>
      </div>}
      {arenaOpen && <DolanArena initialName={studentSession?.siswa.nama ?? profileName} initialCode={arenaInitialCode} studentSession={studentSession} onStudentSessionChange={updateStudentSession} onExit={() => setArenaOpen(false)} onFinish={finishArena} />}
      {backendPracticeOpen && studentSession && <BackendPractice session={studentSession} onExit={() => setBackendPracticeOpen(false)} onSessionExpired={expireStudentSession} />}

      <nav className="bottomnav liquid-tabbar" aria-label="Navigasi utama">
        <span className="liquid-tab-indicator" aria-hidden="true" style={{ transform: `translateX(${Math.max(0, NAV.findIndex((item) => item.id === tab)) * 100}%)` }} />
        {NAV.map((n) => (
          <button key={n.id} type="button" className={tab === n.id ? "active" : ""} aria-current={tab === n.id ? "page" : undefined} onClick={() => go(n.id)}>
            <span><NavIcon id={n.id} /></span><small>{n.label}</small>
          </button>
        ))}
      </nav>
    </div>
  );
};

export default Dashboard;

