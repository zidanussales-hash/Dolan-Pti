
import { useState, type ChangeEvent } from "react";
import SplashScreen from "./components/SplashScreen";
import "./App.css";

type Role = "guru" | "siswa";
type Page =
  | "Beranda"
  | "Bank Soal"
  | "Tambah Soal"
  | "Sesi"
  | "Buat Permainan"
  | "Kelas"
  | "Laporan"
  | "Peringkat"
  | "Pengaturan"
  | "Profil";

const menus: { name: Page; icon: string }[] = [
  { name: "Beranda", icon: "🏡" },
  { name: "Bank Soal", icon: "📚" },
  { name: "Tambah Soal", icon: "✏️" },
  { name: "Sesi", icon: "🎮" },
  { name: "Buat Permainan", icon: "🧩" },
  { name: "Kelas", icon: "👨‍🎓" },
  { name: "Laporan", icon: "📊" },
  { name: "Pengaturan", icon: "⚙️" },
  { name: "Profil", icon: "👤" },
];

const questions = [
  {
    question: "Apa kepanjangan dari HTML?",
    options: [
      "HyperText Markup Language",
      "HighText Machine Language",
      "Home Tool Markup Language",
      "Hyper Transfer Main Link",
    ],
    answer: 0,
  },
  {
    question: "Manakah bahasa untuk mengatur tampilan halaman web?",
    options: ["Python", "CSS", "SQL", "PHP"],
    answer: 1,
  },
  {
    question: "Apa fungsi JavaScript?",
    options: [
      "Menyimpan gambar",
      "Mengatur jaringan",
      "Membuat halaman web interaktif",
      "Menghapus browser",
    ],
    answer: 2,
  },
];

