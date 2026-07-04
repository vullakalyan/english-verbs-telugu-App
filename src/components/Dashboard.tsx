import React from "react";
import { useProgress } from "../hooks/useProgress";
import { ACHIEVEMENTS } from "../types";
import { getVerbs } from "../data/verbsData";
import { Award, Flame, Zap, CheckCircle2, History, ArrowRight, BookOpen, Target, Settings } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface DashboardProps {
  onNavigate: (tab: string, arg?: any) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { progress, setDailyGoal } = useProgress();
  const [isEditingGoal, setIsEditingGoal] = React.useState(false);
  const allVerbs = getVerbs();

  const totalVerbsCount = allVerbs.length;
  const masteredCount = progress.completedVerbs.length;
  const learningCount = totalVerbsCount - masteredCount;
  const masteryPercentage = Math.round((masteredCount / totalVerbsCount) * 100) || 0;

  // Chart data
  const chartData = [
    { name: "Mastered", value: masteredCount },
    { name: "Learning", value: learningCount },
  ];
  const COLORS = ["#06b6d4", "#e2e8f0"];

  // XP Level Math
  const xpPerLevel = 1000;
  const currentLevel = Math.floor(progress.totalXP / xpNum()) + 1;
  const levelProgressXp = progress.totalXP % xpNum();
  const levelProgressPercentage = Math.round((levelProgressXp / xpNum()) * 100);

  function xpNum() {
    return xpPerLevel;
  }

  // Get recommended verbs (first 3 uncompleted verbs)
  const recommendations = allVerbs
    .filter((v) => !progress.completedVerbs.includes(v.id))
    .slice(0, 3);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 p-8 text-white shadow-xl glow-brand">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(6,182,212,0.15),transparent_60%)]"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <h2 className="font-serif text-3xl md:text-4xl font-black tracking-tight mb-2">
              నమస్కారం! Learn English Through Telugu
            </h2>
            <p className="text-indigo-200 text-lg max-w-2xl font-sans">
              Welcome to TelEnglish. Master 500 high-frequency B2 English verbs using visual memory, custom practice sheets, and AI flashcards.
            </p>
          </div>
          <button
            onClick={() => onNavigate("dictionary")}
            className="self-start md:self-center flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold px-6 py-3 rounded-full transition shadow-md hover:scale-105 active:scale-95 duration-200"
          >
            Start Learning <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Primary Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Streak Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700 flex items-center gap-5">
          <div className="w-14 h-14 rounded-full bg-amber-50 dark:bg-amber-950 flex items-center justify-center text-amber-500">
            <Flame className="w-8 h-8 fill-current animate-pulse" />
          </div>
          <div>
            <div className="text-3xl font-black font-sans text-slate-800 dark:text-white">
              {progress.streak} {progress.streak === 1 ? "Day" : "Days"}
            </div>
            <div className="text-xs text-amber-600 dark:text-amber-400 font-semibold uppercase tracking-wider mt-0.5">
              Daily Streak • రోజువారీ దీక్ష
            </div>
            <div className="text-slate-500 dark:text-slate-400 text-xs mt-1">
              {progress.streak > 1 ? "పట్టుదలతో ముందుకు సాగండి!" : "ప్రతిరోజూ నేర్చుకోండి!"}
            </div>
          </div>
        </div>

        {/* XP Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700 flex items-center gap-5">
          <div className="w-14 h-14 rounded-full bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <Zap className="w-8 h-8 fill-current" />
          </div>
          <div className="flex-1">
            <div className="text-3xl font-black font-sans text-slate-800 dark:text-white">
              {progress.totalXP} <span className="text-sm font-medium text-slate-400">XP</span>
            </div>
            <div className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold uppercase tracking-wider mt-0.5">
              Current Level {currentLevel}
            </div>
            {/* Mini Progress Bar */}
            <div className="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden mt-2">
              <div
                className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                style={{ width: `${levelProgressPercentage}%` }}
              ></div>
            </div>
            <div className="text-[10px] text-slate-400 mt-1 text-right">
              {levelProgressXp}/{xpNum()} XP to next level
            </div>
          </div>
        </div>

        {/* Mastery Summary Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={15}
                    outerRadius={25}
                    paddingAngle={0}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.95)',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                      padding: '8px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                    itemStyle={{ color: '#1e293b', fontWeight: 600 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div>
              <div className="text-2xl font-black font-sans text-slate-800 dark:text-white">
                {masteredCount}/{totalVerbsCount}
              </div>
              <div className="text-xs text-cyan-600 dark:text-cyan-400 font-semibold uppercase tracking-wider mt-0.5">
                Mastery Summary
              </div>
            </div>
          </div>
          {/* Progress Bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-slate-500 font-semibold">
              <span>Progress</span>
              <span>{masteryPercentage}%</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
              <div
                className="bg-cyan-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${masteryPercentage}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Achievements Unlocked */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700 flex items-center gap-5">
          <div className="w-14 h-14 rounded-full bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center text-emerald-500">
            <Award className="w-8 h-8" />
          </div>
          <div>
            <div className="text-3xl font-black font-sans text-slate-800 dark:text-white">
              {progress.unlockedAchievements.length}/6
            </div>
            <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wider mt-0.5">
              Achievements • మైలురాళ్ళు
            </div>
            <div className="text-slate-500 dark:text-slate-400 text-xs mt-1">
              Custom learning milestones
            </div>
          </div>
        </div>
      </div>

      {/* Daily Goal Tracker */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-rose-50 dark:bg-rose-950 flex items-center justify-center text-rose-500">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                Daily Learning Goal
                <button 
                  onClick={() => setIsEditingGoal(!isEditingGoal)}
                  className="text-slate-400 hover:text-indigo-500 transition-colors"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Master {progress.dailyGoal} verbs today to reach your goal
              </p>
            </div>
          </div>
          
          {isEditingGoal && (
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900 p-2 rounded-xl border border-slate-100 dark:border-slate-700">
              <span className="text-xs font-semibold text-slate-500 px-2">Set Goal:</span>
              {[5, 10, 20].map((goal) => (
                <button
                  key={goal}
                  onClick={() => {
                    setDailyGoal(goal);
                    setIsEditingGoal(false);
                  }}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                    progress.dailyGoal === goal
                      ? "bg-indigo-500 text-white shadow-md"
                      : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {goal}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex justify-between text-sm font-semibold">
            <span className="text-slate-600 dark:text-slate-300">
              Today's Progress: {progress.dailyProgress.date === new Date().toISOString().split("T")[0] ? progress.dailyProgress.count : 0} / {progress.dailyGoal}
            </span>
            <span className="text-rose-500">
              {Math.min(100, Math.round(((progress.dailyProgress.date === new Date().toISOString().split("T")[0] ? progress.dailyProgress.count : 0) / progress.dailyGoal) * 100))}%
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-700 h-3 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-rose-400 to-rose-600 h-full rounded-full transition-all duration-700 ease-out"
              style={{ width: `${Math.min(100, ((progress.dailyProgress.date === new Date().toISOString().split("T")[0] ? progress.dailyProgress.count : 0) / progress.dailyGoal) * 100)}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Grid: Recommendations + Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recommended Verbs */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <h2 className="text-lg font-semibold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-500" /> Suggested For You • మీ కోసం సూచనలు
          </h2>

          <div className="space-y-4">
            {recommendations.length > 0 ? (
              recommendations.map((v) => (
                <div
                  key={v.id}
                  className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700 hover:border-indigo-100 dark:hover:border-slate-600 transition duration-200 group flex items-start justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xl font-bold font-sans text-slate-900 dark:text-white">
                        {v.v1}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {v.v2} • {v.v3}
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {v.groupName}
                      </span>
                    </div>
                    <p className="text-sm font-telugu text-rose-600 font-semibold">
                      {v.telugu}
                    </p>
                    <p
                      className="text-xs text-slate-500 dark:text-slate-400"
                      dangerouslySetInnerHTML={{ __html: v.example }}
                    ></p>
                  </div>
                  <button
                    onClick={() => onNavigate("dictionary", { search: v.v1 })}
                    className="p-2 rounded-full bg-slate-50 hover:bg-indigo-50 group-hover:bg-indigo-100 hover:text-indigo-600 transition"
                    title="View details"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ))
            ) : (
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 text-center text-slate-400 border border-slate-100 dark:border-slate-700">
                ⭐ Outstanding! You have mastered all 500 English verbs!
              </div>
            )}
          </div>
        </div>

        {/* Achievements Display */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <h2 className="text-lg font-semibold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-500" /> Milestones • విజయాలు
          </h2>

          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {ACHIEVEMENTS.map((a) => {
                const isUnlocked = progress.unlockedAchievements.includes(a.id);
                return (
                  <div
                    key={a.id}
                    className={`rounded-xl p-3 border transition duration-200 flex flex-col items-center text-center justify-center gap-2 ${
                      isUnlocked
                        ? "bg-emerald-50/50 border-emerald-100 dark:bg-emerald-950/20 dark:border-emerald-900"
                        : "bg-slate-50/50 border-slate-100 dark:bg-slate-900/10 dark:border-slate-800 opacity-60"
                    }`}
                  >
                    <span className="text-3xl filter drop-shadow-sm">{a.icon}</span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {a.title}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                        {a.description}
                      </p>
                    </div>
                    {isUnlocked ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        <CheckCircle2 className="w-2.5 h-2.5" /> UNLOCKED
                      </span>
                    ) : (
                      <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wide">
                        +{a.xpBonus} XP BONUS
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity Section */}
      <div className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
          <History className="w-5 h-5 text-slate-500" /> Recent Quiz Performance • పరీక్షల వివరాలు
        </h2>

        {progress.quizAttempts.length > 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-4 px-6">Set / Topic</th>
                    <th className="py-4 px-6 text-center">Score</th>
                    <th className="py-4 px-6 text-center">XP Earned</th>
                    <th className="py-4 px-6 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {progress.quizAttempts.slice(0, 5).map((attempt) => (
                    <tr key={attempt.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/10 transition">
                      <td className="py-4 px-6 font-semibold text-slate-800 dark:text-slate-200">
                        {attempt.setName}
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                            attempt.score === attempt.total
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                              : attempt.score / attempt.total >= 0.6
                              ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                              : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
                          }`}
                        >
                          {attempt.score}/{attempt.total}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center text-slate-600 dark:text-slate-300 font-semibold">
                        +{attempt.xpEarned} XP
                      </td>
                      <td className="py-4 px-6 text-right text-slate-400 text-xs">
                        {attempt.date}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-10 text-center text-slate-400 border border-slate-100 dark:border-slate-700 flex flex-col items-center justify-center gap-3">
            <History className="w-10 h-10 text-slate-300" />
            <p>No practice quizzes attempted yet. Head over to the Quiz Zone to test your knowledge!</p>
            <button
              onClick={() => onNavigate("quiz")}
              className="mt-2 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-semibold px-4 py-2 rounded-full hover:bg-indigo-100 transition"
            >
              Go to Quiz Zone
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
