import { useEffect, useMemo, useState, type FC, type FormEvent } from "react";
import "./StudentDashboard.css";

export interface PlayRecord {
  playedAt: number;
  points: number;
  correct: number;
  total: number;
}

interface StudentDashboardProps {
  studentName: string;
  email: string;
  signedIn: boolean;
  records: PlayRecord[];
  onExit: () => void;
  onPlayArena: () => void;
  onPlayExercise: (exerciseId: string) => void;
  onOpenProfile: () => void;
}

const exercises = [
  { id: "math", chapter: "Bab 3", title: "Barisan dan deret", subject: "Matematika", count: "3 soal", color: "peach" },
  { id: "biology", chapter: "Bab 2", title: "Sistem gerak manusia", subject: "Biologi", count: "3 soal", color: "mint" },
];

type Tab = "home" | "practice" | "rank" | "profile";

const StudentDashboard: FC<StudentDashboardProps> = ({ studentName, email, signedIn, records, onExit, onPlayArena, onPlayExercise, onOpenProfile }) => {
  const [tab, setTab] = useState<Tab>("home");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [roomOpen, setRoomOpen] = useState(false);
  const [roomCode, setRoomCode] = useState("");
  const [roomMessage, setRoomMessage] = useState("");
  const [weekAgo, setWeekAgo] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setWeekAgo(Date.now() - 7 * 24 * 60 * 60 * 1000), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const stats = useMemo(() => {
    const weekly = records.filter((record) => record.playedAt >= weekAgo);
    const correct = weekly.reduce((sum, record) => sum + record.correct, 0);
    const total = weekly.reduce((sum, record) => sum + record.total, 0);
    const points = weekly.reduce((sum, record) => sum + record.points, 0);
    return { points, plays: weekly.length, accuracy: total > 0 ? Math.round((correct / total) * 100) : null };
  }, [records, weekAgo]);

  const submitRoomCode = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRoomMessage("Belum tersambung ke layanan kelas, jadi kode ini belum dapat diverifikasi.");
  };

  const showRoomForm = () => {
    setRoomOpen((open) => !open);
    setRoomMessage("");
  };

  return (
    <main className="student-app">
      <div className="student-content">
        <header className="student-header">
          <button className="student-back" onClick={onExit} aria-label="Kembali ke menu utama">‹</button>
          <div className="student-avatar" aria-hidden="true">🎓</div>
          <div className="student-welcome"><p>{signedIn ? "Profil siswa" : "Selamat datang di Dolan PTI"}</p><h1>Hai, {studentName}</h1><span>{signedIn ? email : "Yuk mulai petualangan belajarmu"}</span></div>
          <button className={`notification-button${notificationsOpen ? " active" : ""}`} onClick={() => setNotificationsOpen((open) => !open)} aria-label="Notifikasi" aria-expanded={notificationsOpen}>
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
          </button>
        </header>

        {notificationsOpen && <section className="notification-panel" role="status"><strong>Notifikasi</strong><p>Belum ada notifikasi baru. Aktivitas belajarmu akan muncul di sini.</p></section>}

        {tab === "home" && <>
          <section className="active-class-card">
            <div className="class-status"><i /> Belum ada kelas aktif</div>
            <h2>Tantangan kelasmu<br />menanti!</h2>
            <p>Gabung dengan kode room dari guru untuk bermain bersama teman sekelas.</p>
            <button className="join-class-button" onClick={showRoomForm}>Gabung sekarang <span aria-hidden="true">→</span></button>
          <button className="tab-cta" onClick={onPlayArena}>Main Rebut Sawah</button>
          </section>

          <button className="room-prompt" onClick={showRoomForm} aria-expanded={roomOpen}>
            <span className="room-icon" aria-hidden="true">⌗</span><span className="room-copy"><strong>Punya kode room?</strong><small>Ketik kode untuk bergabung ke kelas</small></span><span className="room-arrow" aria-hidden="true">{roomOpen ? "⌄" : "→"}</span>
          </button>
          {roomOpen && <form className="room-form" onSubmit={submitRoomCode}><label htmlFor="room-code">Kode room</label><div><input id="room-code" value={roomCode} onChange={(event) => { setRoomCode(event.target.value.toUpperCase()); setRoomMessage(""); }} placeholder="Contoh: ABC123" required minLength={4} maxLength={12} /><button type="submit">Periksa kode</button></div>{roomMessage && <p role="status">{roomMessage}</p>}</form>}

          <section className="stats-grid" aria-label="Statistik minggu ini">
            <article className="stat-card points-stat"><div>Poin minggu ini <span>★</span></div><strong>{stats.points}</strong><small>{stats.plays ? `Dari ${stats.plays} latihan minggu ini` : "Main latihan untuk mengumpulkan poin"}</small></article>
            <article className="stat-card rank-stat"><div>Peringkat kelas <span>🏆</span></div><strong>—</strong><small>Gabung kelas untuk melihat peringkat</small></article>
            <article className="stat-card accuracy-stat"><div>Akurasi <span>◎</span></div><strong>{stats.accuracy === null ? "—" : `${stats.accuracy}%`}</strong><small>{stats.accuracy === null ? "Belum ada jawaban minggu ini" : "Jawaban benar minggu ini"}</small></article>
          </section>

          <PracticeSection onAll={() => setTab("practice")} onPlay={onPlayExercise} compact />
        </>}

        {tab === "practice" && <section className="tab-page"><div className="section-heading"><div><span className="section-kicker">AYO BERLATIH</span><h2>Latihan mandiri</h2></div></div><PracticeSection onAll={() => undefined} onPlay={onPlayExercise} /></section>}

        {tab === "rank" && <section className="tab-page empty-tab"><div className="empty-icon">🏆</div><span className="section-kicker">PERINGKAT</span><h2>Belum ada peringkat kelas</h2><p>Masuk ke kelas dengan kode room untuk melihat posisi dan membandingkan poin bersama teman.</p><button className="tab-cta" onClick={() => { setTab("home"); setRoomOpen(true); }}>Masukkan kode room</button></section>}

        {tab === "profile" && <section className="tab-page profile-tab"><div className="large-student-avatar">🎓</div><span className="section-kicker">PROFIL SISWA</span><h2>{studentName}</h2><p>{signedIn ? email : "Kamu sedang bermain tanpa masuk akun."}</p><div className="profile-summary"><span>Total poin dari latihan</span><strong>{records.reduce((sum, record) => sum + record.points, 0)}</strong></div><button className="tab-cta" onClick={onOpenProfile}>{signedIn ? "Lihat akun" : "Masuk akun"}</button></section>}
      </div>

      <nav className="student-nav" aria-label="Navigasi dashboard">
        <NavButton active={tab === "home"} icon="home" label="Beranda" onClick={() => setTab("home")} />
        <NavButton active={tab === "practice"} icon="practice" label="Latihan" onClick={() => setTab("practice")} />
        <NavButton active={tab === "rank"} icon="rank" label="Peringkat" onClick={() => setTab("rank")} />
        <NavButton active={tab === "profile"} icon="profile" label="Profil" onClick={() => setTab("profile")} />
      </nav>
    </main>
  );
};

