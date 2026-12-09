export interface QuizProgress {
  points: number;
  completedQuizzes: number;
  correctAnswers: number;
  completedTopics: string[];
  bestScores: Record<string, number>;
  runs: QuizRun[];
}

export interface QuizRun {
  id: string;
  playerName: string;
  topicId: string;
  points: number;
  correct: number;
  total: number;
  completedAt: number;
}

const KEY = "dolan-pti-quiz-progress";

const EMPTY_PROGRESS: QuizProgress = {
  points: 0,
  completedQuizzes: 0,
  correctAnswers: 0,
  completedTopics: [],
  bestScores: {},
  runs: [],
};

export function loadQuizProgress(): QuizProgress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY_PROGRESS;

    const saved = JSON.parse(raw) as Partial<QuizProgress>;
    return {
      points: Number.isFinite(saved.points) ? Math.max(0, Number(saved.points)) : 0,
      completedQuizzes: Number.isFinite(saved.completedQuizzes) ? Math.max(0, Number(saved.completedQuizzes)) : 0,
      correctAnswers: Number.isFinite(saved.correctAnswers) ? Math.max(0, Number(saved.correctAnswers)) : 0,
      completedTopics: Array.isArray(saved.completedTopics)
        ? saved.completedTopics.filter((topic): topic is string => typeof topic === "string")
        : [],
      bestScores: saved.bestScores && typeof saved.bestScores === "object" ? saved.bestScores : {},
      runs: Array.isArray(saved.runs)
        ? saved.runs.filter((run): run is QuizRun =>
            !!run && typeof run.id === "string" && typeof run.playerName === "string" &&
            typeof run.topicId === "string" && Number.isFinite(run.points) &&
            Number.isFinite(run.correct) && Number.isFinite(run.total) && Number.isFinite(run.completedAt),
          ).slice(0, 50)
        : [],
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function recordQuizResult(topicId: string, score: number, correct: number, total: number, playerName: string): QuizProgress {
  const current = loadQuizProgress();
  const completedAt = Date.now();
  const next: QuizProgress = {
    points: current.points + score,
    completedQuizzes: current.completedQuizzes + 1,
    correctAnswers: current.correctAnswers + correct,
    completedTopics: topicId === "arena" || current.completedTopics.includes(topicId)
      ? current.completedTopics
      : [...current.completedTopics, topicId],
    bestScores: {
      ...current.bestScores,
      [topicId]: Math.max(current.bestScores[topicId] ?? 0, score),
    },
    runs: [{
      id: `${completedAt}-${Math.random().toString(36).slice(2, 8)}`,
      playerName: playerName.trim().slice(0, 24) || "Pemain",
      topicId,
      points: score,
      correct,
      total,
      completedAt,
    }, ...current.runs].slice(0, 50),
  };

  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* progres tetap tersedia sampai halaman dimuat ulang jika penyimpanan tidak tersedia */
  }

  return next;
}

export function removeQuizRun(id: string): QuizProgress {
  const current = loadQuizProgress();
  const runs = current.runs.filter((run) => run.id !== id);
  const bestScores: Record<string, number> = {};
  for (const run of runs) {
    bestScores[run.topicId] = Math.max(bestScores[run.topicId] ?? 0, run.points);
  }
  const next: QuizProgress = {
    points: runs.reduce((total, run) => total + run.points, 0),
    completedQuizzes: runs.length,
    correctAnswers: runs.reduce((total, run) => total + run.correct, 0),
    completedTopics: [...new Set(runs.filter((run) => run.topicId !== "arena").map((run) => run.topicId))],
    bestScores,
    runs,
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* progres tetap tersedia sampai halaman dimuat ulang jika penyimpanan tidak tersedia */
  }
  return next;
}
