import { useState, type FC } from "react";
import type { PlayRecord } from "./StudentDashboard";

interface Question { prompt: string; choices: string[]; answer: number; explanation: string }
const quizSets: Record<string, { title: string; subject: string; questions: Question[] }> = {
  math: { title: "Barisan dan deret", subject: "Matematika · Bab 3", questions: [
    { prompt: "Lanjutkan pola: 3, 5, 7, 9, …", choices: ["10", "11", "12"], answer: 1, explanation: "Pola bertambah 2, jadi angka berikutnya 11." },
    { prompt: "Berapa jumlah 2 + 4 + 6?", choices: ["10", "12", "14"], answer: 1, explanation: "2 + 4 + 6 = 12." },
    { prompt: "Angka ke-5 pada pola 4, 8, 12, … adalah?", choices: ["20", "24", "16"], answer: 0, explanation: "Setiap langkah bertambah 4. Angka ke-5 adalah 20." },
  ] },
  biology: { title: "Sistem gerak manusia", subject: "Biologi · Bab 2", questions: [
    { prompt: "Tulang yang melindungi otak adalah …", choices: ["Tulang rusuk", "Tengkorak", "Tulang paha"], answer: 1, explanation: "Tengkorak melindungi otak." },
    { prompt: "Bagian yang menghubungkan otot dengan tulang disebut …", choices: ["Tendon", "Sendi", "Saraf"], answer: 0, explanation: "Tendon menghubungkan otot dengan tulang." },
    { prompt: "Sendi pada siku memungkinkan gerakan seperti …", choices: ["Berputar penuh", "Satu arah seperti engsel", "Meluncur bebas"], answer: 1, explanation: "Siku adalah sendi engsel yang bergerak terutama satu arah." },
  ] },
};

const PracticeQuiz: FC<{ exerciseId: string; onBack: () => void; onFinish: (record: Omit<PlayRecord, "playedAt">) => void }> = ({ exerciseId, onBack, onFinish }) => {
  const quiz = quizSets[exerciseId] ?? quizSets.math;
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState(0);
  const question = quiz.questions[index];

  const checkAnswer = () => {
    if (selected === null || checked) return;
    if (selected === question.answer) setCorrect((value) => value + 1);
    setChecked(true);
  };
  const nextQuestion = () => {
    if (index === quiz.questions.length - 1) {
      onFinish({ points: correct * 100, correct, total: quiz.questions.length });
      return;
    }
    setIndex((value) => value + 1);
    setSelected(null);
    setChecked(false);
  };

  return <main className="quiz-shell">
    <header className="quiz-topbar"><button onClick={onBack} aria-label="Kembali ke dashboard">←</button><div><span>{quiz.subject}</span><h1>{quiz.title}</h1></div><strong>{index + 1}/{quiz.questions.length}</strong></header>
    <div className="quiz-progress"><i style={{ width: `${((index + 1) / quiz.questions.length) * 100}%` }} /></div>
    <section className="quiz-card"><span className="quiz-label">SOAL {index + 1}</span><h2>{question.prompt}</h2><div className="quiz-choices" role="group" aria-label="Pilihan jawaban">
      {question.choices.map((choice, choiceIndex) => <button key={choice} className={`quiz-choice${selected === choiceIndex ? " picked" : ""}${checked && choiceIndex === question.answer ? " right" : ""}${checked && selected === choiceIndex && selected !== question.answer ? " wrong" : ""}`} onClick={() => !checked && setSelected(choiceIndex)} disabled={checked}>{choice}</button>)}
    </div>
    {checked && <p className={`quiz-explanation${selected === question.answer ? " correct" : ""}`} role="status">{selected === question.answer ? "Tepat! " : "Belum tepat. "}{question.explanation}</p>}
    {!checked ? <button className="quiz-submit" onClick={checkAnswer} disabled={selected === null}>Periksa jawaban</button> : <button className="quiz-submit" onClick={nextQuestion}>{index === quiz.questions.length - 1 ? "Selesai" : "Soal berikutnya →"}</button>}
    </section>
  </main>;
};

export default PracticeQuiz;
