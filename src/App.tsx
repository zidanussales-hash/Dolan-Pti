import { useEffect, useState, type FC, type FormEvent } from "react";
import SplashScreen from "./components/SplashScreen";
import StudentDashboard, { type PlayRecord } from "./components/StudentDashboard";
import PracticeQuiz from "./components/PracticeQuiz";
import RebutSawah from "./components/RebutSawah";
import "./App.css";

type Page = "menu" | "settings" | "dashboard" | "account" | "quiz" | "arena";
type MenuButtonId = "settings" | "play" | "account";
const PROGRESS_KEY = "dolan-pti-play-records";

const readProgress = (): PlayRecord[] => {
  try {
    const saved = window.localStorage.getItem(PROGRESS_KEY);
    return saved ? JSON.parse(saved) as PlayRecord[] : [];
  } catch {
    return [];
  }
};

const App: FC = () => {
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState<Page>("menu");
  const [musicOn, setMusicOn] = useState(true);
  const [effectsOn, setEffectsOn] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [exerciseId, setExerciseId] = useState("math");
  const [records, setRecords] = useState<PlayRecord[]>(readProgress);
  const [popping, setPopping] = useState<MenuButtonId | null>(null);

  useEffect(() => {
    try { window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(records)); } catch { /* progress remains available for this session */ }
  }, [records]);

  if (loading) return <SplashScreen duration={3000} onFinish={() => setLoading(false)} />;

  // Animasi klik tombol menu: jalankan "pop", lalu pindah halaman setelah animasi selesai
  const tapAndGo = (id: MenuButtonId, action: () => void) => {
    if (popping) return; // cegah klik ganda saat animasi berjalan
    setPopping(id);
    window.setTimeout(() => {
      setPopping(null);
      action();
    }, 280);
  };

  const submitLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSignedIn(true);
    setPage("dashboard");
  };
  const studentName = signedIn && email
    ? (email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()) || "Teman Dolan")
    : "Teman Dolan";
  const finishExercise = (result: Omit<PlayRecord, "playedAt">) => {
    setRecords((current) => [...current, { ...result, playedAt: Date.now() }]);
    setPage("dashboard");
  };

  if (page === "dashboard") return <StudentDashboard studentName={studentName} email={email} signedIn={signedIn} records={records} onExit={() => setPage("menu")} onPlayArena={() => setPage("arena")} onPlayExercise={(id) => { setExerciseId(id); setPage("quiz"); }} onOpenProfile={() => setPage("account")} />;
  if (page === "quiz") return <PracticeQuiz exerciseId={exerciseId} onBack={() => setPage("dashboard")} onFinish={finishExercise} />;
  if (page === "arena") return <><button type="button" onClick={() => setPage("dashboard")} style={{ position: "fixed", top: 12, left: 12, zIndex: 60 }}>← Kembali</button><RebutSawah /></>;

  return <main className="game-shell">
    {page === "menu" ? <section className="main-menu" aria-label="Menu utama Dolan PTI">
      <img className="menu-art" src="/menu-dolan.png" alt="Ilustrasi Dolan PTI dengan logo, maskot, dan latar awan" />
      <div className="menu-actions">
        <button className={`menu-action${popping === "settings" ? " is-popping" : ""}`} onClick={() => tapAndGo("settings", () => setPage("settings"))} aria-label="Pengaturan"><img src="/pengaturan.png" alt="" draggable={false} /></button>
        <button className={`menu-action menu-action-play${popping === "play" ? " is-popping" : ""}`} onClick={() => tapAndGo("play", () => setPage("dashboard"))} aria-label="Play, buka dashboard"><img src="/play.png" alt="" draggable={false} /></button>
        <button className={`menu-action${popping === "account" ? " is-popping" : ""}`} onClick={() => tapAndGo("account", () => setPage("account"))} aria-label="Profil dan akun"><img src="/akun.png" alt="" draggable={false} /></button>
      </div>
    </section> : <section className="subpage">
      <header className="subpage-header"><button className="back-button" onClick={() => setPage("menu")} aria-label="Kembali ke menu utama">←</button><div><span className="eyebrow">DOLAN PTI</span><h1>{page === "settings" ? "Pengaturan" : "Profil & Akun"}</h1></div></header>
      {page === "settings" && <div className="panel settings-panel"><p className="panel-intro">Atur suasana bermainmu.</p><label className="setting-row"><span><strong>Musik</strong><small>Musik latar permainan</small></span><input type="checkbox" checked={musicOn} onChange={(event) => setMusicOn(event.target.checked)} /></label><label className="setting-row"><span><strong>Efek suara</strong><small>Suara tombol dan permainan</small></span><input type="checkbox" checked={effectsOn} onChange={(event) => setEffectsOn(event.target.checked)} /></label></div>}
      {page === "account" && <div className="panel profile-panel">{signedIn ? <><div className="avatar">😊</div><h2>Halo, {studentName}!</h2><p className="profile-email">{email}</p><p className="success-note">Akun ini tersimpan untuk sesi ini.</p><button className="secondary-button" onClick={() => { setSignedIn(false); setEmail(""); }}>Keluar</button></> : <><div className="avatar">👋</div><h2>Selamat datang!</h2><p>Masuk untuk melihat profil dan menyimpan kemajuanmu.</p><form className="login-form" onSubmit={submitLogin}><label htmlFor="account-email">Email</label><input id="account-email" type="email" autoComplete="email" placeholder="nama@email.com" required value={email} onChange={(event) => setEmail(event.target.value)} /><label htmlFor="account-password">Kata sandi</label><input id="account-password" type="password" autoComplete="current-password" placeholder="Masukkan kata sandi" minLength={4} required /><button className="primary-button" type="submit">Masuk <span>→</span></button></form><p className="demo-note">Form ini menampilkan alur masuk lokal. Belum terhubung ke layanan akun.</p></>}</div>}
      <button className="home-link" onClick={() => setPage("menu")}>⌂ <span>Menu utama</span></button>
    </section>}
  </main>;
};

export default App;
