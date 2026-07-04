import { Verb } from "./data/verbsData";

export interface UserProgress {
  streak: number;
  lastActiveDate: string; // YYYY-MM-DD
  totalXP: number;
  completedVerbs: number[]; // Array of absolute verb IDs marked as mastered
  bookmarkedVerbs: number[]; // Array of absolute verb IDs
  unlockedAchievements: string[]; // IDs of unlocked achievements
  quizAttempts: {
    id: string;
    date: string;
    score: number;
    total: number;
    xpEarned: number;
    setName: string;
  }[];
  dailyGoal: number;
  dailyProgress: {
    date: string;
    count: number;
  };
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  requirement: string;
  xpBonus: number;
}

export interface QuizQuestion {
  id: number;
  type: "meaning" | "forms" | "sentence";
  verb: Verb;
  questionText: string;
  options: string[];
  correctAnswer: string;
  userAnswer?: string;
  isCorrect?: boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "first_verb",
    title: "First Steps",
    description: "Mark your first English verb as Mastered!",
    icon: "🌱",
    requirement: "Master 1 verb",
    xpBonus: 100
  },
  {
    id: "explorer",
    title: "V1, V2, V3 Explorer",
    description: "Study verbs from 3 different sets or groups.",
    icon: "🧭",
    requirement: "Explore multiple categories",
    xpBonus: 150
  },
  {
    id: "quiz_perfect",
    title: "Perfect Scholar",
    description: "Score 100% on any practice quiz.",
    icon: "🎓",
    requirement: "Get 5/5 or 10/10 on a quiz",
    xpBonus: 250
  },
  {
    id: "streak_3",
    title: "Consistency is Key",
    description: "Maintain a 3-day learning streak.",
    icon: "🔥",
    requirement: "Log in and learn 3 days in a row",
    xpBonus: 200
  },
  {
    id: "ai_creator",
    title: "Visual Genius",
    description: "Generate an AI Visual Vocabulary Flashcard.",
    icon: "🎨",
    requirement: "Create an image for any verb",
    xpBonus: 300
  },
  {
    id: "grandmaster",
    title: "Fluent Speaker",
    description: "Master 25 verbs across the platform.",
    icon: "👑",
    requirement: "Mark 25 verbs as Mastered",
    xpBonus: 500
  }
];
