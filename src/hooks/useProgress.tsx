import React, { createContext, useContext, useState, useEffect } from "react";
import { UserProgress, ACHIEVEMENTS, Achievement } from "../types";

interface ProgressContextType {
  progress: UserProgress;
  addXP: (amount: number) => void;
  toggleBookmark: (verbId: number) => boolean;
  toggleMastered: (verbId: number) => boolean;
  addQuizAttempt: (score: number, total: number, setName: string) => void;
  triggerAchievement: (achievementId: string) => boolean;
  setDailyGoal: (goal: number) => void;
  showToast: (message: string, type?: "success" | "info" | "warning" | "error") => void;
}

const INITIAL_PROGRESS: UserProgress = {
  streak: 1,
  lastActiveDate: new Date().toISOString().split("T")[0],
  totalXP: 0,
  completedVerbs: [],
  bookmarkedVerbs: [],
  unlockedAchievements: [],
  quizAttempts: [],
  dailyGoal: 5,
  dailyProgress: {
    date: new Date().toISOString().split("T")[0],
    count: 0
  }
};

const ProgressContext = createContext<ProgressContextType | undefined>(undefined);

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [progress, setProgress] = useState<UserProgress>(INITIAL_PROGRESS);

  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("tel_english_progress_v1");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as UserProgress;
        
        // Dynamic streak check on load
        const today = new Date().toISOString().split("T")[0];
        let updatedStreak = parsed.streak || 1;
        
        if (parsed.lastActiveDate && parsed.lastActiveDate !== today) {
          const lastDate = new Date(parsed.lastActiveDate);
          const currentDate = new Date(today);
          const diffTime = Math.abs(currentDate.getTime() - lastDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          
          if (diffDays === 1) {
            updatedStreak += 1;
          } else if (diffDays > 1) {
            updatedStreak = 1; // Reset streak if missed days
          }
        }

        const nextProgress = {
          ...INITIAL_PROGRESS,
          ...parsed,
          streak: updatedStreak,
          lastActiveDate: today
        };
        
        // Reset daily progress if it's a new day
        if (nextProgress.dailyProgress?.date !== today) {
          nextProgress.dailyProgress = {
            date: today,
            count: 0
          };
        }
        
        setProgress(nextProgress);
        localStorage.setItem("tel_english_progress_v1", JSON.stringify(nextProgress));
      } catch (e) {
        console.error("Error loading progress:", e);
      }
    } else {
      localStorage.setItem("tel_english_progress_v1", JSON.stringify(INITIAL_PROGRESS));
    }
  }, []);

  const saveAndSet = (updater: (prev: UserProgress) => UserProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      localStorage.setItem("tel_english_progress_v1", JSON.stringify(next));
      return next;
    });
  };

  // 1. Add XP
  const addXP = (amount: number) => {
    saveAndSet((prev) => ({
      ...prev,
      totalXP: prev.totalXP + amount
    }));
  };

  // 2. Toggle Bookmark
  const toggleBookmark = (verbId: number): boolean => {
    let bookmarked = false;
    saveAndSet((prev) => {
      const isBookmarked = prev.bookmarkedVerbs.includes(verbId);
      bookmarked = !isBookmarked;
      const updated = isBookmarked
        ? prev.bookmarkedVerbs.filter((id) => id !== verbId)
        : [...prev.bookmarkedVerbs, verbId];
      return {
        ...prev,
        bookmarkedVerbs: updated
      };
    });
    return bookmarked;
  };

  // 3. Toggle Mastered / Complete
  const toggleMastered = (verbId: number): boolean => {
    let mastered = false;
    saveAndSet((prev) => {
      const isMastered = prev.completedVerbs.includes(verbId);
      mastered = !isMastered;
      const updated = isMastered
        ? prev.completedVerbs.filter((id) => id !== verbId)
        : [...prev.completedVerbs, verbId];
      
      // Auto check achievement "first_verb"
      let achievements = [...prev.unlockedAchievements];
      let xpBonus = 0;
      if (!isMastered && !achievements.includes("first_verb")) {
        achievements.push("first_verb");
        xpBonus += 100; // First steps achievement bonus
      }

      // Check "grandmaster"
      if (!isMastered && updated.length >= 25 && !achievements.includes("grandmaster")) {
        achievements.push("grandmaster");
        xpBonus += 500;
      }

      // Update daily progress
      const today = new Date().toISOString().split("T")[0];
      let newDailyProgress = { ...prev.dailyProgress };
      if (newDailyProgress.date !== today) {
        newDailyProgress = { date: today, count: 0 };
      }
      if (!isMastered) {
        newDailyProgress.count += 1;
      } else if (newDailyProgress.count > 0) {
        newDailyProgress.count -= 1;
      }

      return {
        ...prev,
        completedVerbs: updated,
        unlockedAchievements: achievements,
        totalXP: prev.totalXP + (isMastered ? 0 : 25) + xpBonus, // 25 XP for mastering a verb
        dailyProgress: newDailyProgress
      };
    });
    return mastered;
  };

  const setDailyGoal = (goal: number) => {
    saveAndSet((prev) => ({
      ...prev,
      dailyGoal: goal
    }));
  };

  // 4. Add Quiz Attempt
  const addQuizAttempt = (score: number, total: number, setName: string) => {
    saveAndSet((prev) => {
      const xpEarned = score * 20; // 20 XP per correct answer
      const isPerfect = score === total;
      
      let achievements = [...prev.unlockedAchievements];
      let xpBonus = 0;

      if (isPerfect && !achievements.includes("quiz_perfect")) {
        achievements.push("quiz_perfect");
        xpBonus += 250;
      }

      const newAttempt = {
        id: Math.random().toString(36).substring(7),
        date: new Date().toISOString().split("T")[0],
        score,
        total,
        xpEarned,
        setName
      };

      return {
        ...prev,
        quizAttempts: [newAttempt, ...prev.quizAttempts],
        unlockedAchievements: achievements,
        totalXP: prev.totalXP + xpEarned + xpBonus
      };
    });
  };

  // 5. Explicitly Trigger an Achievement (e.g., visual generator)
  const triggerAchievement = (achievementId: string): boolean => {
    let unlockedNow = false;
    saveAndSet((prev) => {
      if (prev.unlockedAchievements.includes(achievementId)) {
        return prev;
      }
      unlockedNow = true;
      const bonus = ACHIEVEMENTS.find((a) => a.id === achievementId)?.xpBonus || 0;
      return {
        ...prev,
        unlockedAchievements: [...prev.unlockedAchievements, achievementId],
        totalXP: prev.totalXP + bonus
      };
    });
    return unlockedNow;
  };

  const [toast, setToast] = useState<{ message: string; type: "success" | "info" | "warning" | "error" } | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (message: string, type: "success" | "info" | "warning" | "error" = "success") => {
    setToast({ message, type });
  };

  return (
    <ProgressContext.Provider
      value={{
        progress,
        addXP,
        toggleBookmark,
        toggleMastered,
        addQuizAttempt,
        triggerAchievement,
        setDailyGoal,
        showToast
      }}
    >
      {children}

      {/* Global Beautiful Custom Toast Overlay */}
      {toast && (
        <div 
          className={`fixed bottom-5 right-5 z-50 max-w-sm w-full bg-white dark:bg-slate-800 border-l-4 rounded-xl shadow-lg p-4 flex items-start gap-3 transition-all duration-300 ${
            toast.type === "success" 
              ? "border-l-emerald-500" 
              : toast.type === "error"
              ? "border-l-rose-500"
              : toast.type === "warning"
              ? "border-l-amber-500"
              : "border-l-indigo-500"
          }`}
          style={{ transform: "translateY(0)", transition: "all 0.3s ease" }}
        >
          <div className="flex-1">
            <p className={`text-xs font-bold uppercase tracking-wide ${
              toast.type === "success" 
                ? "text-emerald-600 dark:text-emerald-400" 
                : toast.type === "error"
                ? "text-rose-600 dark:text-rose-400"
                : toast.type === "warning"
                ? "text-amber-600 dark:text-amber-400"
                : "text-indigo-600 dark:text-indigo-400"
            }`}>
              {toast.type === "success" 
                ? "Success 🎉" 
                : toast.type === "error"
                ? "Error ❌"
                : toast.type === "warning"
                ? "Warning ⚠️"
                : "Notification 💡"}
            </p>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-1">
              {toast.message}
            </p>
          </div>
          <button 
            onClick={() => setToast(null)}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors text-xs font-bold font-sans"
          >
            ✕
          </button>
        </div>
      )}
    </ProgressContext.Provider>
  );
};

export const useProgress = () => {
  const context = useContext(ProgressContext);
  if (!context) {
    throw new Error("useProgress must be used within a ProgressProvider");
  }
  return context;
};