const PracticeSection: FC<{ onAll: () => void; onPlay: (id: string) => void; compact?: boolean }> = ({ onAll, onPlay, compact = false }) => (
  <section className="practice-section">
    <div className="practice-heading"><h2><i />Latihan mandiri</h2>{compact && <button onClick={onAll}>Semua <span>›</span></button>}</div>
    <div className="exercise-list">{exercises.map((exercise) => <article className="exercise-card" key={exercise.id}>
      <div className={`chapter-badge ${exercise.color}`}>{exercise.chapter}</div><div className="exercise-copy"><strong>{exercise.title}</strong><span>{exercise.subject} · {exercise.count}</span></div><button className="play-exercise" onClick={() => onPlay(exercise.id)}>Main</button>
    </article>)}</div>
  </section>
);

const NavButton: FC<{ active: boolean; icon: "home" | "practice" | "rank" | "profile"; label: string; onClick: () => void }> = ({ active, icon, label, onClick }) => <button className={`nav-item${active ? " selected" : ""}`} onClick={onClick} aria-current={active ? "page" : undefined}>
  <svg aria-hidden="true" viewBox="0 0 24 24">{icon === "home" ? <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /> : icon === "practice" ? <><path d="M8 6h12M8 12h12M8 18h12" /><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></> : icon === "rank" ? <><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4M12 13v5m-4 2h8" /></> : <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>}</svg><small>{label}</small>
</button>;

export default StudentDashboard;
