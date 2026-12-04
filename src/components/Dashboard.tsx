import { useContext, useEffect, useRef, useState, type ChangeEvent, type FC, type FormEvent } from "react";
import { SettingsContext } from "../settings";
import { sfx } from "../sound";
import { loadQuizProgress, recordQuizResult, removeQuizRun, type QuizProgress } from "../quizProgress";
import "./Dashboard.css";
import halamann3 from "../assets/halamann3.png";
import halamann3Mobile from "../assets/halamann3-mobile.png";

const PROFILE_PHOTO_KEY = "dolan-pti-profile-photo";

const loadProfilePhoto = () => {
  try {
    return localStorage.getItem(PROFILE_PHOTO_KEY) ?? "";
  } catch {
    return "";
  }
};

type Tab = "beranda" | "kuis" | "peringkat" | "profil";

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
  { id: "kuis", label: "Kuis", icon: "🎮" },
  { id: "peringkat", label: "Peringkat", icon: "🏆" },
  { id: "profil", label: "Profil", icon: "🙂" },
];

/* ===================== KUIS GAME EDUKASI ===================== */
const Kuis: FC<{
  initialTopic: string | null;
  progress: QuizProgress;
  onQuizComplete: (topicId: string, score: number, correct: number, total: number, playerName: string) => void;
}> = ({ initialTopic, progress, onQuizComplete }) => {
  const { name: defaultPlayerName, timePerQuestion: TIME_PER_QUESTION } = useContext(SettingsContext);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState(defaultPlayerName);
  const [nameError, setNameError] = useState("");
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
    return (
      <>
        <div className="quiz-intro">
          <span className="quiz-intro-icon" aria-hidden="true">✦</span>
          <div><p className="quiz-eyebrow">BELAJAR SAMBIL BERMAIN</p><h1 className="page-title">Yuk, pilih kuis!</h1>
            <p className="muted">Pilih permainan yang kamu suka, kumpulkan poin, dan buka lencana belajar.</p></div>
        </div>
        <label className="quiz-name-field">
          <span>Nama pemain untuk peringkat</span>
          <input value={playerName} maxLength={24} placeholder="Masukkan nama pemain" aria-invalid={!!nameError} onChange={(event) => { setPlayerName(event.target.value); if (event.target.value.trim()) setNameError(""); }} />
          {nameError && <small role="alert">{nameError}</small>}
        </label>
        {initialTopicData ? (
          <button className="cta" onClick={() => start(initialTopicData.id)}>Mulai {initialTopicData.title} →</button>
        ) : (
          <div className="quiz-grid">
            {TOPICS.map((t) => (
              <button key={t.id} className="quiz-card" style={{ ["--c" as string]: t.color }} onClick={() => start(t.id)}>
                <span className="quiz-card-number">0{TOPICS.indexOf(t) + 1}</span>
                <span className="quiz-emoji">{t.emoji}</span>
                <h3>{t.title}</h3>
                <p>{progress.completedTopics.includes(t.id) ? `🏅 Lencana terbuka · Rekor ${progress.bestScores[t.id] ?? 0} poin` : `${QUIZ[t.id].length} soal singkat · ${TIME_PER_QUESTION} detik/soal`}</p>
                <span className="play-pill">Main sekarang <span aria-hidden="true">→</span></span>
              </button>
            ))}
          </div>
        )}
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
  onPlay: () => void;
  onNavigate: (tab: Tab) => void;
  progress: QuizProgress;
  photo: string;
  onBackToMenu?: () => void;
}> = ({ onPlay, onNavigate, progress, photo, onBackToMenu }) => {
  const { name } = useContext(SettingsContext);
  const level = Math.floor(progress.points / 500) + 1;
  const levelProgress = (progress.points % 500) / 5;
  return <section className="home-image-stage" aria-label="Menu utama Dolan PTI">
    <picture className="home-picture">
      <source media="(orientation: portrait)" srcSet={halamann3Mobile} />
      <img src={halamann3} alt="Beranda Dolan PTI" className="home-image" />
    </picture>
    <button className="home-player-progress" onClick={() => onNavigate("profil")} aria-label={`Profil ${name}, level ${level}`}>
      <span className="home-player-avatar">{photo ? <img src={photo} alt="" /> : "🦉"}</span>
      <span className="home-player-copy"><b>Hai, {name}</b><span className="home-level-track"><i style={{ width: `${levelProgress}%` }} /></span><small>Level {level} · {progress.completedQuizzes} kuis</small></span>
    </button>
    <div className="home-reward-progress" aria-label={`${progress.points} poin kuis, ${progress.completedTopics.length} dari 6 lencana`}>
      <div><span>🧠</span><b>{progress.points.toLocaleString("id-ID")}</b><small>Poin Kuis</small></div>
      <div><span>🏅</span><b>{progress.completedTopics.length}/6</b><small>Lencana</small></div>
    </div>
    <button className="home-hotspot start" aria-label="Mulai kuis" onClick={onPlay} />
    {onBackToMenu && <button className="home-hotspot settings" aria-label="Pengaturan" onClick={onBackToMenu} />}
    <button className="home-hotspot home-nav" aria-label="Beranda" onClick={() => onNavigate("beranda")} />
    <button className="home-hotspot quiz-nav" aria-label="Kuis" onClick={() => onNavigate("kuis")} />
    <button className="home-hotspot rank-nav" aria-label="Peringkat" onClick={() => onNavigate("peringkat")} />
    <button className="home-hotspot profile-nav" aria-label="Profil" onClick={() => onNavigate("profil")} />
  </section>;
};
const Peringkat: FC<{ progress: QuizProgress; onDeleteRun: (id: string) => void }> = ({ progress, onDeleteRun }) => {
  const runs = [...progress.runs].sort((a, b) => b.points - a.points || b.correct - a.correct || b.completedAt - a.completedAt);
  return (
    <>
      <h1 className="page-title">🏆 Rekor Kuis</h1>
      <div className="card quiz-records">
        <p className="quiz-records-intro">Rekor terbaikmu di setiap permainan</p>
        {TOPICS.toSorted((a, b) => (progress.bestScores[b.id] ?? 0) - (progress.bestScores[a.id] ?? 0)).map((topic, i) => {
          const best = progress.bestScores[topic.id] ?? 0;
          const unlocked = progress.completedTopics.includes(topic.id);
          return <div key={topic.id} className="quiz-record-row">
            <span className="record-rank">{best ? ["🥇", "🥈", "🥉"][i] ?? `${i + 1}` : "—"}</span>
            <span className="record-icon" style={{ ["--c" as string]: topic.color }}>{topic.emoji}</span>
            <span className="record-name"><b>{topic.title}</b><small>{unlocked ? "Lencana terbuka" : "Belum dimainkan"}</small></span>
            <b className="record-score">{best ? `${best} poin` : "—"}</b>
          </div>;
        })}
        <div className="quiz-total-progress">🧠 {progress.points.toLocaleString("id-ID")} Poin Kuis <span>·</span> ✅ {progress.correctAnswers} jawaban benar</div>
      </div>
      <section className="card rank-history">
        <h2>Hasil permainan berdasarkan nama</h2>
        {runs.length === 0 ? <p className="rank-empty">Belum ada hasil. Mainkan kuis untuk mulai mengisi peringkat.</p> : (
          <ol className="rank-run-list">
            {runs.map((run, index) => {
              const topic = TOPICS.find((item) => item.id === run.topicId);
              const completed = new Date(run.completedAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
              return <li key={run.id} className="rank-run-row">
                <span className="rank-run-place">{index + 1}</span>
                <span className="rank-run-info"><b>{run.playerName}</b><small>{topic?.title ?? "Kuis"} · {run.correct} dari {run.total} benar · {completed}</small></span>
                <strong className="rank-run-points">{run.points.toLocaleString("id-ID")} poin</strong>
                <button type="button" className="rank-run-delete" aria-label={`Hapus hasil kuis ${run.playerName}`} onClick={() => onDeleteRun(run.id)}>Hapus</button>
              </li>;
            })}
          </ol>
        )}
      </section>
    </>
  );
};

const Profil: FC<{
  progress: QuizProgress;
  photo: string;
  photoMessage: string;
  onPhotoChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onUpdateName: (name: string) => void;
}> = ({ progress, photo, photoMessage, onPhotoChange, onUpdateName }) => {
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
    <h1 className="page-title">🙂 Profil</h1>
    <div className="card profile">
      <input ref={photoInput} className="profile-photo-input" type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" onChange={onPhotoChange} aria-label="Pilih foto profil" />
      <button type="button" className="big-avatar" onClick={() => photoInput.current?.click()} aria-label="Ganti foto profil">
        {photo ? <img src={photo} alt="Foto profil" /> : "🦉"}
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
      <h3>Lencana Kuis ({progress.completedTopics.length}/{TOPICS.length})</h3>
      <div className="badges">
        {TOPICS.map((topic) => {
          const unlocked = progress.completedTopics.includes(topic.id);
          return <div key={topic.id} className={`badge ${unlocked ? "unlocked" : "locked"}`} title={unlocked ? `${topic.title} terbuka` : `${topic.title} belum terbuka`}><span>{unlocked ? topic.emoji : "🔒"}</span><small>{topic.title}</small></div>;
        })}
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
  /** Simpan nama pemain ke pengaturan aplikasi */
  onUpdateName: (name: string) => void;
}

const Dashboard: FC<DashboardProps> = ({ initialTab = "beranda", onBackToMenu, onUpdateName }) => {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [quizTopic, setQuizTopic] = useState<string | null>(null);
  const [quizKey, setQuizKey] = useState(0);
  const [progress, setProgress] = useState<QuizProgress>(loadQuizProgress);
  const [profilePhoto, setProfilePhoto] = useState(loadProfilePhoto);
  const [photoMessage, setPhotoMessage] = useState("");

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
      URL.revokeObjectURL(objectUrl);
      if (image.naturalWidth !== image.naturalHeight) {
        setPhotoMessage("Foto harus berbentuk persegi (rasio 1:1). Pilih gambar persegi yang lain.");
        input.value = "";
        return;
      }

      try {
        const canvas = document.createElement("canvas");
        const size = Math.min(image.naturalWidth, 512);
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas tidak tersedia");
        context.fillStyle = "#fff";
        context.fillRect(0, 0, size, size);
        context.drawImage(image, 0, 0, size, size);
        const savedPhoto = canvas.toDataURL("image/jpeg", 0.84);
        localStorage.setItem(PROFILE_PHOTO_KEY, savedPhoto);
        setProfilePhoto(savedPhoto);
        setPhotoMessage("Foto profil berhasil diperbarui.");
      } catch {
        setPhotoMessage("Foto gagal disimpan. Coba pilih gambar dengan ukuran file lebih kecil.");
      } finally {
        input.value = "";
      }
    };
    image.src = objectUrl;
  };

  // buka tab kuis; kalau ada id topik, langsung mulai main
  const playQuiz = (id?: string) => {
    setQuizTopic(id ?? null);
    setQuizKey((k) => k + 1);
    setTab("kuis");
  };

  const go = (t: Tab) => (t === "kuis" ? playQuiz() : setTab(t));
  const onQuizComplete = (topicId: string, score: number, correct: number, total: number, playerName: string) => {
    setProgress(recordQuizResult(topicId, score, correct, total, playerName));
  };
  const deleteQuizRun = (id: string) => setProgress(removeQuizRun(id));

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
        <div className="side-card">💡 <b>Tips</b><p>Selesaikan setiap jenis kuis untuk membuka lencana koleksi.</p></div>
      </aside>

      <header className="topbar">
        <div className="brand"><span className="logo">D</span><b>DOLAN PTI</b></div>
        <div className="chips">{onBackToMenu && <button className="chip" onClick={onBackToMenu} aria-label="Menu Utama">🏠</button>}<span className="chip">🧠 {progress.points.toLocaleString("id-ID")}</span><span className="chip">🏅 {progress.completedTopics.length}/6</span></div>
      </header>

      <main className={`main ${tab === "beranda" ? "home-main" : ""} ${tab === "kuis" ? "quiz-main" : ""}`}>
        {tab === "beranda" && <Beranda onPlay={() => playQuiz()} onNavigate={go} progress={progress} photo={profilePhoto} onBackToMenu={onBackToMenu} />}
        {tab === "kuis" && <Kuis key={quizKey} initialTopic={quizTopic} progress={progress} onQuizComplete={onQuizComplete} />}
        {tab === "peringkat" && <Peringkat progress={progress} onDeleteRun={deleteQuizRun} />}
        {tab === "profil" && <Profil progress={progress} photo={profilePhoto} photoMessage={photoMessage} onPhotoChange={handleProfilePhotoChange} onUpdateName={onUpdateName} />}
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

