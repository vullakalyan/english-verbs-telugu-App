import React, { useState, useMemo, useEffect } from "react";
import { useProgress } from "../hooks/useProgress";
import { getVerbs, groupMeta } from "../data/verbsData";
import { ChevronLeft, ChevronRight, RotateCw, Bookmark, CheckCircle2, Volume2, HelpCircle } from "lucide-react";

export const Flashcards: React.FC = () => {
  const { progress, toggleBookmark, toggleMastered, addXP, showToast } = useProgress();
  const allVerbs = getVerbs();

  // Selected Deck configuration
  const [selectedDeckKey, setSelectedDeckKey] = useState<string>("1_1");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Deck selector configurations
  const deckKeys = useMemo(() => Object.keys(groupMeta), []);

  // Filter verbs in active deck (group of 20)
  const deckVerbs = useMemo(() => {
    return allVerbs.filter((v) => `${v.setNum}_${v.groupNum}` === selectedDeckKey);
  }, [selectedDeckKey, allVerbs]);

  const currentVerb = deckVerbs[currentIndex];

  // Navigate cards
  const nextCard = () => {
    setIsFlipped(false);
    if (currentIndex < deckVerbs.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      // Completed deck bonus XP!
      addXP(50);
      showToast("Deck completed! You earned a +50 XP study completion bonus!", "success");
      setCurrentIndex(0);
    }
  };

  const prevCard = () => {
    setIsFlipped(false);
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  // Text-To-Speech (SpeechSynthesis API)
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsSupported] = useState(() => typeof window !== "undefined" && !!window.speechSynthesis);

  // Pre-load voices on mount for Chrome & Safari asynchronous loading
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      if (window.speechSynthesis.addEventListener) {
        window.speechSynthesis.addEventListener("voiceschanged", () => {
          window.speechSynthesis.getVoices();
        });
      }
    }
  }, []);

  const speakPronunciation = (text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      console.error("Text-to-speech is not supported in this browser.");
      return;
    }
    
    // Cancel active speeches
    window.speechSynthesis.cancel(); 

    // Use setTimeout to ensure the cancel operation completes fully before speaking the new text
    setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = 0.9;
      
      // Attempt to select a better voice if available
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(v => v.lang === 'en-US' && v.default) || 
                             voices.find(v => v.lang === 'en-US') ||
                             voices.find(v => v.lang.startsWith('en'));
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = (e) => {
        console.error("Speech error:", e);
        setIsSpeaking(false);
      };

      window.speechSynthesis.speak(utterance);
    }, 50);
  };


  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      
      {/* Header and selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
        <div className="space-y-1">
          <h2 className="text-xl font-bold font-serif text-slate-800 dark:text-white flex items-center gap-2">
            🃏 Study Flashcards • అనుకరణ ఫ్లాష్ కార్డ్‌లు
          </h2>
          <p className="text-xs text-slate-400">
            Pick a themed 20-verb deck, review pronunciations, flip to study definitions, and earn +50 XP completion bonus!
          </p>
        </div>

        {/* Deck selection Dropdown */}
        <div className="min-w-[220px]">
          <select
            value={selectedDeckKey}
            onChange={(e) => {
              setSelectedDeckKey(e.target.value);
              setCurrentIndex(0);
              setIsFlipped(false);
            }}
            className="w-full text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2 px-4 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans text-slate-800 dark:text-white"
          >
            {deckKeys.map((key) => {
              const meta = groupMeta[key];
              const [setStr] = key.split("_");
              return (
                <option key={key} value={key}>
                  {meta.icon} Set {setStr}: {meta.name}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {currentVerb ? (
        <div className="flex flex-col gap-6">
          {/* Deck progress header */}
          <div className="flex items-center justify-between px-2">
            <span className="text-xs text-slate-400 font-sans font-bold">
              CARD {currentIndex + 1} OF {deckVerbs.length}
            </span>
            <div className="flex-1 max-w-[200px] h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden mx-4">
              <div
                className="bg-indigo-500 h-full transition-all duration-300"
                style={{ width: `${((currentIndex + 1) / deckVerbs.length) * 100}%` }}
              ></div>
            </div>
            <span className="text-xs font-semibold text-indigo-500 font-sans">
              {Math.round(((currentIndex + 1) / deckVerbs.length) * 100)}% COMPLETE
            </span>
          </div>

          {/* Interactive flashcard widget */}
          <div 
            className="relative min-h-[350px] w-full group"
          >
            <div
              className={`absolute inset-0 w-full h-full rounded-3xl transition-colors duration-300 shadow-md glow-brand border border-slate-100 dark:border-slate-800 ${
                isFlipped
                  ? "bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-900 text-white"
                  : "bg-white dark:bg-slate-800"
              }`}
            >
              
              {/* CARD FRONT: English Base Form */}
              <div className={`absolute inset-0 w-full h-full p-8 flex flex-col justify-between transition-opacity duration-300 ${isFlipped ? "opacity-0 pointer-events-none" : "opacity-100 pointer-events-auto"}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-500 uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/50 px-3 py-1 rounded-full">
                    FRONT • Base Form (V1)
                  </span>
                  
                  {/* Indicators */}
                  <div className="flex gap-2">
                    {progress.bookmarkedVerbs.includes(currentVerb.id) && (
                      <Bookmark className="w-4 h-4 text-indigo-500 fill-current" />
                    )}
                    {progress.completedVerbs.includes(currentVerb.id) && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 fill-current" />
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center flex-1 gap-4">
                  <h1 className="text-5xl font-black font-sans tracking-tight text-slate-800 dark:text-white">
                    {currentVerb.v1}
                  </h1>
                  
                  {/* Action buttons */}
                  <div className="flex gap-4">
                    {/* Speak button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        speakPronunciation(currentVerb.v1);
                      }}
                      disabled={isSpeaking || !ttsSupported}
                      className={`p-3 rounded-full transition hover:scale-110 active:scale-95 shadow-sm ${
                        isSpeaking 
                          ? "bg-indigo-500 text-white animate-pulse" 
                          : "bg-slate-50 dark:bg-slate-700/50 hover:bg-indigo-50 dark:hover:bg-slate-700 text-indigo-500"
                      } ${!ttsSupported ? "opacity-50 cursor-not-allowed" : ""}`}
                      title={ttsSupported ? "Speak pronunciation" : "TTS not supported"}
                    >
                      <Volume2 className="w-5 h-5" />
                    </button>
                    
                  </div>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
                  <button
                    onClick={() => setIsFlipped(true)}
                    className="flex items-center gap-1.5 text-indigo-500 hover:text-indigo-600 transition"
                  >
                    <RotateCw className="w-3.5 h-3.5" /> Click to view meaning
                  </button>
                </div>
              </div>

              {/* CARD BACK: Conjugations, Telugu Translation, and Example */}
              <div className={`absolute inset-0 w-full h-full p-8 flex flex-col justify-between transition-opacity duration-300 ${!isFlipped ? "opacity-0 pointer-events-none" : "opacity-100 pointer-events-auto"}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider bg-slate-900/50 px-3 py-1 rounded-full">
                    BACK • Telugu Meaning & Conjugations
                  </span>
                  
                  {/* Cards controllers */}
                  <div className="flex gap-1">
                    {/* Toggle bookmark */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleBookmark(currentVerb.id);
                      }}
                      className="p-1.5 bg-slate-800/50 rounded-lg hover:bg-slate-700 transition"
                    >
                      <Bookmark
                        className={`w-4 h-4 ${
                          progress.bookmarkedVerbs.includes(currentVerb.id)
                            ? "text-indigo-400 fill-current"
                            : "text-slate-400"
                        }`}
                      />
                    </button>

                    {/* Toggle Mastered */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleMastered(currentVerb.id);
                      }}
                      className="p-1.5 bg-slate-800/50 rounded-lg hover:bg-slate-700 transition"
                    >
                      <CheckCircle2
                        className={`w-4 h-4 ${
                          progress.completedVerbs.includes(currentVerb.id)
                            ? "text-emerald-400 fill-current"
                            : "text-slate-400"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Content Back */}
                <div className="flex-1 flex flex-col justify-center items-center gap-5 text-center">
                  <div className="space-y-1">
                    <span className="text-xs text-indigo-300 font-bold uppercase">Meaning in Telugu • తెలుగు అర్థం</span>
                    <h2 className="text-2xl font-telugu font-bold text-rose-300">
                      {currentVerb.telugu}
                    </h2>
                  </div>

                  {/* V1, V2, V3 Forms */}
                  <div className="grid grid-cols-3 gap-4 border border-slate-700/50 bg-slate-800/40 px-6 py-2.5 rounded-2xl w-full max-w-sm">
                    <div>
                      <div className="text-[10px] text-indigo-300 uppercase font-bold">V1</div>
                      <div className="text-sm font-bold mt-0.5">{currentVerb.v1}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-cyan-300 uppercase font-bold">V2</div>
                      <div className="text-sm font-bold mt-0.5">{currentVerb.v2}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-pink-300 uppercase font-bold">V3</div>
                      <div className="text-sm font-bold mt-0.5">{currentVerb.v3}</div>
                    </div>
                  </div>

                  {/* Highlighted Example Sentence */}
                  <div className="space-y-1 w-full max-w-md">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">English Example</span>
                    <p 
                      className="text-sm italic leading-relaxed text-indigo-100"
                      dangerouslySetInnerHTML={{ __html: currentVerb.example }}
                    ></p>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-xs text-indigo-300">
                  <button
                    onClick={() => setIsFlipped(false)}
                    className="flex items-center gap-1.5 text-indigo-200 hover:text-white transition"
                  >
                    <RotateCw className="w-3.5 h-3.5" /> Back to Pronunciation
                  </button>
                </div>
              </div>

            </div>
          </div>

          {/* Flashcards navigation panel */}
          <div className="flex items-center justify-between gap-4">
            <button
              onClick={prevCard}
              disabled={currentIndex === 0}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 transition border border-slate-150 dark:border-slate-700 shadow-sm"
            >
              <ChevronLeft className="w-5 h-5" /> Previous
            </button>

            {/* Hint Box */}
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400">
              <HelpCircle className="w-4 h-4 text-indigo-400" />
              <span>Tap speech bubble icon on card front for pronunciation audio.</span>
            </div>

            <button
              onClick={nextCard}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm transition shadow-sm"
            >
              {currentIndex === deckVerbs.length - 1 ? "Complete Deck (+50 XP)" : "Next Card"}
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
          No verbs found in this deck.
        </div>
      )}
    </div>
  );
};
