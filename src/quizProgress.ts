export interface QuizProgress {
  points: number;
  completedQuizzes: number;
  correctAnswers: number;
  completedTopics: string[];
  bestScores: Record<string, number>;
}

const KEY = "dolan-pti-quiz-progress";

const EMPTY_PROGRESS: QuizProgress = {
  points: 0,
  completedQuizzes: 0,
  correctAnswers: 0,
  completedTopics: [],
  bestScores: {},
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
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function recordQuizResult(topicId: string, score: number, correct: number): QuizProgress {
  const current = loadQuizProgress();
  const next: QuizProgress = {
    points: current.points + score,
    completedQuizzes: current.completedQuizzes + 1,
    correctAnswers: current.correctAnswers + correct,
    completedTopics: current.completedTopics.includes(topicId)
      ? current.completedTopics
      : [...current.completedTopics, topicId],
    bestScores: {
      ...current.bestScores,
      [topicId]: Math.max(current.bestScores[topicId] ?? 0, score),
    },
  };

  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* progres tetap tersedia sampai halaman dimuat ulang jika penyimpanan tidak tersedia */
  }

  return next;
}
