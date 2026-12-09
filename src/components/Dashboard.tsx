import { useContext, useEffect, useRef, useState, type CSSProperties, type FC } from "react";
import { SettingsContext } from "../settings";
import { sfx } from "../sound";
import "./Dashboard.css";

type Tab = "beranda" | "kuis" | "tantangan" | "peringkat" | "profil";
type PracticeCategory = "Semua" | "Matematika" | "Pemrograman" | "Internet";
type RankingMode = "mandiri" | "tim";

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
  mode: RankingMode;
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
          mode: run.mode === "tim" ? "tim" : "mandiri",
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

const BADGES = ["🏅", "🔥", "⭐", "🧠", "🚀", "🎯", "💡", "🏆"];

const NAV: { id: Tab; label: string }[] = [
  { id: "beranda", label: "Beranda" },
  { id: "kuis", label: "Latihan" },
  { id: "peringkat", label: "Peringkat" },
  { id: "profil", label: "Profil" },
];

const NavIcon: FC<{ id: Tab }> = ({ id }) => (
  <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {id === "beranda" && <><path d="m3.5 10 8.5-7 8.5 7" /><path d="M5.5 9v11h5v-6h3v6h5V9" /></>}
    {id === "kuis" && <><path d="M5 6h14M5 12h14M5 18h14" /><path d="M2.5 6h.01M2.5 12h.01M2.5 18h.01" strokeWidth="2.5" /></>}
    {id === "peringkat" && <><path d="M8 4h8v4a4 4 0 0 1-8 0V4Z" /><path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 12v5m-4 3h8m-7-3h6" /></>}
    {id === "profil" && <><circle cx="12" cy="7.5" r="3.5" /><path d="M4.5 21v-1.5a7.5 7.5 0 0 1 15 0V21" /></>}
  </svg>
);

/* ===================== KUIS GAME EDUKASI ===================== */
const Kuis: FC<{ initialTopic: string | null; onComplete: (run: QuizRun) => void; onOpenLeaderboard: () => void }> = ({ initialTopic, onComplete, onOpenLeaderboard }) => {
  // Nama harus diisi sebelum kuis dimulai, termasuk saat topik dikirim dari beranda.
  const [topicId, setTopicId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState("");
  const [nameError, setNameError] = useState("");
  const [category, setCategory] = useState<PracticeCategory>("Semua");
  const [questionIndexes, setQuestionIndexes] = useState<number[]>([]);
  const [responses, setResponses] = useState<(number | null)[]>([]);
  const [confidence, setConfidence] = useState<string | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const recorded = useRef(false);

  const questions = topicId ? QUIZ[topicId] : [];
  const topic = TOPICS.find((t) => t.id === topicId);
  const answered = picked !== null;

  const start = (id: string, indexes?: number[]) => {
    const name = playerName.trim();
    if (!name) {
      setNameError("Isi nama pemain sebelum memulai kuis.");
      return;
    }
    setPlayerName(name.slice(0, 24));
    setNameError("");
    setTopicId(id);
    setQuestionIndexes(indexes ?? QUIZ[id].map((_, index) => index));
    setResponses([]);
    setConfidence(null);
    setShowReview(false);
    setIdx(0);
    setPicked(null);
    setScore(0);
    setCorrect(0);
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
    setResponses((current) => {
      const next = [...current];
      next[idx] = i;
      return next;
    });
    if (i === questions[questionIndexes[idx]].answer) {
      setScore((s) => s + 10);
      setCorrect((c) => c + 1);
      sfx.correct();
    } else {
      sfx.wrong();
    }
  };

  const next = () => {
    if (idx + 1 >= questionIndexes.length) {
      setDone(true);
      if (!recorded.current) {
        recorded.current = true;
        onComplete({
          playerName: playerName.trim().slice(0, 24),
          mode: "mandiri",
          topicId: topicId ?? "",
          points: score + 5,
          correct,
          total: questionIndexes.length,
          completedAt: new Date().toISOString(),
        });
      }
    } else {
      setIdx((n) => n + 1);
      setPicked(null);
      setConfidence(null);
    }
  };

  /* --- Menu latihan --- */
  if (!topicId || !topic) {
    const categories: PracticeCategory[] = ["Semua", "Matematika", "Pemrograman", "Internet"];
    const filteredTopics = TOPICS.filter((item) => category === "Semua" ||
      (category === "Matematika" && ["logika", "algo"].includes(item.id)) ||
      (category === "Pemrograman" && ["prog", "web", "db"].includes(item.id)) ||
      (category === "Internet" && item.id === "net"));
    const resumeTopic = TOPICS.find((item) => item.id === (initialTopic ?? "logika")) ?? TOPICS[0];
    return (
      <section className="practice-home">
        <div className="practice-page-heading"><h1>Latihan</h1><p>Belajar mandiri tanpa batas waktu. Nilainya tidak masuk rapor.</p></div>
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
        <div className="practice-filters" aria-label="Filter kategori latihan">
          {categories.map((item) => <button key={item} className={category === item ? "selected" : ""} onClick={() => setCategory(item)}>{item}</button>)}
        </div>
        <article className="practice-resume">
          <small>Lanjutkan latihan terakhir</small>
          <h2>{resumeTopic.title} · Latihan mandiri</h2>
          <div className="resume-progress"><i style={{ background: `linear-gradient(to right, #fff ${Math.round((resumeTopic.done / resumeTopic.lessons) * 100)}%, rgba(255,255,255,.3) ${Math.round((resumeTopic.done / resumeTopic.lessons) * 100)}%)` }} /><span>{resumeTopic.done}/{resumeTopic.lessons}</span></div>
          <button onClick={() => start(resumeTopic.id)}>Lanjutkan</button>
        </article>
        <div className="practice-list-heading"><h2>Semua latihan</h2><span>{filteredTopics.length} topik</span></div>
        <div className="practice-topic-list">
          {filteredTopics.map((item) => {
            const status = item.done ? "Sedang" : "Baru";
            return <button className="practice-topic-row" key={item.id} onClick={() => start(item.id)}>
              <span className="practice-topic-symbol" style={{ "--topic-color": item.color } as CSSProperties}>{item.emoji}</span>
              <span className="practice-topic-copy"><b>{item.title}</b><small>{QUIZ[item.id].length} soal · {item.done ? `lanjutkan ${item.done}/${item.lessons}` : "belum dimulai"}</small></span>
              <span className={`practice-status ${item.done >= item.lessons ? "complete" : ""}`}>{item.done >= item.lessons ? "Selesai" : status}</span>
            </button>;
          })}
        </div>
      </section>
    );
  }

  /* --- Hasil akhir --- */
  if (done) {
    const ratio = correct / questionIndexes.length;
    const stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : correct > 0 ? 1 : 0;
    const missedIndexes = questionIndexes.filter((questionIndex, answerIndex) => responses[answerIndex] !== questions[questionIndex].answer);
    return (
      <section className="practice-result-page">
        <p className="result-eyebrow">Hasil latihan</p>
        <div className="practice-result-hero">
          <div className="result-score-ring"><div><b>{Math.round(ratio * 100)}</b><small>SKOR</small></div></div>
          <div className="result-hero-copy"><h1>{stars >= 2 ? "Bagus" : "Tetap semangat"}, {playerName}!</h1><p>{topic.title} · {correct} benar dari {questionIndexes.length} soal</p><small>+{score + 5} XP terkumpul</small></div>
        </div>
        <section className="result-review-card">
          <h2>Jawabanmu</h2>
          <p>Nomor berwarna hijau benar, nomor merah perlu diulang.</p>
          <div className="result-answer-grid">
            {questionIndexes.map((questionIndex, answerIndex) => {
              const isCorrect = responses[answerIndex] === questions[questionIndex].answer;
              return <button type="button" key={`${questionIndex}-${answerIndex}`} className={isCorrect ? "correct" : "incorrect"} aria-label={`Soal ${answerIndex + 1}: ${isCorrect ? "benar" : "perlu dipelajari"}`} onClick={() => setShowReview(true)}>{answerIndex + 1}</button>;
            })}
          </div>
          {missedIndexes.length > 0 && <div className="result-tip"><span>💡</span><p>{`Ada ${missedIndexes.length} soal yang perlu dipelajari lagi.`} {questions[missedIndexes[0]].explain}</p></div>}
          {showReview && <div className="result-explanations">{questionIndexes.map((questionIndex, answerIndex) => <article key={`${questionIndex}-explain`}><b>Soal {answerIndex + 1}</b><p>{questions[questionIndex].explain}</p></article>)}</div>}
        </section>
        <button className="retry-wrong-button" onClick={() => start(topic.id, missedIndexes.length ? missedIndexes : undefined)}>{missedIndexes.length ? `Ulangi ${missedIndexes.length} soal yang salah` : "Ulangi latihan ini"}</button>
        <div className="result-bottom-actions">
          <button onClick={() => setShowReview((visible) => !visible)}>{showReview ? "Tutup pembahasan" : "Lihat pembahasan"}</button>
          <button onClick={onOpenLeaderboard}>Peringkat</button>
        </div>
        <p className="result-player-name">Hasil tercatat atas nama <b>{playerName}</b>.</p>
      </section>
    );
  }

  /* --- Sedang bermain --- */
  const q = questions[questionIndexes[idx]];
  return (
    <div className="quiz">
      <div className="quiz-top">
        <button className="back" onClick={backToMenu}>← Keluar</button>
        <span className="quiz-title">{topic.emoji} {topic.title}</span>
        <span className="quiz-score">⭐ {score}</span>
      </div>

      <div className="practice-progress" aria-label={`Soal ${idx + 1} dari ${questionIndexes.length}`}>
        {questionIndexes.map((_, index) => <i key={index} className={index < idx || (index === idx && answered) ? "complete" : ""} />)}
      </div>

      <div className="card qcard">
        <div className="qmeta">
          <span>Soal {idx + 1} dari {questionIndexes.length}</span>
          <span className="practice-level">Tanpa batas waktu</span>
        </div>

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

        <div className="confidence-picker">
          <small>Seberapa yakin dengan jawabanmu?</small>
          <div>{["Ragu", "Cukup yakin", "Yakin"].map((item) => <button key={item} className={confidence === item ? "selected" : ""} onClick={() => setConfidence(item)}>{item}</button>)}</div>
        </div>

        {answered && (
          <div className={`feedback ${picked === q.answer ? "ok" : "no"}`}>
            <b>{picked === q.answer ? "🎉 Benar!" : "😅 Belum tepat"}</b>
            <p>{q.explain}</p>
            <button className="cta" onClick={next}>{idx + 1 >= questionIndexes.length ? "Lihat Hasil" : "Soal Berikutnya ▶"}</button>
          </div>
        )}
      </div>
    </div>
  );
};

const ARENA_QUESTIONS: Question[] = [
  { q: "Sebelum makan setelah bermain di luar, apa yang sebaiknya dilakukan?", options: ["Langsung makan", "Mencuci tangan", "Menyimpan sepatu", "Menyalakan televisi"], answer: 1, explain: "Tangan bisa kotor setelah bermain. Mencuci tangan membantu menjaga makanan tetap bersih." },
  { q: "Lampu lalu lintas berubah merah. Apa yang harus dilakukan pengendara?", options: ["Berhenti", "Mempercepat kendaraan", "Membunyikan klakson", "Berjalan mundur"], answer: 0, explain: "Lampu merah berarti kendaraan harus berhenti dan menunggu lampu berikutnya." },
  { q: "Mana yang tidak termasuk kelompok hewan?", options: ["Kucing", "Kelinci", "Meja", "Burung"], answer: 2, explain: "Kucing, kelinci, dan burung adalah hewan. Meja adalah benda." },
  { q: "Perhatikan pola warna: merah, biru, merah, biru. Warna berikutnya adalah ...", options: ["Hijau", "Merah", "Kuning", "Ungu"], answer: 1, explain: "Warna pada pola bergantian merah lalu biru. Setelah biru, polanya kembali ke merah." },
  { q: "Kamu meminjam buku dari perpustakaan. Setelah selesai membaca, apa yang sebaiknya dilakukan?", options: ["Membawanya pulang tanpa izin", "Mengembalikan ke perpustakaan", "Menyembunyikannya", "Memberikannya kepada orang lain"], answer: 1, explain: "Buku pinjaman perlu dikembalikan agar bisa dibaca oleh orang lain." },
  { q: "Temanmu sedih karena kalah bermain. Sikap yang paling baik adalah ...", options: ["Mengejeknya", "Menghibur dan menyemangatinya", "Meninggalkannya", "Menyalahkannya"], answer: 1, explain: "Kata-kata yang baik bisa membuat teman merasa didukung dan semangat mencoba lagi." },
  { q: "Hujan turun saat kamu berada di halaman dan tidak membawa payung. Apa pilihan yang aman?", options: ["Berteduh di tempat aman", "Berlari ke jalan raya", "Bersembunyi di bawah pohon tinggi", "Tetap bermain"], answer: 0, explain: "Berteduh di dalam bangunan atau tempat aman membantu melindungi diri dari hujan dan petir." },
  { q: "Semua ikan hidup di air. Ikan mas adalah ikan. Di mana ikan mas sebaiknya berada?", options: ["Di atas pohon", "Di dalam air", "Di lemari", "Di dalam tas"], answer: 1, explain: "Karena ikan mas termasuk ikan, ia perlu berada di air." },
  { q: "Ada orang yang tidak dikenal mengetuk pintu saat kamu sendirian di rumah. Apa yang sebaiknya dilakukan?", options: ["Langsung membuka pintu", "Memberi tahu orang dewasa tepercaya", "Memberi tahu kata sandi rumah", "Mengajak orang itu masuk"], answer: 1, explain: "Jangan membuka pintu untuk orang yang tidak dikenal. Hubungi orang dewasa tepercaya." },
  { q: "Kamu melihat asap di dekat kelas. Apa yang harus dilakukan?", options: ["Mendekati asap", "Bermain di dekatnya", "Segera memberi tahu guru", "Menyembunyikannya"], answer: 2, explain: "Asap bisa menandakan bahaya. Segera beri tahu guru dan ikuti arahannya." },
];

type ArenaStage = "join" | "answering" | "result" | "summary";
const ChallengeArena: FC<{ playerName: string; onExit: () => void; onComplete: (run: QuizRun) => void; onOpenLeaderboard: () => void }> = ({ playerName, onExit, onComplete, onOpenLeaderboard }) => {
  const [stage, setStage] = useState<ArenaStage>("join");
  const [roomCode, setRoomCode] = useState("482 913");
  const [nickname, setNickname] = useState("");
  const [joinError, setJoinError] = useState("");
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(18);
  const [picked, setPicked] = useState<number | null>(null);
  const [awarded, setAwarded] = useState(0);
  const [points, setPoints] = useState(0);
  const [correct, setCorrect] = useState(0);
  const question = ARENA_QUESTIONS[index];
  const isCorrect = picked === question.answer;

  useEffect(() => {
    if (stage !== "answering") return;
    if (left <= 0) {
      setPicked(-1);
      setAwarded(0);
      setStage("result");
      return;
    }
    const timer = window.setTimeout(() => setLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [stage, left]);

  const join = () => {
    if (!nickname.trim()) {
      setJoinError("Isi nama panggilan dulu untuk masuk arena.");
      return;
    }
    if (roomCode.replace(/\D/g, "") !== "482913") {
      setJoinError("Kode simulasi tidak cocok. Gunakan 482 913.");
      return;
    }
    setJoinError("");
    setStage("answering");
  };

  const answer = (option: number) => {
    if (stage !== "answering") return;
    setPicked(option);
    const earned = option === question.answer ? Math.max(20, left * 20) : 0;
    setAwarded(earned);
    if (earned) {
      setPoints((total) => total + earned);
      setCorrect((total) => total + 1);
      sfx.correct();
    } else sfx.wrong();
    setStage("result");
  };

  const advance = () => {
    if (index + 1 >= ARENA_QUESTIONS.length) {
      onComplete({ playerName: nickname.trim(), mode: "tim", topicId: "logika", points: points + 5, correct, total: ARENA_QUESTIONS.length, completedAt: new Date().toISOString() });
      setStage("summary");
      return;
    }
    setIndex((value) => value + 1);
    setLeft(18);
    setPicked(null);
    setAwarded(0);
    setStage("answering");
  };

  if (stage === "join") return (
    <section className="arena-screen">
      <div className="arena-join-card">
        <span className="arena-mark">D</span>
        <small className="arena-mode-label">SIMULASI KELAS</small>
        <h1>Dolan PTI</h1>
        <p>Masukkan kode room yang tampil di smartboard kelas.</p>
        <label>Kode room<input value={roomCode} inputMode="numeric" maxLength={7} onChange={(event) => setRoomCode(event.target.value.replace(/\D/g, "").slice(0, 6).replace(/^(\d{3})(\d)/, "$1 $2"))} /></label>
        <label>Nama panggilan<input value={nickname} maxLength={24} placeholder={`Contoh: ${playerName || "Rara"}`} onChange={(event) => { setNickname(event.target.value); if (event.target.value.trim()) setJoinError(""); }} /></label>
        {joinError && <p className="arena-error" role="alert">{joinError}</p>}
        <p className="arena-qr-note">▦&nbsp; Pemindaian QR tersedia saat room kelas terhubung.</p>
        <button className="arena-primary" onClick={join}>Masuk arena</button>
        <button className="arena-back" onClick={onExit}>Kembali ke beranda</button>
      </div>
    </section>
  );

  if (stage === "summary") return (
    <section className="arena-screen">
      <div className="arena-summary-card">
        <span className="arena-mark">D</span><small className="arena-mode-label">DOLAN PTI · SESI SIMULASI SELESAI</small>
        <h1>Hebat, {nickname}!</h1><p>Kamu menjawab {correct} dari {ARENA_QUESTIONS.length} soal dengan benar.</p>
        <strong>{(points + 5).toLocaleString("id-ID")} XP</strong>
        <small className="arena-bonus-note">Termasuk bonus menyelesaikan arena</small>
        <p className="arena-local-note">Skor disimpan di peringkat pada perangkat ini.</p>
        <button className="arena-primary" onClick={onOpenLeaderboard}>Lihat peringkat</button>
        <button className="arena-back" onClick={onExit}>Kembali ke beranda</button>
      </div>
    </section>
  );

  return (
    <section className="arena-screen">
      <div className="arena-game-card">
        <header className="arena-game-header"><button onClick={onExit} aria-label="Keluar dari arena">‹</button><span>Dolan PTI · Room 482 913</span><b>{nickname} · {points.toLocaleString("id-ID")} poin</b></header>
        <div className="arena-question-meta"><span>Soal {index + 1} / {ARENA_QUESTIONS.length}</span>{stage === "answering" ? <b>⏱ {left} detik</b> : <b>{isCorrect ? "✓ Benar" : "Jawaban"}</b>}</div>
        <div className="arena-timer"><i style={{ width: `${stage === "result" ? 100 : (left / 18) * 100}%` }} /></div>
        <article className="arena-question-card"><h1>{question.q}</h1><small>Tantangan logika · Room simulasi</small></article>
        {stage === "answering" ? (
          <div className="arena-options">{question.options.map((option, optionIndex) => <button key={optionIndex} className={`arena-option color-${optionIndex}`} onClick={() => answer(optionIndex)}><b>{String.fromCharCode(65 + optionIndex)}</b><span>{option}</span></button>)}</div>
        ) : (
          <>
            <article className={`arena-answer-result ${isCorrect ? "is-correct" : "is-wrong"}`}>
              <span>{isCorrect ? "✓" : "×"}</span><h2>{picked === -1 ? "Waktu habis" : isCorrect ? "Benar!" : "Belum tepat"}</h2>
              <b>+{awarded} poin · total {points.toLocaleString("id-ID")} poin</b>
            </article>
            <div className="arena-result-stats"><div><small>Peringkat room</small><b>—</b><span>Room simulasi</span></div><div><small>Total poin</small><b>{points.toLocaleString("id-ID")}</b><span>{nickname}</span></div></div>
            <div className="arena-explanation"><small>Pembahasan</small><p>{question.explain}</p></div>
            <button className="arena-primary arena-next" onClick={advance}>{index + 1 === ARENA_QUESTIONS.length ? "Lihat hasil akhir" : "Soal berikutnya"}</button>
          </>
        )}
        {stage === "answering" && <p className="arena-instruction">Ketuk satu jawaban. Jawaban benar lebih cepat mendapat poin lebih besar.</p>}
      </div>
    </section>
  );
};

/* ===================== HALAMAN ===================== */
const Beranda: FC<{
  progress: PlayerProgress;
  playerName: string;
  onPlay: (topicId?: string) => void;
  onChallenge: () => void;
  onNavigate: (tab: Tab) => void;
}> = ({ progress, playerName, onPlay, onChallenge, onNavigate }) => {
  const name = progress.runs[0]?.playerName.trim() || playerName.trim() || "Sobat Dolan";
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const playerRuns = progress.runs.filter((run) => run.playerName.toLocaleLowerCase() === name.toLocaleLowerCase());
  const recentRuns = playerRuns.filter((run) => new Date(run.completedAt).getTime() >= weekAgo);
  const weeklyPoints = recentRuns.reduce((total, run) => total + run.points, 0);
  const answered = playerRuns.reduce((total, run) => total + run.total, 0);
  const correct = playerRuns.reduce((total, run) => total + run.correct, 0);
  const accuracy = answered ? Math.round((correct / answered) * 100) : 0;
  const playerPoints = progress.runs.reduce<Record<string, number>>((totals, run) => {
    totals[run.playerName] = (totals[run.playerName] ?? 0) + run.points;
    return totals;
  }, {});
  const playerScores = Object.entries(playerPoints).sort((a, b) => b[1] - a[1]);
  const playerRank = playerScores.findIndex(([player]) => player.toLocaleLowerCase() === name.toLocaleLowerCase());

  return (
    <section className="home-dashboard" aria-label="Beranda Dolan PTI">
      <header className="home-welcome">
        <button className="home-avatar" onClick={() => onNavigate("profil")} aria-label="Buka profil">
          {initials || "SD"}
        </button>
        <div className="home-greeting"><small>DOLAN PTI · RUANG BELAJAR</small><h1>Hai, {name}</h1></div>
        <span className="home-notification" aria-hidden="true">🔔<i /></span>
      </header>

      <article className="class-challenge">
        <p className="challenge-status"><i /> Tantangan belajar untukmu</p>
        <h2>Speed Clash<br />Pola &amp; Logika</h2>
        <p className="challenge-caption">Latihan logika · 4 soal singkat</p>
        <button className="challenge-button" onClick={onChallenge}>Mulai tantangan <span>→</span></button>
      </article>

      <button className="room-prompt" type="button" onClick={onChallenge} aria-label="Masuk ke arena dengan kode room">
        <span className="room-icon">⌗</span>
        <span><b>Punya kode room?</b><small>Masukkan kode untuk masuk arena tantangan</small></span>
        <span className="room-arrow" aria-hidden="true">→</span>
      </button>

      <section className="home-stats" aria-label="Ringkasan progres">
        <article className="home-stat"><small>Poin minggu ini</small><b>{weeklyPoints.toLocaleString("id-ID")}</b><div className="stat-track"><i style={{ width: `${Math.min(weeklyPoints / 10, 100)}%` }} /></div><span>XP dalam 7 hari</span></article>
        <article className="home-stat"><small>Peringkat kamu</small><b>{playerRank >= 0 ? `#${playerRank + 1}` : "—"}</b><div className="stat-track teal"><i style={{ width: playerRank >= 0 ? `${Math.max(20, 100 - playerRank * 12)}%` : "0%" }} /></div><span>{playerScores.length ? `dari ${playerScores.length} pemain` : "Mulai kuis untuk masuk"}</span></article>
        <article className="home-stat"><small>Akurasi</small><b>{accuracy}%</b><div className="stat-track navy"><i style={{ width: `${accuracy}%` }} /></div><span>{playerRuns.length ? `${playerRuns.length} kuis selesai` : "Belum ada kuis"}</span></article>
      </section>

      <section className="independent-practice">
        <div className="practice-heading"><h2>Latihan mandiri</h2><button onClick={() => onNavigate("kuis")}>Semua</button></div>
        <div className="practice-list">
          {TOPICS.slice(0, 2).map((topic) => (
            <article className="practice-card" key={topic.id}>
              <span className="practice-icon" style={{ "--topic-color": topic.color } as CSSProperties}>{topic.emoji}</span>
              <div className="practice-info"><b>{topic.title}</b><small>{topic.lessons} soal · {topic.done ? `lanjutkan ${topic.done}/${topic.lessons}` : "belum dimulai"}</small></div>
              <button onClick={() => onPlay(topic.id)}>Main</button>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
};
interface LeaderboardEntry {
  playerName: string;
  points: number;
  games: number;
}

const Peringkat: FC<{ progress: PlayerProgress; initialMode: RankingMode; onDeletePlayer: (playerName: string, mode: RankingMode) => void }> = ({ progress, initialMode, onDeletePlayer }) => {
  const [mode, setMode] = useState<RankingMode>(initialMode);
  const [period, setPeriod] = useState<"minggu" | "bulan">("minggu");
  const { name } = useContext(SettingsContext);
  const now = new Date();
  const cutoffDate = period === "minggu"
    ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
    : new Date(now.getFullYear(), now.getMonth(), 1);
  const cutoff = cutoffDate.getTime();
  const runs = progress.runs.filter((run) => run.mode === mode && new Date(run.completedAt).getTime() >= cutoff);
  const standings = Object.values(runs.reduce<Record<string, LeaderboardEntry>>((grouped, run) => {
    const key = run.playerName.trim().toLocaleLowerCase();
    const entry = grouped[key] ?? { playerName: run.playerName, points: 0, games: 0 };
    entry.points += run.points;
    entry.games += 1;
    grouped[key] = entry;
    return grouped;
  }, {})).sort((a, b) => b.points - a.points || b.games - a.games || a.playerName.localeCompare(b.playerName));
  const currentName = runs[0]?.playerName ?? name;
  const myRank = standings.findIndex((entry) => entry.playerName.toLocaleLowerCase() === currentName.toLocaleLowerCase());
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
      <p className="leaderboard-caption">{mode === "tim" ? "Hasil dari permainan Arena tim." : "Hasil dari permainan latihan mandiri."} Skor tersimpan di perangkat ini.</p>
      <div className="leaderboard-period" aria-label="Periode peringkat">
        <button className={period === "minggu" ? "selected" : ""} onClick={() => setPeriod("minggu")}>Minggu ini</button>
        <button className={period === "bulan" ? "selected" : ""} onClick={() => setPeriod("bulan")}>Bulan ini</button>
      </div>

      {standings.length ? <>
        <div className="leaderboard-podium">
          {podium.map((entry, index) => {
            if (!entry) return <div className="podium-slot-empty" key={`empty-${index}`} />;
            const place = standings.indexOf(entry) + 1;
            const isMe = entry.playerName.toLocaleLowerCase() === currentName.toLocaleLowerCase();
            return (
              <article className={`podium-player place-${place} ${isMe ? "is-me" : ""}`} key={entry.playerName}>
                <button className="podium-delete" aria-label={`Hapus seluruh hasil ${entry.playerName} pada peringkat ${modeLabel}`} title="Hapus hasil pemain ini" onClick={() => onDeletePlayer(entry.playerName, mode)}>×</button>
                <span className="podium-avatar">{initials(entry.playerName)}</span>
                <b>{isMe ? `${entry.playerName} (kamu)` : entry.playerName}</b>
                <small>{entry.points.toLocaleString("id-ID")} poin</small>
                <div className="podium-block"><strong>{place}</strong></div>
              </article>
            );
          })}
        </div>
        {standings.length > 3 && <ol className="leaderboard-list" start={4}>{standings.slice(3, 12).map((entry, index) => {
          const isMe = entry.playerName.toLocaleLowerCase() === currentName.toLocaleLowerCase();
          return <li className={isMe ? "is-me" : ""} key={entry.playerName}>
            <span className="leaderboard-list-place">{index + 4}</span>
            <span className="leaderboard-list-avatar">{initials(entry.playerName)}</span>
            <b>{entry.playerName}{isMe && <small> · kamu</small>}</b>
            <span className="leaderboard-games">{entry.games} game</span>
            <strong>{entry.points.toLocaleString("id-ID")}</strong>
            <button className="leaderboard-delete" aria-label={`Hapus seluruh hasil ${entry.playerName} pada peringkat ${modeLabel}`} title="Hapus hasil pemain ini" onClick={() => onDeletePlayer(entry.playerName, mode)}>×</button>
          </li>;
        })}</ol>}
        {myRank >= 0 && <div className="leaderboard-you"><b>#{myRank + 1}</b><span>{myRank === 0 ? "Kamu berada di posisi pertama" : `Kamu · ${standings[0].points - standings[myRank].points} poin lagi untuk naik ke #1`}</span><strong>{standings[myRank].points.toLocaleString("id-ID")}</strong></div>}
      </> : <div className="rank-empty"><span>🏁</span><b>Belum ada hasil {modeLabel.toLowerCase()}</b><p>{mode === "tim" ? "Selesaikan permainan di Arena untuk mengisi peringkat tim." : "Selesaikan latihan mandiri untuk mengisi peringkat ini."}</p></div>}
    </section>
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
  const [rankingMode, setRankingMode] = useState<RankingMode>("mandiri");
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

  const deletePlayerRuns = (playerName: string, mode: RankingMode) => {
    setProgress((current) => {
      const runs = current.runs.filter((run) => !(run.mode === mode && run.playerName.toLocaleLowerCase() === playerName.toLocaleLowerCase()));
      return {
        points: runs.reduce((total, run) => total + run.points, 0),
        games: runs.length,
        best: runs.reduce((best, run) => Math.max(best, run.points), 0),
        runs,
      };
    });
  };

  // Buka tab latihan dan pilih topik terakhir sebagai latihan yang bisa dilanjutkan.
  const playQuiz = (id?: string) => {
    setQuizTopic(id ?? progress.runs[0]?.topicId ?? null);
    setQuizKey((k) => k + 1);
    setTab("kuis");
  };

  const go = (t: Tab) => (t === "kuis" ? playQuiz() : setTab(t));
  const openLeaderboard = (mode: RankingMode) => {
    setRankingMode(mode);
    setTab("peringkat");
  };

  return (
    <div className={`app ${tab === "beranda" ? "home-mode" : ""} ${tab === "tantangan" ? "challenge-mode" : ""}`}>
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
        <div className="side-card">💡 <b>Tips</b><p>Baca soal dengan tenang, lalu pilih jawaban yang paling tepat.</p></div>
      </aside>

      <header className="topbar">
        <div className="brand"><span className="logo">D</span><b>DOLAN PTI</b></div>
        <div className="chips">{onBackToMenu && <button className="chip" onClick={onBackToMenu} aria-label="Menu Utama">🏠</button>}<span className="chip">🔥 {USER.streak}</span><span className="chip">⭐ {progress.points.toLocaleString("id-ID")}</span></div>
      </header>

      <main className={`main ${tab === "beranda" ? "home-main" : ""} ${tab === "kuis" ? "quiz-main" : ""} ${tab === "tantangan" ? "arena-main" : ""}`}>
        {tab === "beranda" && <Beranda progress={progress} playerName={name} onPlay={(topicId) => playQuiz(topicId)} onChallenge={() => setTab("tantangan")} onNavigate={go} />}
        {tab === "kuis" && <Kuis key={quizKey} initialTopic={quizTopic} onComplete={recordQuiz} onOpenLeaderboard={() => openLeaderboard("mandiri")} />}
        {tab === "tantangan" && <ChallengeArena playerName={name} onExit={() => setTab("beranda")} onComplete={recordQuiz} onOpenLeaderboard={() => openLeaderboard("tim")} />}
        {tab === "peringkat" && <Peringkat progress={progress} initialMode={rankingMode} onDeletePlayer={deletePlayerRuns} />}
        {tab === "profil" && <Profil progress={progress} />}
      </main>

      <nav className="bottomnav">
        {NAV.map((n) => (
          <button key={n.id} className={tab === n.id ? "active" : ""} onClick={() => go(n.id)}>
            <span><NavIcon id={n.id} /></span><small>{n.label}</small>
          </button>
        ))}
      </nav>
    </div>
  );
};

export default Dashboard;

