import { useEffect, useRef, useState, type FC } from "react";
import { DolanApiError, joinRoom, loginStudent, type RoomSession, type StudentSession } from "../services/dolanApi";
import "./DolanArena.css";

type Question = { text: string; options: string[]; answer: number; explanation: string };
const QUESTIONS: Question[] = [
  { text: "Berapakah hasil 8 × 7?", options: ["54", "56", "63", "48"], answer: 1, explanation: "8 × 7 = 56." },
  { text: "Pola bilangan 3, 6, 9, 12, ... dilanjutkan dengan?", options: ["14", "15", "16", "18"], answer: 1, explanation: "Setiap bilangan bertambah 3, jadi berikutnya 15." },
  { text: "Jumlah 10 suku pertama deret 2 + 4 + 6 + ... adalah?", options: ["100", "110", "120", "90"], answer: 1, explanation: "S10 = 10/2 × (2 × 2 + 9 × 2) = 5 × 22 = 110." },
  { text: "Hasil dari 144 ÷ 12 adalah?", options: ["10", "11", "12", "14"], answer: 2, explanation: "144 dibagi 12 sama dengan 12." },
  { text: "Bilangan prima terkecil adalah?", options: ["0", "1", "2", "3"], answer: 2, explanation: "2 adalah bilangan prima terkecil dan satu-satunya bilangan prima genap." },
  { text: "Berapakah 25% dari 200?", options: ["25", "40", "50", "75"], answer: 2, explanation: "25% = 1/4, dan 1/4 × 200 = 50." },
  { text: "Jika x + 9 = 15, nilai x adalah?", options: ["5", "6", "7", "8"], answer: 1, explanation: "Kurangi kedua sisi dengan 9: x = 15 − 9 = 6." },
  { text: "Keliling persegi dengan sisi 6 cm adalah?", options: ["12 cm", "18 cm", "24 cm", "36 cm"], answer: 2, explanation: "Keliling persegi = 4 × sisi = 4 × 6 = 24 cm." },
  { text: "Pola 1, 4, 9, 16, ... dilanjutkan dengan?", options: ["20", "24", "25", "26"], answer: 2, explanation: "Pola ini adalah kuadrat bilangan: 1², 2², 3², 4², lalu 5² = 25." },
  { text: "Berapakah hasil 3² + 4²?", options: ["7", "12", "25", "49"], answer: 2, explanation: "3² + 4² = 9 + 16 = 25." },
];
type Detector = { detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> };
type DetectorConstructor = new (options: { formats: string[] }) => Detector;

interface Props {
  initialName: string;
  initialCode?: string;
  studentSession: StudentSession | null;
  onStudentSessionChange: (session: StudentSession | null) => void;
  onExit: () => void;
  onFinish: (points: number, correct: number, total: number, name: string) => void;
}

