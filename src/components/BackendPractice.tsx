import { useEffect, useRef, useState, type FC } from "react";
import {
  DolanApiError,
  fetchTrainingResult,
  fetchTrainings,
  startTraining,
  submitTrainingAnswer,
  type StudentSession,
  type TrainingAnswerResult,
  type TrainingAttempt,
  type TrainingResult,
  type MobileTraining,
} from "../services/dolanApi";
import "./BackendPractice.css";

const clockMs = () => Date.now();

interface Props {
  session: StudentSession;
  onExit: () => void;
  onSessionExpired: () => void;
}

const BackendPractice: FC<Props> = ({ session, onExit, onSessionExpired }) => {
  const [trainings, setTrainings] = useState<MobileTraining[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState<TrainingAttempt | null>(null);
  const [index, setIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [textAnswer, setTextAnswer] = useState("");
  const [confidence, setConfidence] = useState<"ragu" | "cukup" | "yakin">("cukup");
  const [answerResult, setAnswerResult] = useState<TrainingAnswerResult | null>(null);
  const [finalResult, setFinalResult] = useState<TrainingResult | null>(null);
  const [sending, setSending] = useState(false);
  const questionStartedAt = useRef(0);
  const question = attempt?.soal[index];

  const loadCatalog = async () => {
    setLoading(true);
    setError("");
    try {
      setTrainings(await fetchTrainings(session.token));
    } catch (cause) {
      const apiError = cause instanceof DolanApiError ? cause : null;
      if (apiError?.status === 401) onSessionExpired();
      setError(apiError?.message ?? "Daftar latihan gagal dimuat.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchTrainings(session.token).then((items) => {
      if (active) setTrainings(items);
    }).catch((cause: unknown) => {
      const apiError = cause instanceof DolanApiError ? cause : null;
      if (apiError?.status === 401 && active) onSessionExpired();
      if (active) setError(apiError?.message ?? "Daftar latihan gagal dimuat.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [session.token, onSessionExpired]);

  const begin = async (item: MobileTraining) => {
    setSending(true);
    setError("");
    try {
      const nextAttempt = await startTraining(session.token, item.id);
      setAttempt(nextAttempt);
      setIndex(0);
      setAnswerResult(null);
      setSelectedOption(null);
      setTextAnswer("");
      setConfidence("cukup");
      setFinalResult(null);
      questionStartedAt.current = clockMs();
    } catch (cause) {
      const apiError = cause instanceof DolanApiError ? cause : null;
      if (apiError?.status === 401) onSessionExpired();
      setError(apiError?.message ?? "Latihan gagal dimulai.");
    } finally {
      setSending(false);
    }
  };

  const answer = async () => {
    if (!attempt || !question || sending || answerResult) return;
    if (question.tipe === "isian" && !textAnswer.trim()) { setError("Isi jawaban terlebih dahulu."); return; }
    if (question.tipe !== "isian" && selectedOption === null) { setError("Pilih salah satu jawaban."); return; }
    setSending(true);
    setError("");
    try {
      const result = await submitTrainingAnswer(session.token, attempt.percobaanId, {
        soalId: question.id,
        ...(question.tipe === "isian" ? { isian: textAnswer.trim() } : { opsiId: selectedOption! }),
        waktuMs: Math.max(0, clockMs() - questionStartedAt.current),
        yakin: confidence,
      });
      setAnswerResult(result);
    } catch (cause) {
      const apiError = cause instanceof DolanApiError ? cause : null;
      if (apiError?.status === 401) onSessionExpired();
      setError(apiError?.message ?? "Jawaban gagal dikirim. Periksa koneksi lalu coba lagi.");
    } finally {
      setSending(false);
    }
  };

  const next = async () => {
    if (!attempt) return;
    if (index + 1 < attempt.soal.length) {
      setIndex((value) => value + 1);
      setSelectedOption(null);
      setTextAnswer("");
      setConfidence("cukup");
      setAnswerResult(null);
      setError("");
      questionStartedAt.current = clockMs();
      return;
    }
    setSending(true);
    try {
      setFinalResult(await fetchTrainingResult(session.token, attempt.percobaanId));
      await loadCatalog();
    } catch (cause) {
      const apiError = cause instanceof DolanApiError ? cause : null;
      if (apiError?.status === 401) onSessionExpired();
      setError(apiError?.message ?? "Hasil latihan gagal dimuat.");
    } finally {
      setSending(false);
    }
  };

  return <div className="backend-practice-backdrop" role="dialog" aria-modal="true" aria-label="Latihan dari backend DOLAN">
    <section className="backend-practice-panel">
      <header className="backend-practice-header"><div><small>LATIHAN KELAS</small><h2>{finalResult ? "Hasil latihan" : attempt ? attempt.kuisJudul : "Kuis dari guru"}</h2></div><button type="button" onClick={onExit} aria-label="Tutup latihan">×</button></header>
      {error && <p className="backend-practice-error" role="alert">{error}</p>}
      {!attempt && !finalResult && <div className="backend-training-catalog">
        <p>Daftar ini dimuat dari backend kelas {session.siswa.kelas}.</p>
        {loading ? <p role="status">Memuat latihan...</p> : trainings.length ? trainings.map((item) => <button type="button" className="backend-training-card" key={item.id} disabled={sending} onClick={() => void begin(item)}>
          <span>📘</span><b>{item.judul}<small>{[item.mapel, item.bab, `${item.jumlahSoal} soal`].filter(Boolean).join(" · ")}</small></b><strong>{item.skorTerakhir === null ? "Mulai" : `Skor ${item.skorTerakhir}`}</strong>
        </button>) : !error && <p className="backend-training-empty">Belum ada kuis siap untuk kelas ini.</p>}
        <button type="button" className="backend-practice-secondary" onClick={() => void loadCatalog()} disabled={loading}>Muat ulang daftar</button>
      </div>}
      {attempt && question && !finalResult && <div className="backend-question-view">
        <div className="backend-question-meta"><span>Soal {index + 1} dari {attempt.soal.length}</span><b>{session.siswa.nama}</b></div>
        <div className="backend-progress"><i style={{ width: `${((index + 1) / attempt.soal.length) * 100}%` }} /></div>
        <article className="backend-question-card"><small>{question.bloom} · {question.durasiDetik} detik</small><h3>{question.teks}</h3></article>
        {question.tipe === "isian" ? <label className="backend-answer-input">Jawaban<input value={textAnswer} onChange={(event) => setTextAnswer(event.target.value)} placeholder="Ketik jawabanmu" disabled={!!answerResult} /></label> : <div className="backend-answer-options">{question.opsi.map((option) => {
          const correctOption = !!answerResult && option.huruf === answerResult.kunciHuruf;
          const wrongOption = answerResult && selectedOption === option.id && !answerResult.benar;
          return <button type="button" key={option.id} disabled={!!answerResult} className={`${selectedOption === option.id ? "selected" : ""} ${correctOption ? "correct" : ""} ${wrongOption ? "wrong" : ""}`} onClick={() => { setSelectedOption(option.id); setError(""); }}><b>{option.huruf}</b><span>{option.teks}</span></button>;
        })}</div>}
        {!answerResult && <fieldset className="backend-confidence"><legend>Tingkat keyakinan</legend>{(["ragu", "cukup", "yakin"] as const).map((value) => <button type="button" key={value} className={confidence === value ? "selected" : ""} onClick={() => setConfidence(value)}>{value === "cukup" ? "Cukup yakin" : value[0].toUpperCase() + value.slice(1)}</button>)}</fieldset>}
        {answerResult && <article className={`backend-feedback ${answerResult.benar ? "correct" : "wrong"}`}><b>{answerResult.benar ? `Benar · +${answerResult.poin} poin` : "Belum tepat"}</b>{!answerResult.benar && <p>Jawaban yang benar: {answerResult.kunciHuruf ? `${answerResult.kunciHuruf} · ` : ""}{answerResult.kunciTeks}</p>}<p>{answerResult.pembahasan}</p></article>}
        <button type="button" className="backend-practice-primary" disabled={sending} onClick={() => void (answerResult ? next() : answer())}>{sending ? "Menyimpan..." : answerResult ? index + 1 === attempt.soal.length ? "Lihat hasil" : "Soal berikutnya" : "Kirim jawaban"}</button>
      </div>}
      {finalResult && <div className="backend-final-result"><div className="backend-result-ring">{finalResult.akurasi}%</div><h3>{finalResult.kuisJudul}</h3><p>{finalResult.jumlahBenar} benar dari {finalResult.jumlahSoal} soal · {finalResult.skor} poin tercatat di backend.</p>{finalResult.nomorSalah.length > 0 && <p>Soal yang perlu diulang: {finalResult.nomorSalah.join(", ")}</p>}<button className="backend-practice-primary" onClick={() => { setAttempt(null); setFinalResult(null); }}>Kembali ke daftar latihan</button></div>}
    </section>
  </div>;
};

export default BackendPractice;
