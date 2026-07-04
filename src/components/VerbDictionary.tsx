import React, { useState, useMemo, useEffect } from "react";
import { motion } from "motion/react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useProgress } from "../hooks/useProgress";
import { getVerbs, Verb, groupMeta } from "../data/verbsData";
import { Search, Bookmark, CheckCircle2, SlidersHorizontal, Image, Cpu, Play, Sparkles, Send, Loader2, Volume2, ArrowRight, ArrowLeft, X } from "lucide-react";

interface VerbDictionaryProps {
  onNavigate: (tab: string, arg?: any) => void;
  searchFilter?: string;
}

export const VerbDictionary: React.FC<VerbDictionaryProps> = ({ onNavigate, searchFilter }) => {
  const { progress, toggleBookmark, toggleMastered, showToast } = useProgress();
  const allVerbs = getVerbs();

  // Search & Filter state
  const [search, setSearch] = useState(searchFilter || "");
  const [selectedSet, setSelectedSet] = useState<number | "all">("all");
  const [selectedTag, setSelectedTag] = useState<string | "all">("all");
  const [selectedVerb, setSelectedVerb] = useState<Verb | null>(null);
  const [showMobileDetails, setShowMobileDetails] = useState(false);

  // AI explanation state
  const [aiLoading, setAiLoading] = useState(false);
  const [explanation, setExplanation] = useState<string>("");
  const [customQuestion, setCustomQuestion] = useState("");
  const [chatHistory, setChatHistory] = useState<Array<{ q: string; a: string }>>([]);

  // If a pre-filled search filter is passed from parent, use it
  useEffect(() => {
    if (searchFilter) {
      setSearch(searchFilter);
      const match = allVerbs.find(v => v.v1.toLowerCase() === searchFilter.toLowerCase());
      if (match) {
        setSelectedVerb(match);
        setShowMobileDetails(true);
      }
    }
  }, [searchFilter]);

  // Extract unique sets and tags from the verbs database
  const sets = useMemo(() => ["all", 1, 7, 8, 9, 10], []);
  const tags = useMemo(() => {
    const list = new Set<string>();
    Object.values(groupMeta).forEach(m => list.add(m.tag));
    return ["all", ...Array.from(list)];
  }, []);

  // Filter verbs dynamically
  const filteredVerbs = useMemo(() => {
    const s = search.toLowerCase().trim();
    return allVerbs.filter((v) => {
      const matchSearch =
        v.v1.toLowerCase().includes(s) ||
        v.v2.toLowerCase().includes(s) ||
        v.v3.toLowerCase().includes(s) ||
        v.telugu.includes(s) ||
        v.example.toLowerCase().includes(s);

      const matchSet = selectedSet === "all" || v.setNum === selectedSet;
      const matchTag = selectedTag === "all" || v.tag === selectedTag;

      return matchSearch && matchSet && matchTag;
    });
  }, [search, selectedSet, selectedTag, allVerbs]);

  // Handle selected verb change
  const selectVerbCard = (verb: Verb) => {
    setSelectedVerb(verb);
    setExplanation("");
    setChatHistory([]);
    setCustomQuestion("");
    setShowMobileDetails(true);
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

  // Get AI Lesson Card
  const fetchAiExplanation = async (question?: string) => {
    if (!selectedVerb) return;
    setAiLoading(true);

    try {
      const response = await fetch("/api/explain-verb", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verb: selectedVerb.v1,
          sentence: selectedVerb.example.replace(/<\/?em>/g, ""),
          question: question || null
        })
      });

      const data = await response.json();
      if (data.success) {
        if (question) {
          setChatHistory(prev => [...prev, { q: question, a: data.explanation }]);
          setCustomQuestion("");
        } else {
          setExplanation(data.explanation);
        }
      } else {
        showToast("Gemini is currently busy or configured incorrectly: " + data.error, "error");
      }
    } catch (e: any) {
      console.error(e);
      showToast("Failed to communicate with full-stack endpoint: " + e.message, "error");
    } finally {
      setAiLoading(false);
    }
  };

  // Auto-derived V4 (-ing) and V5 (-s) forms
  const getConjugations = (verb: string) => {
    const lower = verb.toLowerCase();
    
    // V4 Present Participle (-ing) rules
    let v4 = verb + "ing";
    if (lower.endsWith("e") && !lower.endsWith("ee")) {
      v4 = verb.slice(0, -1) + "ing";
    } else if (lower.endsWith("ie")) {
      v4 = verb.slice(0, -2) + "ying";
    } else if (/^[b-df-hj-np-tv-z][aeiou][b-df-hj-np-tv-z]$/.test(lower.slice(-3)) && !["w", "x", "y"].includes(lower.slice(-1))) {
      v4 = verb + lower.slice(-1) + "ing";
    }

    // V5 Third Person Singular (-s) rules
    let v5 = verb + "s";
    if (lower.endsWith("ch") || lower.endsWith("sh") || lower.endsWith("ss") || lower.endsWith("x") || lower.endsWith("o")) {
      v5 = verb + "es";
    } else if (lower.endsWith("y") && !/[aeiou]y$/.test(lower)) {
      v5 = verb.slice(0, -1) + "ies";
    }

    return { v4, v5 };
  };

  const verbForms = selectedVerb ? getConjugations(selectedVerb.v1) : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in">
      
      {/* Sidebar Search and List panel (Col 5) */}
      <div className={`lg:col-span-5 flex-col gap-5 bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 max-h-[850px] overflow-hidden ${showMobileDetails ? "hidden lg:flex" : "flex"}`}>
        <h2 className="text-xl font-bold font-serif text-slate-800 dark:text-white flex items-center gap-2">
          Explore Verbs • వెర్బ్స్ అన్వేషణ
        </h2>

        {/* Filters and Search */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search in English or Telugu..."
              className="w-full pl-9 pr-10 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans text-slate-800 dark:text-white"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex gap-2 flex-wrap">
            {/* Set Selection Dropdown */}
            <div className="flex-1 min-w-[120px]">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Select Set</label>
              <select
                value={selectedSet}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedSet(val === "all" ? "all" : parseInt(val, 10));
                }}
                className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-1.5 px-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 dark:text-slate-300 font-sans"
              >
                <option value="all">All Sets (500 Verbs)</option>
                <option value="1">Set 1 (General)</option>
                <option value="2">Set 2 (Everyday)</option>
                <option value="3">Set 3 (Professional)</option>
                <option value="4">Set 4 (Narrative)</option>
                <option value="5">Set 5 (Advanced)</option>
              </select>
            </div>

            {/* Theme Filter Dropdown */}
            <div className="flex-1 min-w-[120px]">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Filter Theme</label>
              <select
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
                className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-1.5 px-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 dark:text-slate-300 capitalize font-sans"
              >
                <option value="all">All Themes</option>
                {tags.filter(t => t !== "all").map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Scrollable List */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 pb-4">
          {filteredVerbs.length > 0 ? (
            filteredVerbs.map((v, index) => {
              const isBookmarked = progress.bookmarkedVerbs.includes(v.id);
              const isMastered = progress.completedVerbs.includes(v.id);

              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.05, 0.5), duration: 0.2 }}
                  key={v.id}
                  className={`bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border hover:border-indigo-100 dark:hover:border-slate-600 transition duration-200 group flex items-start justify-between ${
                    selectedVerb?.id === v.id
                      ? "border-indigo-400 dark:border-indigo-500 ring-2 ring-indigo-100 dark:ring-indigo-900/50"
                      : "border-slate-100 dark:border-slate-700"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xl font-bold font-sans text-slate-900 dark:text-white">
                        {v.v1}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {v.v2} • {v.v3}
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {v.icon} {v.groupName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-telugu text-rose-600 font-semibold">
                        {v.telugu}
                      </p>
                      {/* Indicators */}
                      <div className="flex items-center gap-1 shrink-0 ml-1">
                        {isBookmarked && <Bookmark className="w-4 h-4 text-indigo-500 fill-current" />}
                        {isMastered && <CheckCircle2 className="w-4 h-4 text-emerald-500 fill-current" />}
                      </div>
                    </div>
                    <p
                      className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-2"
                      dangerouslySetInnerHTML={{ __html: v.example }}
                    ></p>
                  </div>
                  
                  <button
                    onClick={() => selectVerbCard(v)}
                    className={`p-3 rounded-xl transition-opacity shrink-0 ml-3 ${
                      selectedVerb?.id === v.id
                        ? "bg-indigo-500 text-white opacity-100"
                        : "bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                    }`}
                  >
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </motion.div>
              );
            })
          ) : (
            <div className="py-12 text-center text-slate-400 text-sm font-sans">
              No verbs matched your filters.
            </div>
          )}
        </div>
      </div>

      {/* Main detail card (Col 7) */}
      <div className={`lg:col-span-7 flex-col gap-6 ${showMobileDetails ? "flex" : "hidden lg:flex"}`}>
        {selectedVerb ? (
          <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col gap-6 animate-fade-in">
            {/* Back Button (Mobile only) */}
            <button 
              onClick={() => setShowMobileDetails(false)}
              className="lg:hidden flex items-center gap-2 text-indigo-500 font-semibold mb-2 p-2 -ml-2 rounded-xl hover:bg-indigo-50 dark:hover:bg-slate-700 transition"
            >
              <ArrowRight className="w-5 h-5 rotate-180" /> Back to Verbs
            </button>
            {/* Header info */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <h1 className="text-3xl font-black font-sans text-slate-900 dark:text-white">
                    {selectedVerb.v1}
                  </h1>
                  <button 
                    onClick={() => speakPronunciation(selectedVerb.v1)}
                    disabled={!ttsSupported}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition shadow-sm ${
                      isSpeaking
                        ? "bg-indigo-500 text-white animate-pulse"
                        : "bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900"
                    } ${!ttsSupported ? "opacity-50 cursor-not-allowed" : ""}`}
                    title={ttsSupported ? "Listen to English pronunciation" : "TTS not supported"}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{isSpeaking ? "Speaking..." : "Listen"}</span>
                  </button>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {selectedVerb.icon} Set {selectedVerb.setNum} • {selectedVerb.groupName}
                  </span>
                </div>
                <h3 className="text-xl font-telugu font-bold text-rose-600">
                  {selectedVerb.telugu}
                </h3>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2">
                {/* Bookmark */}
                <button
                  onClick={() => toggleBookmark(selectedVerb.id)}
                  className={`p-2.5 rounded-xl border transition ${
                    progress.bookmarkedVerbs.includes(selectedVerb.id)
                      ? "bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-950 dark:border-indigo-900 dark:text-indigo-300 fill-current"
                      : "bg-white hover:bg-slate-50 border-slate-200 text-slate-500 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-400"
                  }`}
                  title="Bookmark"
                >
                  <Bookmark className="w-5 h-5" />
                </button>

                {/* Mastered toggle */}
                <button
                  onClick={() => toggleMastered(selectedVerb.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border font-semibold text-sm transition ${
                    progress.completedVerbs.includes(selectedVerb.id)
                      ? "bg-emerald-500 border-emerald-500 text-white fill-current"
                      : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300"
                  }`}
                >
                  <CheckCircle2 className="w-5 h-5" />
                  {progress.completedVerbs.includes(selectedVerb.id) ? "Mastered (+25 XP)" : "Mark as Mastered"}
                </button>
              </div>
            </div>

            {/* Verb Conjugation Table (5 Forms) */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Full Verb Conjugations • క్రియ రూపాలు
                </h3>
                <span className="text-[10px] text-indigo-500 dark:text-indigo-400 font-sans flex items-center gap-1">
                  <Volume2 className="w-3 h-3" /> Click any form below to hear pronunciation
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                <button
                  onClick={() => speakPronunciation(selectedVerb.v1)}
                  disabled={!ttsSupported}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-slate-600 p-3 rounded-xl shadow-sm text-center flex flex-col justify-center transition hover:scale-102 active:scale-98 group/btn cursor-pointer"
                  title={`Listen to "${selectedVerb.v1}"`}
                >
                  <div className="text-[10px] font-bold text-indigo-500 font-sans uppercase tracking-wider mb-1 flex items-center justify-center gap-1 group-hover/btn:text-indigo-600">
                    V1 (Base) <Volume2 className="w-2.5 h-2.5 opacity-60 group-hover/btn:opacity-100" />
                  </div>
                  <div className="font-bold text-sm sm:text-base text-slate-800 dark:text-white font-mono break-words">{selectedVerb.v1}</div>
                </button>
                <button
                  onClick={() => speakPronunciation(selectedVerb.v2)}
                  disabled={!ttsSupported}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-cyan-300 dark:hover:border-slate-600 p-3 rounded-xl shadow-sm text-center flex flex-col justify-center transition hover:scale-102 active:scale-98 group/btn cursor-pointer"
                  title={`Listen to "${selectedVerb.v2}"`}
                >
                  <div className="text-[10px] font-bold text-cyan-500 font-sans uppercase tracking-wider mb-1 flex items-center justify-center gap-1 group-hover/btn:text-cyan-600">
                    V2 (Past) <Volume2 className="w-2.5 h-2.5 opacity-60 group-hover/btn:opacity-100" />
                  </div>
                  <div className="font-bold text-sm sm:text-base text-slate-800 dark:text-white font-mono break-words">{selectedVerb.v2}</div>
                </button>
                <button
                  onClick={() => speakPronunciation(selectedVerb.v3)}
                  disabled={!ttsSupported}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-slate-600 p-3 rounded-xl shadow-sm text-center flex flex-col justify-center transition hover:scale-102 active:scale-98 group/btn cursor-pointer"
                  title={`Listen to "${selectedVerb.v3}"`}
                >
                  <div className="text-[10px] font-bold text-purple-500 font-sans uppercase tracking-wider mb-1 flex items-center justify-center gap-1 group-hover/btn:text-purple-600">
                    V3 (Participle) <Volume2 className="w-2.5 h-2.5 opacity-60 group-hover/btn:opacity-100" />
                  </div>
                  <div className="font-bold text-sm sm:text-base text-slate-800 dark:text-white font-mono break-words">{selectedVerb.v3}</div>
                </button>
                <button
                  onClick={() => verbForms?.v4 && speakPronunciation(verbForms.v4)}
                  disabled={!ttsSupported || !verbForms?.v4}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-pink-300 dark:hover:border-slate-600 p-3 rounded-xl shadow-sm text-center flex flex-col justify-center transition hover:scale-102 active:scale-98 group/btn cursor-pointer"
                  title={verbForms?.v4 ? `Listen to "${verbForms.v4}"` : ""}
                >
                  <div className="text-[10px] font-bold text-pink-500 font-sans uppercase tracking-wider mb-1 flex items-center justify-center gap-1 group-hover/btn:text-pink-600">
                    V4 (-ing) <Volume2 className="w-2.5 h-2.5 opacity-60 group-hover/btn:opacity-100" />
                  </div>
                  <div className="font-bold text-sm sm:text-base text-slate-800 dark:text-white font-mono break-words">{verbForms?.v4}</div>
                </button>
                <button
                  onClick={() => verbForms?.v5 && speakPronunciation(verbForms.v5)}
                  disabled={!ttsSupported || !verbForms?.v5}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-amber-300 dark:hover:border-slate-600 p-3 rounded-xl shadow-sm text-center sm:col-span-2 md:col-span-1 flex flex-col justify-center transition hover:scale-102 active:scale-98 group/btn cursor-pointer"
                  title={verbForms?.v5 ? `Listen to "${verbForms.v5}"` : ""}
                >
                  <div className="text-[10px] font-bold text-amber-500 font-sans uppercase tracking-wider mb-1 flex items-center justify-center gap-1 group-hover/btn:text-amber-600">
                    V5 (Singular) <Volume2 className="w-2.5 h-2.5 opacity-60 group-hover/btn:opacity-100" />
                  </div>
                  <div className="font-bold text-sm sm:text-base text-slate-800 dark:text-white font-mono break-words">{verbForms?.v5}</div>
                </button>
              </div>
            </div>

            {/* Example sentence */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Context Example Sentence • ఉదాహరణ వాక్యాలు
              </h3>
              <div className="bg-indigo-50/30 dark:bg-slate-900/30 p-4 rounded-xl border border-indigo-50/50 dark:border-slate-800 space-y-2">
                <p 
                  className="text-lg text-slate-800 dark:text-white font-serif leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: selectedVerb.example }}
                ></p>
                <div className="text-xs text-slate-400 italic">
                  💡 Highlighting illustrates correct situational B2-level grammar structure.
                </div>
              </div>
            </div>

            {/* Quick Interactive Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Go to AI Visual Generator */}
              <button
                onClick={() => onNavigate("aiVisualLab", { verb: selectedVerb })}
                className="flex items-center justify-center gap-2 p-3 bg-gradient-to-br from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white rounded-xl font-semibold text-sm transition shadow-sm hover:scale-102"
              >
                <Image className="w-5 h-5" /> Generate AI Flashcard
              </button>

              {/* Ask Gemini Tutor */}
              <button
                onClick={() => fetchAiExplanation()}
                disabled={aiLoading}
                className="flex items-center justify-center gap-2 p-3 bg-slate-100 hover:bg-indigo-50 border border-slate-200 dark:bg-slate-900 dark:border-slate-700 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold text-sm transition"
              >
                {aiLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Sparkles className="w-5 h-5 text-indigo-500" />
                )}
                Ask AI English Tutor
              </button>
            </div>

            {/* Live AI Explainer Section */}
            {(explanation || chatHistory.length > 0 || aiLoading) && (
              <div className="mt-4 pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 fill-current" /> Gemini English Tutor Live • ఆర్టిఫిషియల్ ఇంటెలిజెన్స్ బోధకుడు
                  </h3>
                  <div className="flex items-center gap-3">
                    {aiLoading && (
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" /> Generating lessons...
                      </span>
                    )}
                    <button 
                      onClick={() => { setExplanation(""); setChatHistory([]); setCustomQuestion(""); }}
                      className="text-xs font-semibold text-indigo-500 hover:text-indigo-600 flex items-center gap-1 transition-colors bg-indigo-50 dark:bg-slate-700 p-1.5 px-2.5 rounded-lg"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Back
                    </button>
                  </div>
                </div>

                {/* Primary Explanation Card */}
                {explanation && (
                  <div className="bg-slate-50 dark:bg-slate-900 p-5 rounded-xl text-slate-800 dark:text-slate-200 text-sm leading-relaxed space-y-3 font-sans markdown-body prose dark:prose-invert max-w-none overflow-x-auto">
                    <Markdown remarkPlugins={[remarkGfm]}>{explanation}</Markdown>
                  </div>
                )}

                {/* Interactive Q&A thread */}
                {chatHistory.length > 0 && (
                  <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
                    {chatHistory.map((item, idx) => (
                      <div key={idx} className="space-y-2">
                        {/* Student question */}
                        <div className="flex justify-end">
                          <span className="bg-indigo-500 text-white text-xs px-3 py-1.5 rounded-2xl rounded-tr-none font-semibold">
                            {item.q}
                          </span>
                        </div>
                        {/* AI answer */}
                        <div className="bg-indigo-50/50 dark:bg-slate-900/50 p-4 rounded-xl text-xs leading-relaxed text-slate-700 dark:text-slate-300 font-sans border border-indigo-50/30 markdown-body prose dark:prose-invert prose-sm max-w-none overflow-x-auto">
                          <Markdown remarkPlugins={[remarkGfm]}>{item.a}</Markdown>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Q&A Input Bar */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customQuestion}
                    onChange={(e) => setCustomQuestion(e.target.value)}
                    placeholder={`Ask: "Write an email template with ${selectedVerb.v1}"...`}
                    className="flex-1 text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2 px-4 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-white"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && customQuestion.trim()) {
                        fetchAiExplanation(customQuestion.trim());
                      }
                    }}
                  />
                  <button
                    onClick={() => {
                      if (customQuestion.trim()) {
                        fetchAiExplanation(customQuestion.trim());
                      }
                    }}
                    disabled={aiLoading || !customQuestion.trim()}
                    className="p-2 bg-indigo-500 text-white rounded-xl hover:bg-indigo-600 transition disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="h-[400px] bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 flex flex-col items-center justify-center text-center p-8 gap-4 text-slate-400">
            <Cpu className="w-14 h-14 text-indigo-400 animate-pulse" />
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                Select a Verb to Learn • నేర్చుకోవడానికి ఎంచుకోండి
              </h3>
              <p className="text-sm max-w-sm">
                Pick any of our 500 English verbs from the search list to see exact pronunciations, full conjugations, Telugu explanations, or ask customized Gemini tutor questions.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