function App() {
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<Role>("guru");
  const [page, setPage] = useState<Page>("Beranda");
  const [game, setGame] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [room, setRoom] = useState("");
  const [joined, setJoined] = useState(false);
  const [newQuestion, setNewQuestion] = useState("");
  const [toast, setToast] = useState("");
  const [profileName] = useState(() => localStorage.getItem("dolan-profile-name") || "Sobat Dolan");
  const [profilePhoto, setProfilePhoto] = useState(() => localStorage.getItem("dolan-profile-photo") || "");

  if (loading) {
    return (
      <SplashScreen
        duration={3000}
        onFinish={() => setLoading(false)}
      />
    );
  }

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2500);
  };

  const handleProfilePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const isImage = file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(file.name);
    if (!isImage) {
      notify("Pilih file gambar untuk foto profil.");
      input.value = "";
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      notify("Ukuran gambar maksimal 20 MB.");
      input.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      input.value = "";
      notify("Foto gagal dibaca. Coba pilih gambar lain.");
    };
    reader.onload = () => {
      const originalPhoto = typeof reader.result === "string" ? reader.result : "";
      if (!originalPhoto) {
        input.value = "";
        notify("Foto gagal dibaca. Coba pilih gambar lain.");
        return;
      }

      // Tampilkan file yang dipilih lebih dulu; kompresi berikutnya hanya mengecilkan penyimpanan.
      setProfilePhoto(originalPhoto);
      const image = new Image();
      image.onerror = () => {
        input.value = "";
        notify("Format gambar ini tidak didukung browser. Coba JPG atau PNG.");
      };
      image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 512 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas is unavailable");
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const compressedPhoto = canvas.toDataURL("image/jpeg", 0.82);
        setProfilePhoto(compressedPhoto);
        try {
          localStorage.setItem("dolan-profile-photo", compressedPhoto);
          notify("Foto profil berhasil diperbarui!");
        } catch {
          notify("Foto terpasang, tetapi penyimpanan browser penuh.");
        }
      } catch {
        // Foto asli sudah tampil; tetap biarkan pengguna memakai foto tersebut.
        notify("Foto tampil, tetapi gagal dikompres untuk penyimpanan.");
      } finally {
        input.value = "";
      }
      };
      image.src = originalPhoto;
    };
    reader.readAsDataURL(file);
  };

  const startGame = () => {
    setGame(true);
    setQuestionIndex(0);
    setScore(0);
    setSelected(null);
  };

  const nextQuestion = () => {
    if (selected === null) return;

    if (selected === questions[questionIndex].answer) {
      setScore(score + 100);
    }

    if (questionIndex < questions.length - 1) {
      setQuestionIndex(questionIndex + 1);
      setSelected(null);
    } else {
      setGame(false);
      setPage("Laporan");
      notify("Permainan selesai! 🎉");
    }
  };

  const changeRole = (value: Role) => {
    setRole(value);
    setPage("Beranda");
    setGame(false);
  };

  const content = () => {
    if (game) {
      const q = questions[questionIndex];

      return (
        <section className="game-screen">
          <button className="back-button" onClick={() => setGame(false)}>
            ← Keluar permainan
          </button>
          <div className="game-card">
            <span className="game-label">🎮 DOLAN QUIZ</span>
            <h2>Petualangan Belajar</h2>
            <div className="progress-track">
              <div
                style={{
                  width: `${((questionIndex + 1) / questions.length) * 100}%`,
                }}
              />
            </div>
            <p className="question-number">
              Pertanyaan {questionIndex + 1} dari {questions.length}
            </p>
            <h3>{q.question}</h3>
            <div className="answer-list">
              {q.options.map((option, index) => (
                <button
                  key={option}
                  className={`answer-option ${selected === index ? "active" : ""}`}
                  onClick={() => setSelected(index)}
                >
                  <b>{String.fromCharCode(65 + index)}</b>
                  {option}
                </button>
              ))}
            </div>
            <button
              className="primary-button"
              disabled={selected === null}
              onClick={nextQuestion}
            >
              {questionIndex === questions.length - 1
                ? "Selesaikan permainan"
                : "Jawaban berikutnya →"}
            </button>
          </div>
        </section>
      );
    }

    if (role === "siswa") {
      if (page === "Profil") {
        return <ProfileShowcase name={profileName || "Sobat Dolan"} photo={profilePhoto} onPhotoChange={handleProfilePhotoChange} onRemovePhoto={() => { localStorage.removeItem("dolan-profile-photo"); setProfilePhoto(""); notify("Foto profil dihapus."); }} />;
      }

      if (page === "Peringkat") {
        return (
          <section className="student-ranking-page">
            <SectionTitle title="Peringkat 🏆" subtitle="Terus bermain dan kumpulkan poin untuk naik peringkat." />
            <div className="ranking-highlight"><span>🏅</span><div><b>Papan peringkat</b><small>Skor permainanmu: {score} poin</small></div></div>
            <div className="content-card ranking-empty"><span>🌟</span><h3>Perjalananmu baru dimulai!</h3><p>Selesaikan kuis untuk mengumpulkan poin dan melihat progresmu di sini.</p><button className="primary-button" onClick={startGame}>Mulai kuis →</button></div>
          </section>
        );
      }

      return (
        <section className="student-home">
          <div className="student-hero">
            <span>🌈 DUNIA BELAJAR DOLAN</span>
            <h1>Halo, Pejuang Ilmu! 👋</h1>
            <p>Siap bermain sambil belajar hari ini?</p>
            <div className="student-decoration">🎮 ⭐ 🎯</div>
            <button className="student-profile-link" onClick={() => setPage("Profil")}>👤 Lihat profil →</button>
          </div>

          <div className="student-card">
            <h2>🚀 Gabung Permainan</h2>
            <p>Masukkan kode yang diberikan oleh guru.</p>
            <input
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Masukkan kode permainan"
            />
            <button
              className="primary-button"
              onClick={() => {
                if (!room.trim()) {
                  notify("Masukkan kode permainan terlebih dahulu.");
                  return;
                }
                setJoined(true);
                notify("Berhasil bergabung dalam simulasi!");
              }}
            >
              Gabung Sekarang →
            </button>
            {joined && (
              <div className="success-message">
                🎉 Kamu sudah bergabung dengan kode {room.toUpperCase()}.
                <button onClick={startGame}>Mulai permainan contoh</button>
              </div>
            )}
          </div>

          <div className="student-card">
            <h2>🏆 Prestasi Belajarku</h2>
            <div className="student-stats">
              <div><b>120</b><span>⭐ Poin</span></div>
              <div><b>5</b><span>🎮 Permainan</span></div>
              <div><b>3</b><span>🏅 Lencana</span></div>
            </div>
          </div>
        </section>
      );
    }

    switch (page) {
      case "Bank Soal":
        return (
          <section>
            <SectionTitle title="Bank Soal 📚" subtitle="Kelola kumpulan soal pembelajaran." />
            {questions.map((q, i) => (
              <div className="content-card" key={q.question}>
                <span className="number-tag">SOAL {i + 1}</span>
                <h3>{q.question}</h3>
                <p>{q.options.length} pilihan jawaban</p>
                <button className="small-button" onClick={() => notify("Soal siap ditinjau.")}>
                  Lihat soal
                </button>
              </div>
            ))}
          </section>
        );

      case "Tambah Soal":
        return (
          <section>
            <SectionTitle title="Tambah Soal ✏️" subtitle="Buat pertanyaan baru untuk siswa." />
            <div className="content-card form-card">
              <label>Pertanyaan</label>
              <textarea
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder="Tuliskan pertanyaan di sini..."
              />
              <button
                className="primary-button"
                onClick={() => {
                  if (!newQuestion.trim()) {
                    notify("Pertanyaan belum diisi.");
                    return;
                  }
                  notify("Contoh soal berhasil disiapkan.");
                  setNewQuestion("");
                }}
              >
                Simpan soal
              </button>
            </div>
          </section>
        );

      case "Sesi":
        return (
          <section>
            <SectionTitle title="Sesi Permainan 🎮" subtitle="Kelola aktivitas belajar." />
            <div className="content-card">
              <h3>Sesi Pemrograman Web II</h3>
              <p>Kode sesi: <b>DOLAN26</b></p>
              <span className="status-pill">Simulasi tersedia</span>
              <button className="primary-button" onClick={startGame}>
                Mulai simulasi permainan
              </button>
            </div>
          </section>
        );

      case "Buat Permainan":
        return (
          <section>
            <SectionTitle title="Buat Permainan 🧩" subtitle="Pilih aktivitas belajar yang menyenangkan." />
            <div className="feature-grid">
              {["Rebut Sawah 🌾", "Kuis Pintar 🧠", "Tebak Gambar 🖼️", "Petualangan ⭐"].map((item) => (
                <button className="feature-card" key={item} onClick={() => {
                  notify(`${item} dipilih.`);
                  startGame();
                }}>
                  <span>{item}</span>
                  <small>Mulai membuat permainan →</small>
                </button>
              ))}
            </div>
          </section>
        );

      case "Kelas":
        return (
          <section>
            <SectionTitle title="Kelola Kelas 👨‍🎓" subtitle="Daftar kelas pembelajaran." />
            <div className="content-card">
              <h3>Kelas VII A</h3>
              <p>24 siswa • Teknologi Informasi</p>
              <button className="small-button" onClick={() => notify("Daftar siswa masih menggunakan data contoh.")}>Lihat kelas</button>
            </div>
            <div className="content-card">
              <h3>Kelas VII B</h3>
              <p>28 siswa • Teknologi Informasi</p>
              <button className="small-button" onClick={() => notify("Daftar siswa masih menggunakan data contoh.")}>Lihat kelas</button>
            </div>
          </section>
        );

      case "Laporan":
        return <ReportPage score={score} />;

      case "Pengaturan":
        return (
          <section>
            <SectionTitle title="Pengaturan ⚙️" subtitle="Atur tampilan aplikasi." />
            <div className="content-card">
              <h3>Identitas Aplikasi</h3>
              <p>DOLAN PTI – Digital Learning Arena</p>
              <button className="small-button" onClick={() => changeRole("siswa")}>Lihat mode siswa</button>
            </div>
          </section>
        );

      case "Profil":
        return <ProfileShowcase name="Sobat Dolan" photo={profilePhoto} onPhotoChange={handleProfilePhotoChange} onRemovePhoto={() => { localStorage.removeItem("dolan-profile-photo"); setProfilePhoto(""); notify("Foto profil dihapus."); }} />;

      default:
        return (
          <section>
            <div className="welcome-banner">
              <div>
                <span>SELAMAT DATANG DI DOLAN PTI</span>
                <h1>Belajar Jadi Petualangan! 🌟</h1>
                <p>Kelola pembelajaran dan ciptakan pengalaman belajar yang menyenangkan.</p>
                <button onClick={() => setPage("Buat Permainan")}>
                  Mulai petualangan →
                </button>
              </div>
              <div className="welcome-art">🎓<br />🌈</div>
            </div>

            <SectionTitle title="Menu Pembelajaran" subtitle="Pilih fitur yang ingin kamu gunakan." />

            <div className="feature-grid">
              {menus.slice(1).map((item) => (
                <button
                  className="feature-card"
                  key={item.name}
                  onClick={() => setPage(item.name)}
                >
                  <span className="feature-icon">{item.icon}</span>
                  <b>{item.name}</b>
                  <small>Buka fitur →</small>
                </button>
              ))}
            </div>
          </section>
        );
    }
  };

  return (
    <div className={`app-shell ${role === "siswa" ? "student-mode" : ""}`}>
      <header className="topbar">
        <button className="brand" onClick={() => setPage("Beranda")}>
          <span className="brand-icon">{role === "siswa" ? "D" : "🎓"}</span>
          <span>DOLAN <small>PTI</small></span>
        </button>

        <div className="role-switch">
          <button className={role === "guru" ? "chosen" : ""} onClick={() => changeRole("guru")}>
            👩‍🏫 Guru
          </button>
          <button className={role === "siswa" ? "chosen" : ""} onClick={() => changeRole("siswa")}>
            📱 Siswa
          </button>
        </div>
      </header>

      <div className="app-layout">
        {role === "guru" && (
          <aside className={`sidebar ${page === "Profil" ? "profile-sidebar" : ""}`}>
            <div className="profile">
              <div className="avatar">👩‍🏫</div>
              <div><b>Guru DOLAN</b><small>Pengelola pembelajaran</small></div>
            </div>
            <p className="menu-caption">MENU UTAMA</p>
            {menus.map((item) => (
              <button
                key={item.name}
                className={`nav-item ${page === item.name ? "selected" : ""}`}
                onClick={() => setPage(item.name)}
              >
                <span>{item.icon}</span>{item.name}
              </button>
            ))}
            <div className="sidebar-bottom">🌱 Belajar • Bermain • Bertumbuh</div>
          </aside>
        )}

        <main className="main-content">
          {role === "guru" && page !== "Profil" && (
            <div className="page-heading">
              <div>
                <span>AREA GURU / {page.toUpperCase()}</span>
                <h2>{page}</h2>
              </div>
              <div className="heading-decoration">☀️</div>
            </div>
          )}
          {content()}
          <footer>© 2026 DOLAN PTI • Belajar Jadi Petualangan</footer>
        </main>
      </div>

      {role === "siswa" && (
        <nav className="mobile-nav">
          <button className={page === "Beranda" && !game ? "active" : ""} onClick={() => { setGame(false); setPage("Beranda"); setJoined(false); }}>🏡<small>Beranda</small></button>
          <button className={game ? "active" : ""} onClick={() => { setPage("Beranda"); setRoom(""); startGame(); }}>🎮<small>Kuis</small></button>
          <button className={page === "Peringkat" ? "active" : ""} onClick={() => { setGame(false); setPage("Peringkat"); }}>🏆<small>Peringkat</small></button>
          <button className={page === "Profil" ? "active" : ""} onClick={() => { setGame(false); setPage("Profil"); }}>🙂<small>Profil</small></button>
        </nav>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className="section-title"><h2>{title}</h2><p>{subtitle}</p></div>;
}

function Stat({ value, label, icon }: { value: string; label: string; icon: string }) {
  return <div className="stat-card"><span>{icon}</span><b>{value}</b><small>{label}</small></div>;
}

const reportRows = [
  { name: "Raka Putra", classroom: "VII A", activity: "Kuis HTML & CSS", score: 92, status: "Selesai" },
  { name: "Nadia Putri", classroom: "VII A", activity: "Kuis HTML & CSS", score: 88, status: "Selesai" },
  { name: "Dimas Saputra", classroom: "VII B", activity: "Logika Dasar", score: 80, status: "Selesai" },
  { name: "Salsa Ananda", classroom: "VII B", activity: "Logika Dasar", score: 76, status: "Selesai" },
];

function ReportPage({ score }: { score: number }) {
  const [period, setPeriod] = useState("Semua periode");
  const average = Math.round(reportRows.reduce((sum, row) => sum + row.score, 0) / reportRows.length);
  const exportCsv = () => {
    const lines = [
      ["Nama siswa", "Kelas", "Aktivitas", "Nilai", "Status"],
      ...reportRows.map((row) => [row.name, row.classroom, row.activity, String(row.score), row.status]),
    ];
    const csv = lines.map((line) => line.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "laporan-dolan-pti.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="report-page">
      <SectionTitle title="Laporan Hasil 📊" subtitle="Pantau hasil dan aktivitas belajar siswa." />
      <div className="report-toolbar">
        <label>Periode laporan
          <select value={period} onChange={(event) => setPeriod(event.target.value)}>
            <option>Semua periode</option><option>7 hari terakhir</option><option>30 hari terakhir</option>
          </select>
        </label>
        <button className="report-export" onClick={exportCsv}>⬇️ Unduh CSV</button>
      </div>
      <div className="stats-grid report-stats">
        <Stat value={String(reportRows.length)} label="Siswa mengerjakan" icon="👨‍🎓" />
        <Stat value={`${average}%`} label="Rata-rata nilai" icon="⭐" />
        <Stat value={String(reportRows.length)} label="Aktivitas selesai" icon="🎮" />
      </div>
      <div className="report-card">
        <div className="report-card-heading"><div><h2>Hasil belajar siswa</h2><p>{period} · Data demonstrasi</p></div><span>📈</span></div>
        <div className="report-table-wrap">
          <table className="report-table">
            <thead><tr><th>Nama siswa</th><th>Kelas</th><th>Aktivitas</th><th>Nilai</th><th>Status</th></tr></thead>
            <tbody>{reportRows.map((row) => <tr key={row.name}>
              <td><b>{row.name}</b></td><td>{row.classroom}</td><td>{row.activity}</td>
              <td><span className="report-score">{row.score}</span></td><td><span className="report-status">{row.status}</span></td>
            </tr>)}</tbody>
          </table>
        </div>
        <div className="report-note">💡 Skor permainan saat ini: <b>{score} poin</b>. Data laporan masih berupa contoh dan belum terhubung ke penyimpanan siswa.</div>
      </div>
    </section>
  );
}

const profileBadges = [
  { icon: "🥇", label: "Peraih medali" },
  { icon: "🔥", label: "Rajin bermain" },
  { icon: "⭐", label: "Bintang kelas" },
  { icon: "🧠", label: "Pemikir hebat" },
  { icon: "🚀", label: "Melaju cepat" },
  { icon: "🎯", label: "Tepat sasaran" },
  { icon: "💡", label: "Penuh ide" },
  { icon: "🏆", label: "Juara Dolan" },
];

function ProfileShowcase({
  name,
  photo,
  onPhotoChange,
  onRemovePhoto,
}: {
  name: string;
  photo: string;
  onPhotoChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemovePhoto: () => void;
}) {
  return (
    <section className="profile-showcase-page">
      <h1 className="profile-showcase-title"><span aria-hidden="true">🙂</span> Profil</h1>
      <div className="profile-showcase-card">
        <div className="showcase-avatar">
          <span className="showcase-avatar-fallback" aria-hidden="true">🦉</span>
          {photo && <img key={photo} src={photo} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
          <input className="profile-file-input" id="profile-photo-input" type="file" accept="image/*" onChange={onPhotoChange} />
          <label className="showcase-avatar-edit" htmlFor="profile-photo-input" aria-label="Ganti foto profil" title="Ganti foto profil">📷</label>
        </div>
        <h2 className="showcase-player-name">{name}</h2>
        <p className="showcase-player-level">Level 7 · 2.450 XP</p>
        <h3 className="showcase-badges-title">Lencana</h3>
        <div className="showcase-badges">
          {profileBadges.map((badge) => (
            <div className="showcase-badge" key={badge.label} title={badge.label} aria-label={badge.label}>
              <span aria-hidden="true">{badge.icon}</span>
            </div>
          ))}
        </div>
                {photo && <button className="showcase-remove-photo" onClick={onRemovePhoto}>Hapus foto profil</button>}
      </div>
    </section>
  );
}

export default App;
