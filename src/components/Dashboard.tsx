import { useContext, useEffect, useRef, useState, type ChangeEvent, type FC } from "react";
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

interface Player {
  name: string;
  points: number;
  avatar: string;
  /** true = pemain ini adalah user (namanya diambil dari Pengaturan) */
  me?: boolean;
}

interface Question {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

const USER = { level: 7, xp: 680, xpNext: 1000, streak: 5, points: 2450, badges: 12 };

const TOPICS: Topic[] = [
  { id: "logika", title: "Logika Dasar", emoji: "🧩", lessons: 12, done: 9, color: "#3b82f6" },
  { id: "algo", title: "Algoritma", emoji: "🔁", lessons: 15, done: 6, color: "#8b5cf6" },
  { id: "prog", title: "Pemrograman", emoji: "💻", lessons: 20, done: 8, color: "#06b6d4" },
  { id: "web", title: "Desain Web", emoji: "🎨", lessons: 10, done: 3, color: "#ec4899" },
  { id: "db", title: "Basis Data", emoji: "🗄️", lessons: 14, done: 2, color: "#f59e0b" },
  { id: "net", title: "Jaringan", emoji: "🌐", lessons: 11, done: 0, color: "#10b981" },
];

const QUIZ: Record<string, Question[]> = {
  logika: [
    { q: "Hasil dari TRUE AND FALSE adalah ...", options: ["TRUE", "FALSE", "NULL", "ERROR"], answer: 1, explain: "AND hanya bernilai TRUE jika kedua sisi bernilai TRUE." },
    { q: "Pola: 2, 4, 8, 16, ... angka berikutnya?", options: ["24", "30", "32", "64"], answer: 2, explain: "Setiap angka dikali 2, jadi 16 × 2 = 32." },
    { q: "Operator NOT mengubah TRUE menjadi ...", options: ["FALSE", "TRUE", "NULL", "2"], answer: 0, explain: "NOT membalikkan nilai logika." },
    { q: "Semua kucing adalah hewan. Tom adalah kucing. Maka Tom adalah ...", options: ["Tumbuhan", "Hewan", "Manusia", "Robot"], answer: 1, explain: "Kesimpulan dari silogisme: Tom termasuk kucing, kucing termasuk hewan." },
  ],
  algo: [
    { q: "Urutan langkah sistematis untuk menyelesaikan masalah disebut ...", options: ["Variabel", "Algoritma", "Kompilasi", "Database"], answer: 1, explain: "Algoritma adalah langkah-langkah logis untuk menyelesaikan masalah." },
    { q: "Bentuk flowchart untuk percabangan (ya/tidak) adalah ...", options: ["Persegi panjang", "Belah ketupat", "Oval", "Lingkaran"], answer: 1, explain: "Belah ketupat dipakai untuk keputusan." },
    { q: "Mengulang langkah berkali-kali disebut ...", options: ["Percabangan", "Perulangan", "Urutan", "Deklarasi"], answer: 1, explain: "Perulangan (loop/iterasi) mengulang instruksi sampai syarat terpenuhi." },
    { q: "Pencarian yang membagi data terurut menjadi dua bagian adalah ...", options: ["Linear Search", "Binary Search", "Bubble Sort", "Stack"], answer: 1, explain: "Binary Search membuang separuh data di setiap langkah." },
  ],
  prog: [
    { q: "Simbol untuk memberi nilai ke variabel adalah ...", options: ["==", "=", "=>", "!="], answer: 1, explain: "Tanda = adalah operator penugasan (assignment)." },
    { q: "Tipe data untuk menyimpan teks adalah ...", options: ["Integer", "Boolean", "String", "Float"], answer: 2, explain: "String berisi rangkaian karakter atau teks." },
    { q: "Hasil dari 7 % 3 adalah ...", options: ["1", "2", "3", "0"], answer: 0, explain: "Operator % menghasilkan sisa bagi: 7 dibagi 3 bersisa 1." },
    { q: "Fungsi untuk menampilkan teks di konsol JavaScript adalah ...", options: ["console.log()", "print.out()", "echo()", "say()"], answer: 0, explain: "console.log() mencetak nilai ke konsol browser." },
  ],
  web: [
    { q: "HTML adalah singkatan dari ...", options: ["HyperText Markup Language", "High Text Machine Language", "Hyper Tool Multi Language", "Home Text Markup Link"], answer: 0, explain: "HTML = HyperText Markup Language." },
    { q: "Bahasa untuk mengatur tampilan halaman web adalah ...", options: ["HTML", "CSS", "SQL", "PHP"], answer: 1, explain: "CSS mengatur warna, ukuran, dan tata letak." },
    { q: "Tag HTML untuk judul paling besar adalah ...", options: ["<p>", "<h6>", "<h1>", "<head>"], answer: 2, explain: "<h1> adalah heading level tertinggi." },
    { q: "Properti CSS untuk mengubah warna teks adalah ...", options: ["background", "color", "font-size", "margin"], answer: 1, explain: "Properti color mengatur warna teks." },
  ],
  db: [
    { q: "Perintah SQL untuk mengambil data adalah ...", options: ["INSERT", "SELECT", "DELETE", "UPDATE"], answer: 1, explain: "SELECT dipakai untuk membaca data dari tabel." },
    { q: "Kunci yang mengidentifikasi setiap baris secara unik adalah ...", options: ["Foreign Key", "Primary Key", "Index", "View"], answer: 1, explain: "Primary Key bersifat unik dan tidak boleh kosong." },
    { q: "Kumpulan data terstruktur yang disimpan di komputer disebut ...", options: ["Basis data", "Browser", "Kompiler", "Router"], answer: 0, explain: "Basis data (database) menyimpan data secara terstruktur." },
    { q: "Perintah SQL untuk menambah data baru adalah ...", options: ["SELECT", "DROP", "INSERT", "ALTER"], answer: 2, explain: "INSERT INTO menambahkan baris baru ke tabel." },
  ],
  net: [
    { q: "IP pada IP Address adalah singkatan dari ...", options: ["Internet Protocol", "Internal Port", "Input Process", "Instant Packet"], answer: 0, explain: "IP = Internet Protocol." },
    { q: "Perangkat yang menghubungkan jaringan ke internet adalah ...", options: ["Printer", "Router", "Monitor", "Keyboard"], answer: 1, explain: "Router meneruskan data antar jaringan." },
    { q: "Protokol web yang terenkripsi dan aman adalah ...", options: ["HTTP", "FTP", "HTTPS", "SMTP"], answer: 2, explain: "HTTPS memakai enkripsi TLS." },
    { q: "WWW adalah singkatan dari ...", options: ["World Wide Web", "World Web Wire", "Wide World Web", "Web World Wide"], answer: 0, explain: "WWW = World Wide Web." },
  ],
};

const PLAYERS: Player[] = [
  { name: "Aulia", points: 3820, avatar: "🦊" },
  { name: "Bagas", points: 3510, avatar: "🐼" },
  { name: "Citra", points: 3105, avatar: "🐱" },
  { name: "Sobat Dolan", points: 2450, avatar: "🦉", me: true },
  { name: "Dimas", points: 2290, avatar: "🐯" },
];

const BADGES = ["🏅", "🔥", "⭐", "🧠", "🚀", "🎯", "💡", "🏆"];

const NAV: { id: Tab; label: string; icon: string }[] = [
  { id: "beranda", label: "Beranda", icon: "🏠" },
  { id: "kuis", label: "Kuis", icon: "🎮" },
  { id: "peringkat", label: "Peringkat", icon: "🏆" },
  { id: "profil", label: "Profil", icon: "🙂" },
];

const Leaderboard: FC<{ full?: boolean }> = ({ full }) => {
  const { name } = useContext(SettingsContext);
  return (
  <ol className="board">
    {PLAYERS.slice(0, full ? 5 : 4).map((p, i) => (
      <li key={p.name} className={p.me ? "me" : ""}>
        <span className={`rank r${i + 1}`}>{i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
        <span className="avatar">{p.avatar}</span>
        <span className="pname">{p.me ? name : p.name}</span>
        <span className="ppts">{p.points.toLocaleString("id-ID")} XP</span>
      </li>
    ))}
  </ol>
  );
};

/* ===================== KUIS GAME EDUKASI ===================== */
const Kuis: FC<{ initialTopic: string | null }> = ({ initialTopic }) => {
  const { timePerQuestion: TIME_PER_QUESTION } = useContext(SettingsContext);
  const [topicId, setTopicId] = useState<string | null>(initialTopic);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [left, setLeft] = useState(TIME_PER_QUESTION);
  const [done, setDone] = useState(false);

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
    setTopicId(id);
    setIdx(0);
    setPicked(null);
    setScore(0);
    setCorrect(0);
    setLeft(TIME_PER_QUESTION);
    setDone(false);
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
        <h1 className="page-title">🎮 Kuis Game Edukasi</h1>
        <p className="muted">Pilih topik, jawab secepat mungkin, dan kumpulkan XP serta bintang!</p>
        <div className="quiz-grid">
          {TOPICS.map((t) => (
            <button key={t.id} className="quiz-card" style={{ ["--c" as string]: t.color }} onClick={() => start(t.id)}>
              <span className="quiz-emoji">{t.emoji}</span>
              <h3>{t.title}</h3>
              <p>{QUIZ[t.id].length} soal · {TIME_PER_QUESTION} detik/soal</p>
              <span className="play-pill">Main ▶</span>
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
          <div><b>+{score}</b><small>XP didapat</small></div>
        </div>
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
          <span>Soal {idx + 1}/{questions.length}</span>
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
const Peringkat: FC = () => (
  <>
    <h1 className="page-title">🏆 Papan Peringkat</h1>
    <div className="card"><Leaderboard full /></div>
  </>
);

const Profil: FC = () => {
  const { name } = useContext(SettingsContext);
  const photoInput = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState(() => {
    try {
      return localStorage.getItem("dolan-pti-profile-photo") ?? "";
    } catch {
      return "";
    }
  });
  const [photoMessage, setPhotoMessage] = useState("");

  const openPhotoPicker = () => photoInput.current?.click();

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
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
        localStorage.setItem("dolan-pti-profile-photo", savedPhoto);
        setPhoto(savedPhoto);
        setPhotoMessage("Foto profil berhasil diperbarui.");
      } catch {
        setPhotoMessage("Foto gagal disimpan. Coba pilih gambar dengan ukuran file lebih kecil.");
      } finally {
        input.value = "";
      }
    };

    image.src = objectUrl;
  };

  return (
  <>
    <h1 className="page-title">🙂 Profil</h1>
    <div className="card profile">
      <input
        ref={photoInput}
        className="profile-photo-input"
        type="file"
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
        onChange={handlePhotoChange}
        aria-label="Pilih foto profil"
      />
      <button type="button" className="big-avatar" onClick={openPhotoPicker} aria-label="Ganti foto profil">
        {photo ? <img src={photo} alt="Foto profil" /> : "🦉"}
      </button>
      <button type="button" className="profile-photo-button" onClick={openPhotoPicker}>Ganti Foto</button>
      {photoMessage && <p className="profile-photo-message" role="status">{photoMessage}</p>}
      <h2>{name}</h2>
      <p className="sub">Level {USER.level} · {USER.points.toLocaleString("id-ID")} XP</p>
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
        <div className="chips">{onBackToMenu && <button className="chip" onClick={onBackToMenu} aria-label="Menu Utama">🏠</button>}<span className="chip">🔥 {USER.streak}</span><span className="chip">⭐ {USER.points.toLocaleString("id-ID")}</span></div>
      </header>

      <main className={`main ${tab === "beranda" ? "home-main" : ""}`}>
        {tab === "beranda" && <Beranda onPlay={() => playQuiz()} onNavigate={go} onBackToMenu={onBackToMenu} />}
        {tab === "kuis" && <Kuis key={quizKey} initialTopic={quizTopic} />}
        {tab === "peringkat" && <Peringkat />}
        {tab === "profil" && <Profil />}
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