const DolanArena: FC<Props> = ({ initialName, initialCode = "", studentSession, onStudentSessionChange, onExit, onFinish }) => {
  const [view, setView] = useState<"join" | "question" | "result" | "complete">("join");
  const [code, setCode] = useState(initialCode);
  const [name, setName] = useState(initialName);
  const [classCode, setClassCode] = useState("");
  const [nis, setNis] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [joining, setJoining] = useState(false);
  const [roomSession, setRoomSession] = useState<RoomSession | null>(null);
  const [index, setIndex] = useState(0);
  const [seconds, setSeconds] = useState(20);
  const [picked, setPicked] = useState<number | null>(null);
  const [points, setPoints] = useState(0);
  const [earned, setEarned] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [saved, setSaved] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanRef = useRef<number | undefined>(undefined);
  const question = QUESTIONS[index];

  const stopCamera = () => {
    if (scanRef.current !== undefined) window.clearInterval(scanRef.current);
    scanRef.current = undefined;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };
  useEffect(() => () => stopCamera(), []);
  useEffect(() => {
    if (view !== "question" || picked !== null || seconds <= 0) return;
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [view, picked, seconds]);

  const validateJoin = () => {
    const cleanCode = code.replace(/\s/g, "");
    const cleanName = name.trim().slice(0, 24);
    if (!/^\d{6}$/.test(cleanCode)) { setError("Kode room harus terdiri dari 6 angka."); return null; }
    if (!cleanName) { setError("Nama panggilan perlu diisi sebelum masuk arena."); return null; }
    setCode(cleanCode); setName(cleanName); setError("");
    return { cleanCode, cleanName };
  };

  const enterArena = (cleanName: string) => {
    setIndex(0); setSeconds(20); setPicked(null); setPoints(0); setCorrect(0); setSaved(false); setView("question");
    setName(cleanName);
  };

  const startWithBackend = async () => {
    const values = validateJoin();
    if (!values) return;
    if (!studentSession && (!classCode.trim() || !nis.trim())) {
      setError("Isi kode kelas dan NIS untuk masuk ke server. Kamu juga bisa memilih simulasi lokal.");
      return;
    }
    setJoining(true);
    setError("");
    try {
      const activeSession = studentSession ?? await loginStudent(classCode, nis);
      if (!studentSession) onStudentSessionChange(activeSession);
      const joined = await joinRoom(activeSession.token, values.cleanCode);
      setRoomSession(joined.sesi);
      setNotice(`Berhasil bergabung ke room ${joined.sesi.kodeRoom}. Backend ini belum menyediakan soal live untuk siswa; soal berikutnya memakai simulasi lokal.`);
      enterArena(values.cleanName);
    } catch (cause) {
      const apiError = cause instanceof DolanApiError ? cause : null;
      if (apiError?.status === 401) onStudentSessionChange(null);
      setError(apiError?.message ?? "Gagal bergabung ke room. Coba lagi.");
    } finally {
      setJoining(false);
    }
  };

  const startLocal = () => {
    const values = validateJoin();
    if (!values) return;
    setRoomSession(null);
    setNotice("Mode simulasi lokal aktif. Kode room tidak diverifikasi oleh server dan hasil tidak dikirim ke guru.");
    enterArena(values.cleanName);
  };

  const scanQr = async () => {
    const DetectorClass = (window as Window & { BarcodeDetector?: DetectorConstructor }).BarcodeDetector;
    if (!navigator.mediaDevices?.getUserMedia || !DetectorClass) {
      setNotice("Pemindaian QR belum tersedia di browser ini. Masukkan kode room dari smartboard secara manual."); return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setCameraOpen(true);
      setNotice("Arahkan kamera ke QR room. Pastikan izin kamera diizinkan.");
      requestAnimationFrame(async () => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        const detector = new DetectorClass({ formats: ["qr_code"] });
        scanRef.current = window.setInterval(async () => {
          if (!videoRef.current) return;
          try {
            const result = await detector.detect(videoRef.current);
            const value = result[0]?.rawValue.match(/\d{6}/)?.[0];
            if (value) { setCode(value); setNotice("QR terbaca. Kode room sudah diisi."); stopCamera(); }
          } catch { setNotice("QR belum terbaca. Coba arahkan kamera lebih dekat atau isi kode manual."); }
        }, 700);
      });
    } catch { setNotice("Kamera tidak dapat dibuka. Periksa izin kamera atau masukkan kode room secara manual."); stopCamera(); setCameraOpen(false); }
  };

  const choose = (option: number) => {
    if (picked !== null || seconds <= 0) return;
    setPicked(option);
    const isCorrect = option === question.answer;
    const earnedPoints = isCorrect ? 50 + seconds * 5 : 0;
    setEarned(earnedPoints); setPoints((total) => total + earnedPoints);
    if (isCorrect) setCorrect((total) => total + 1);
    setView("result");
  };

  const next = () => {
    if (index === QUESTIONS.length - 1) {
      setView("complete");
      if (!saved) { onFinish(points, correct, QUESTIONS.length, name); setSaved(true); }
      return;
    }
    setIndex((value) => value + 1); setSeconds(20); setPicked(null); setEarned(0); setView("question");
  };

  return <div className="arena-overlay" role="dialog" aria-modal="true" aria-label="Dolan PTI Arena">
    <div className="arena-shell">
      {view === "join" && <section className="arena-join">
        <button className="arena-close" onClick={onExit} aria-label="Tutup arena">✕</button>
        <div className="arena-logo">D</div><h1>Dolan PTI</h1><p className="arena-subtitle">Masukkan kode yang tampil di smartboard kelas.</p>
        <label>Kode room<input value={code} inputMode="numeric" maxLength={7} placeholder="Contoh: 482913" onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} /></label>
        <label>Nama panggilan<input value={name} maxLength={24} placeholder="Contoh: Rara" onChange={(event) => setName(event.target.value)} /></label>
        {studentSession ? <div className="arena-signed-in"><span>Masuk sebagai <b>{studentSession.siswa.nama}</b><small>{studentSession.siswa.kelas} · Tim {studentSession.siswa.tim ?? "—"}</small></span><button type="button" onClick={() => onStudentSessionChange(null)}>Ganti akun</button></div> : <div className="arena-login-fields"><p>Data siswa untuk terhubung ke backend</p><label>Kode kelas<input value={classCode} maxLength={24} placeholder="Contoh: KLS-7Q2" onChange={(event) => setClassCode(event.target.value.toUpperCase())} /></label><label>NIS<input value={nis} inputMode="numeric" maxLength={30} placeholder="Contoh: 20261040" onChange={(event) => setNis(event.target.value)} /></label></div>}
        <button className="arena-qr" onClick={() => void scanQr()}>▦{" "}Pindai QR di smartboard</button>
        {notice && <p className="arena-notice" role="status">{notice}</p>}
        {cameraOpen && <div className="arena-camera"><video ref={videoRef} muted playsInline /><button onClick={() => { stopCamera(); setCameraOpen(false); setNotice("Pemindaian kamera dihentikan."); }}>Tutup kamera</button></div>}
        {error && <p className="arena-error" role="alert">{error}</p>}
        <p className="arena-limit">Backend memakai akun siswa (kode kelas dan NIS). Simulasi tetap tersedia jika backend belum dijalankan.</p>
        <button className="arena-primary" onClick={() => void startWithBackend()} disabled={joining}>{joining ? "Menghubungkan..." : "Masuk room dengan server"}</button>
        <button className="arena-secondary" onClick={startLocal}>Coba simulasi lokal</button>
      </section>}

      {view === "question" && <section className="arena-play">
        <div className="arena-topline"><span>Soal {index + 1} / {QUESTIONS.length}</span><b>{name} · {points} poin</b></div>
        <div className="arena-progress"><i style={{ width: `${(index / QUESTIONS.length) * 100}%` }} /></div>
        <article className="arena-question"><h2>{question.text}</h2><p>{roomSession ? `${roomSession.nama} · soal simulasi lokal` : "Mode simulasi lokal"} · sisa {seconds} detik</p></article>
        <div className="arena-options">{question.options.map((option, i) => <button key={option} className={`arena-option option-${i}`} onClick={() => choose(i)} disabled={picked !== null || seconds <= 0}><b>{String.fromCharCode(65 + i)}</b><span>{option}</span></button>)}</div>
        <p className="arena-hint">Ketuk satu jawaban. Jawaban benar yang lebih cepat mendapat poin lebih besar.</p>
        {picked !== null && <button className="arena-secondary" onClick={() => setView("result")}>Lihat hasil dan pembahasan</button>}
        {seconds === 0 && <div className="arena-timeout"><b>Waktu habis.</b><button onClick={() => { setPicked(-1); setEarned(0); setView("result"); }}>Lihat pembahasan</button></div>}
      </section>}

      {view === "result" && <section className="arena-result">
        <p className="arena-small">Soal {index + 1} / {QUESTIONS.length}</p>
        <div className={`arena-verdict ${picked === question.answer ? "correct" : "wrong"}`}><span>{picked === question.answer ? "✓" : "✕"}</span><h2>{picked === question.answer ? "Benar!" : "Salah"}</h2><b>+{earned} poin{picked === question.answer ? ` · menjawab dalam ${20 - seconds} detik` : ""}</b></div>
        <div className="arena-statrow"><div><small>Peringkat simulasi</small><b>#{Math.max(1, 4 - Math.floor(points / 200))}</b></div><div><small>Total poin</small><b>{points}</b></div></div>
        <article className="arena-explanation"><b>Pembahasan</b>{picked !== question.answer && <p>Jawaban yang benar: <strong>{String.fromCharCode(65 + question.answer)} · {question.options[question.answer]}</strong></p>}<p>{question.explanation}</p></article>
        <p className="arena-teacher-note">{roomSession ? "Room tercatat di backend. Soal live dan sinkronisasi smartboard belum tersedia pada API ini." : "Soal berikutnya dilanjutkan dalam simulasi lokal."}</p>
        <div className="arena-result-actions"><button className="arena-secondary" onClick={() => setView("question")}>Kembali ke soal (simulasi)</button><button className="arena-primary" onClick={next}>{index === QUESTIONS.length - 1 ? "Lihat hasil akhir" : "Simulasikan guru melanjutkan →"}</button></div>
      </section>}

      {view === "complete" && <section className="arena-complete"><div className="arena-logo">★</div><h1>Latihan selesai!</h1><p>{name}, kamu menjawab benar <b>{correct} dari {QUESTIONS.length}</b> soal.</p><div className="arena-final-score">{points}<small>total poin</small></div><p>Hasil tersimpan di Peringkat pada perangkat ini.</p><button className="arena-primary" onClick={onExit}>Kembali ke Beranda</button></section>}
    </div>
  </div>;
};

export default DolanArena;
