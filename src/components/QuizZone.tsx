import React, { useState, useMemo, useEffect } from "react";
import { useProgress } from "../hooks/useProgress";
import { getVerbs, Verb, groupMeta } from "../data/verbsData";
import { Sparkles, HelpCircle, Trophy, RotateCcw, ArrowRight, CheckCircle2, XCircle, Award, ChevronLeft } from "lucide-react";

interface Question {
  type: "telugu_mcq" | "fill_blank" | "form_mcq";
  verb: Verb;
  questionText: string;
  options: string[];
  correctAnswer: string;
}

export const QuizZone: React.FC = () => {
  const { progress, addQuizAttempt, showToast } = useProgress();
  const allVerbs = getVerbs();

  // Quiz state
  const [selectedSet, setSelectedSet] = useState<number | "all">("all");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [quizActive, setQuizActive] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Timer states
  const [timeLeft, setTimeLeft] = useState<number>(20);
  const [timeExpired, setTimeExpired] = useState<boolean>(false);

  const difficultySettings = {
    easy: { timeLimit: 30, label: "Easy", color: "text-emerald-500", bgColor: "bg-emerald-500" },
    medium: { timeLimit: 20, label: "Medium", color: "text-amber-500", bgColor: "bg-amber-500" },
    hard: { timeLimit: 10, label: "Hard", color: "text-rose-500", bgColor: "bg-rose-500" },
  };

  const handleTimeOut = () => {
    setSelectedAnswer(null);
    setTimeExpired(true);
    setIsAnswered(true);
  };

  // Timer effect
  useEffect(() => {
    if (!quizActive || isAnswered || questions.length === 0) return;

    setTimeExpired(false);
    const initialTime = difficultySettings[difficulty].timeLimit;
    setTimeLeft(initialTime);

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleTimeOut();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [quizActive, currentIdx, isAnswered, difficulty]);

  // Generate quiz questions dynamically
  const generateQuiz = () => {
    // 1. Filter verbs according to set
    let candidates = selectedSet === "all" 
      ? allVerbs 
      : allVerbs.filter((v) => v.setNum === selectedSet);

    // 2. Filter candidates according to difficulty
    if (difficulty === "easy") {
      candidates = candidates.filter((v) => v.v1.length <= 6);
    } else if (difficulty === "medium") {
      candidates = candidates.filter((v) => v.v1.length > 6 && v.v1.length <= 8);
    } else if (difficulty === "hard") {
      candidates = candidates.filter((v) => v.v1.length > 8);
    }

    // fallback if we have less than 5 candidates
    if (candidates.length < 5) {
      candidates = selectedSet === "all" 
        ? allVerbs 
        : allVerbs.filter((v) => v.setNum === selectedSet);
    }

    if (candidates.length < 5) {
      showToast("Not enough verbs in this set to generate a valid quiz.", "error");
      return;
    }

    // 3. Shuffle candidates and pick target count
    const shuffled = [...candidates].sort(() => Math.random() - 0.5);
    const chosenVerbs = shuffled.slice(0, questionCount);

    // 4. Build questions
    const generatedQuestions: Question[] = chosenVerbs.map((verb, idx) => {
      // Pick random question type
      const roll = Math.random();
      let type: "telugu_mcq" | "fill_blank" | "form_mcq";
      if (roll < 0.33) {
        type = "telugu_mcq";
      } else if (roll < 0.66) {
        type = "fill_blank";
      } else {
        type = "form_mcq";
      }

      // Distractors matching: pick other verbs from same set or database
      const distractors = allVerbs
        .filter((v) => v.id !== verb.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);

      let questionText = "";
      let options: string[] = [];
      let correctAnswer = "";

      if (type === "telugu_mcq") {
        questionText = `What is the English verb (V1) for the Telugu meaning: "${verb.telugu}"?`;
        correctAnswer = verb.v1;
        options = [verb.v1, ...distractors.map((d) => d.v1)].sort(() => Math.random() - 0.5);
      } else if (type === "fill_blank") {
        // Strip <em> tag from the sentence and replace with blank
        const regex = new RegExp(`\\b${verb.v1}|${verb.v2}|${verb.v3}\\b`, "i");
        const cleanSentence = verb.example.replace(/<\/?em>/g, "");
        const blankSentence = cleanSentence.replace(regex, "_________");

        questionText = `Fill in the blank with the correct verb form:\n"${blankSentence}"`;
        
        // Find which form fits
        const lowercaseSentence = cleanSentence.toLowerCase();
        if (lowercaseSentence.includes(verb.v2.toLowerCase())) {
          correctAnswer = verb.v2;
        } else if (lowercaseSentence.includes(verb.v3.toLowerCase())) {
          correctAnswer = verb.v3;
        } else {
          correctAnswer = verb.v1;
        }

        // Distractors can be other forms of same verb + distractors
        options = [verb.v1, verb.v2, verb.v3, distractors[0].v1].sort(() => Math.random() - 0.5);
        // Ensure options are unique
        options = Array.from(new Set(options));
        if (options.length < 4) {
          options.push(distractors[1].v1);
        }
      } else {
        // Identify conjugation form
        const rollForm = Math.random() < 0.5;
        if (rollForm) {
          questionText = `What is the Past Simple (V2) form of the English verb "${verb.v1}"?`;
          correctAnswer = verb.v2;
          options = [verb.v2, verb.v3, distractors[0].v2, distractors[1].v2].sort(() => Math.random() - 0.5);
        } else {
          questionText = `What is the Past Participle (V3) form of the English verb "${verb.v1}"?`;
          correctAnswer = verb.v3;
          options = [verb.v3, verb.v2, distractors[0].v3, distractors[1].v3].sort(() => Math.random() - 0.5);
        }
        // Ensure unique
        options = Array.from(new Set(options));
        if (options.length < 4) {
          options.push(distractors[2].v1);
        }
      }

      return {
        id: idx + 1,
        type,
        verb,
        questionText,
        options,
        correctAnswer
      };
    });

    setQuestions(generatedQuestions);
    setCurrentIdx(0);
    setScore(0);
    setSelectedAnswer(null);
    setIsAnswered(false);
    setQuizFinished(false);
    setQuizActive(true);
  };

  // Handle answering
  const handleAnswerClick = (option: string) => {
    if (isAnswered) return;
    setSelectedAnswer(option);
    
    const currentQ = questions[currentIdx];
    const correct = option === currentQ.correctAnswer;
    if (correct) {
      setScore((prev) => prev + 1);
    }

    setIsAnswered(true);
  };

  const handleNext = () => {
    setSelectedAnswer(null);
    setIsAnswered(false);

    if (currentIdx < questions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      // Completed! Add attempt to context store with difficulty label
      const difficultyLabel = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
      const setName = selectedSet === "all" 
        ? `All Verbs (${difficultyLabel})` 
        : `Set ${selectedSet} (${difficultyLabel})`;
      addQuizAttempt(score, questions.length, setName);
      setQuizFinished(true);
      setQuizActive(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-3xl mx-auto">
      
      {/* Quiz setup panel */}
      {!quizActive && !quizFinished && (
        <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 space-y-6">
          <div className="text-center space-y-2 max-w-lg mx-auto">
            <h2 className="text-2xl font-black font-serif text-slate-800 dark:text-white flex items-center justify-center gap-2">
              🏆 Quiz Zone • వెర్బ్స్ పరీక్షా వేదిక
            </h2>
            <p className="text-sm text-slate-400 font-sans">
              Test your proficiency of high-frequency English verbs. Get 10 XP for every correct answer, plus a bonus +250 XP for a perfect score!
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-2xl mx-auto">
            {/* Select Dataset */}
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Select Dataset</label>
              <select
                value={selectedSet}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedSet(val === "all" ? "all" : parseInt(val, 10));
                }}
                className="w-full text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2.5 px-4 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans text-slate-800 dark:text-white"
              >
                <option value="all">All Verbs (500 Verbs)</option>
                <option value="1">Set 1 (Power, Emotion, Obstacles...)</option>
                <option value="2">Set 2 (Everyday, Software, Cooking...)</option>
                <option value="3">Set 3 (Professional, Tech, Career...)</option>
                <option value="4">Set 4 (Narrative, Movie, Freedom...)</option>
                <option value="5">Set 5 (Advanced, Health, Nature...)</option>
              </select>
            </div>

            {/* Select Difficulty */}
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Difficulty Level</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as "easy" | "medium" | "hard")}
                className="w-full text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2.5 px-4 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans text-slate-800 dark:text-white"
              >
                <option value="easy">🟢 Easy (Short Verbs • 30s timer)</option>
                <option value="medium">🟡 Medium (Standard Verbs • 20s timer)</option>
                <option value="hard">🔴 Hard (Advanced Verbs • 10s timer)</option>
              </select>
            </div>

            {/* Select Size */}
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Number of Questions</label>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(parseInt(e.target.value, 10))}
                className="w-full text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2.5 px-4 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans text-slate-800 dark:text-white"
              >
                <option value={5}>5 Questions Quiz</option>
                <option value={10}>10 Questions Quiz</option>
                <option value={15}>15 Questions Quiz</option>
              </select>
            </div>
          </div>

          <div className="text-center pt-4">
            <button
              onClick={generateQuiz}
              className="bg-indigo-500 hover:bg-indigo-600 text-white font-semibold px-8 py-3 rounded-full transition shadow-md hover:scale-105 active:scale-95 duration-200 text-sm"
            >
              Start Practice Quiz
            </button>
          </div>
        </div>
      )}

      {/* Active Question Panel */}
      {quizActive && (
        <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 space-y-6">
          {/* Active progress bar & Timer */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-slate-100 dark:border-slate-700/60">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-500 uppercase tracking-wider font-sans">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span className="text-xs font-semibold text-slate-400 font-sans">
                  Score: <span className="text-indigo-600 dark:text-indigo-400 font-bold">{score}</span> Correct
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="bg-indigo-500 h-full transition-all duration-300"
                  style={{ width: `${((currentIdx) / questions.length) * 100}%` }}
                ></div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-sans flex items-center gap-1">
                  ⏱️ Time Remaining
                </span>
                <span className={`text-xs font-mono font-bold ${
                  timeLeft <= 5 ? "text-rose-500 animate-pulse scale-110" : timeLeft <= 10 ? "text-amber-500" : "text-emerald-500"
                }`}>
                  {timeLeft}s
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-1000 ease-linear ${
                    timeLeft <= 5 ? "bg-rose-500 animate-pulse" : timeLeft <= 10 ? "bg-amber-500" : "bg-emerald-500"
                  }`}
                  style={{ width: `${(timeLeft / difficultySettings[difficulty].timeLimit) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Question Text */}
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <span className="p-2 rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                <HelpCircle className="w-5 h-5" />
              </span>
              <h3 className="text-lg font-bold text-slate-800 dark:text-white leading-relaxed font-sans whitespace-pre-wrap">
                {questions[currentIdx].questionText}
              </h3>
            </div>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
            {questions[currentIdx].options.map((option) => {
              const isSelected = selectedAnswer === option;
              const isCorrectAns = option === questions[currentIdx].correctAnswer;
              
              let btnClass = "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-700/50";
              if (isAnswered) {
                if (isCorrectAns) {
                  btnClass = "bg-emerald-500 border-emerald-500 text-white font-bold";
                } else if (isSelected) {
                  btnClass = "bg-red-500 border-red-500 text-white font-bold";
                } else {
                  btnClass = "opacity-50 border-slate-100 dark:border-slate-800";
                }
              } else if (isSelected) {
                btnClass = "border-indigo-500 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold scale-102 shadow-sm";
              }

              return (
                <button
                  key={option}
                  onClick={() => handleAnswerClick(option)}
                  disabled={isAnswered}
                  className={`w-full text-left py-4 px-5 rounded-2xl border text-sm transition-all duration-150 flex items-center justify-between ${btnClass}`}
                >
                  <span className="font-sans font-semibold">{option}</span>
                  {isAnswered && isCorrectAns && <CheckCircle2 className="w-5 h-5 text-white" />}
                  {isAnswered && isSelected && !isCorrectAns && <XCircle className="w-5 h-5 text-white" />}
                </button>
              );
            })}
          </div>

          {/* Immediate Feedback Card with Telugu explanation */}
          {isAnswered && (
            <div className={`p-6 rounded-2xl border-2 transition-all duration-300 animate-fade-in ${
              timeExpired
                ? "bg-amber-50/80 border-amber-200 dark:bg-amber-950/20 dark:border-amber-800/50"
                : selectedAnswer === questions[currentIdx].correctAnswer
                  ? "bg-emerald-50/80 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800/50"
                  : "bg-rose-50/80 border-rose-200 dark:bg-rose-950/20 dark:border-rose-800/50"
            }`}>
              <div className="flex items-start gap-4">
                <div className={`p-2.5 rounded-xl shrink-0 ${
                  timeExpired
                    ? "bg-amber-500 text-white"
                    : selectedAnswer === questions[currentIdx].correctAnswer
                      ? "bg-emerald-500 text-white"
                      : "bg-rose-500 text-white"
                }`}>
                  {timeExpired ? (
                    <span className="text-xl font-bold leading-none select-none">⏱️</span>
                  ) : selectedAnswer === questions[currentIdx].correctAnswer ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : (
                    <XCircle className="w-6 h-6" />
                  )}
                </div>

                <div className="space-y-3 flex-1">
                  <div>
                    <h4 className={`text-base font-black font-serif ${
                      timeExpired
                        ? "text-amber-800 dark:text-amber-300"
                        : selectedAnswer === questions[currentIdx].correctAnswer
                          ? "text-emerald-800 dark:text-emerald-300"
                          : "text-rose-800 dark:text-rose-300"
                    }`}>
                      {timeExpired
                        ? "Time's Up! / సమయం ముగిసింది! ⏰"
                        : selectedAnswer === questions[currentIdx].correctAnswer
                          ? "Correct! / సరైన సమాధానం! 🎉"
                          : "Incorrect! / తప్పు సమాధానం! 💡"
                      }
                    </h4>
                    {(timeExpired || selectedAnswer !== questions[currentIdx].correctAnswer) && (
                      <p className="text-sm font-semibold text-rose-700 dark:text-rose-400 mt-1">
                        Correct Answer: <span className="underline font-sans font-black">{questions[currentIdx].correctAnswer}</span>
                      </p>
                    )}
                  </div>

                  {/* Telugu Explanation */}
                  <div className="border-t border-slate-200/60 dark:border-slate-700/60 pt-3 space-y-2">
                    <p className="text-sm text-slate-700 dark:text-slate-300 font-sans leading-relaxed">
                      The verb is <span className="font-bold text-slate-900 dark:text-white">{questions[currentIdx].verb.v1}</span>, which means <span className="font-bold text-indigo-600 dark:text-indigo-400">"{questions[currentIdx].verb.telugu}"</span> in Telugu.
                    </p>
                    
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono space-y-1">
                      <div><strong className="text-slate-700 dark:text-slate-300">Conjugations:</strong> V1: {questions[currentIdx].verb.v1} • V2: {questions[currentIdx].verb.v2} • V3: {questions[currentIdx].verb.v3}</div>
                      {questions[currentIdx].verb.example && (
                        <div className="mt-1">
                          <strong className="text-slate-700 dark:text-slate-300 font-sans">Example usage:</strong>{" "}
                          <span 
                            className="italic text-slate-600 dark:text-slate-300 font-sans"
                            dangerouslySetInnerHTML={{ 
                              __html: questions[currentIdx].verb.example 
                            }} 
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Submit/Next Control Bar */}
          <div className="flex justify-between items-center pt-4">
            <div>
              {!isAnswered && (
                <span className="text-xs text-slate-400 dark:text-slate-500 italic font-sans">
                  Select any option above to submit your answer immediately.
                </span>
              )}
            </div>
            {isAnswered && (
              <button
                onClick={handleNext}
                className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold px-6 py-2.5 rounded-xl transition duration-200 text-sm flex items-center gap-1 shadow-sm hover:scale-102 active:scale-98"
              >
                {currentIdx === questions.length - 1 ? "Finish Quiz" : "Next Question"} <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Finished Summary Panel */}
      {quizFinished && (
        <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 text-center space-y-6 animate-fade-in">
          <div className="w-20 h-20 bg-amber-100 dark:bg-amber-950 rounded-full flex items-center justify-center mx-auto text-amber-500">
            <Award size={48} className="animate-bounce" />
          </div>

          <div>
            <h2 className="text-2xl font-bold font-serif">Quiz Completed Successfully!</h2>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">
              DIFFICULTY: <span className={`${difficultySettings[difficulty].color}`}>{difficultySettings[difficulty].label}</span>
            </p>
            <p className="text-gray-500 dark:text-gray-400 mt-2">
              Practice is the absolute key to native language fluency!
            </p>
          </div>

          <div className="max-w-md mx-auto grid grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800">
            <div className="text-center">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Your Score</span>
              <span className="text-3xl font-black text-indigo-500 font-sans block mt-1">{score} / {questions.length}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {Math.round((score / questions.length) * 100)}% Accuracy
              </span>
            </div>

            <div className="text-center border-l border-slate-200 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">XP Earned</span>
              <span className="text-3xl font-black text-emerald-500 font-sans block mt-1">+{score * 20} XP</span>
              {score === questions.length && (
                <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded">
                  🔥 +250 PERFECT BONUS
                </span>
              )}
            </div>
          </div>

          <div className="pt-4 flex items-center justify-center gap-4">
            <button
              onClick={() => {
                setQuizFinished(false);
                setQuizActive(false);
              }}
              className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-900 dark:hover:bg-slate-750 dark:text-slate-300 font-bold text-sm rounded-xl transition flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" /> Setup Panel
            </button>

            <button
              onClick={generateQuiz}
              className="px-6 py-3 bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm rounded-xl transition flex items-center gap-1.5 shadow-sm"
            >
              <RotateCcw className="w-4 h-4" /> Retry Quiz
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
