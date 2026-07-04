import React, { useState, useEffect } from "react";
import { ProgressProvider, useProgress } from "./hooks/useProgress";
import { Dashboard } from "./components/Dashboard";
import { VerbDictionary } from "./components/VerbDictionary";
import { Flashcards } from "./components/Flashcards";
import { QuizZone } from "./components/QuizZone";
import { AIVisualLab } from "./components/AIVisualLab";
import { Bookmarks } from "./components/Bookmarks";
import { Verb } from "./data/verbsData";
import { 
  LayoutDashboard, 
  BookOpen, 
  RotateCw, 
  Trophy, 
  Sparkles, 
  Bookmark, 
  Sun, 
  Moon, 
  GraduationCap, 
  Menu, 
  X,
  Flame,
  Zap
} from "lucide-react";

type Tab = "dashboard" | "dictionary" | "flashcards" | "quiz" | "aiVisualLab" | "bookmarks";

function AppContent() {
  const { progress } = useProgress();
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Arguments passed when navigating (e.g. from dictionary to AI lab)
  const [navigationArgs, setNavigationArgs] = useState<any>(null);

  // Theme state
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // Load theme preference on mount
  useEffect(() => {
    // 1. Check local storage first for quick response
    const savedTheme = localStorage.getItem("tel_english_theme");
    if (savedTheme === "dark") {
      setTheme("dark");
      document.documentElement.classList.add("dark");
    } else {
      setTheme("light");
      document.documentElement.classList.remove("dark");
    }

    // 2. Fetch and synchronize with the networked server preference
    const syncThemeWithServer = async () => {
      try {
        const response = await fetch("/api/theme");
        const data = await response.json();
        if (data && (data.theme === "light" || data.theme === "dark")) {
          setTheme(data.theme);
          if (data.theme === "dark") {
            document.documentElement.classList.add("dark");
            localStorage.setItem("tel_english_theme", "dark");
          } else {
            document.documentElement.classList.remove("dark");
            localStorage.setItem("tel_english_theme", "light");
          }
        }
      } catch (error) {
        console.error("Failed to fetch theme from network server:", error);
      }
    };

    syncThemeWithServer();
  }, []);

  const toggleTheme = async () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
      localStorage.setItem("tel_english_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("tel_english_theme", "light");
    }

    // Network Sync: Save theme to server
    try {
      await fetch("/api/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: nextTheme })
      });
    } catch (error) {
      console.error("Failed to sync theme to network server:", error);
    }
  };

  // Navigating routing helper
  const handleNavigate = (tab: string, args: any = null) => {
    setActiveTab(tab as Tab);
    setNavigationArgs(args);
    setIsMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, sub: "గణాంకాలు" },
    { id: "dictionary", label: "Verb Dictionary", icon: BookOpen, sub: "పదకోశం" },
    { id: "flashcards", label: "Flashcards", icon: RotateCw, sub: "ఫ్లాష్ కార్డ్స్" },
    { id: "quiz", label: "Quiz Zone", icon: Trophy, sub: "పరీక్షలు" },
    { id: "aiVisualLab", label: "AI Visual Lab", icon: Sparkles, sub: "కళాశాల" },
    { id: "bookmarks", label: "Bookmarks", icon: Bookmark, sub: "సేవ్ చేసినవి" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-200 flex flex-col font-sans">
      
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 shadow-sm px-4 md:px-8 h-16 flex items-center justify-between">
        
        {/* Brand */}
        <div className="flex items-center gap-2">
          <button 
            className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            <Menu className="w-6 h-6" />
          </button>
          
          <div className="flex items-center gap-1.5 cursor-pointer" onClick={() => handleNavigate("dashboard")}>
            <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-sm glow-brand">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="font-serif font-black tracking-tight text-xl text-slate-800 dark:text-white">
              Tel<span className="text-indigo-600 dark:text-indigo-400">English</span>
            </span>
          </div>
        </div>

        {/* Global stats panel and preferences */}
        <div className="flex items-center gap-4">
          
          {/* Daily Streak Indicator */}
          <div className="hidden sm:flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900 px-3 py-1 rounded-full text-amber-600 dark:text-amber-400 text-xs font-bold">
            <Flame className="w-4 h-4 fill-current animate-pulse" />
            <span>{progress.streak} Day Streak</span>
          </div>

          {/* XP Badge */}
          <div className="hidden sm:flex items-center gap-1.5 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 px-3 py-1 rounded-full text-indigo-600 dark:text-indigo-400 text-xs font-bold">
            <Zap className="w-4 h-4 fill-current" />
            <span>{progress.totalXP} XP</span>
          </div>

          {/* Light/Dark Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-slate-100 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition"
            title="Toggle theme"
          >
            {theme === "light" ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Main Structural Frame */}
      <div className="flex flex-1 relative">
        
        {/* SIDEBAR NAVIGATION (Desktop) */}
        <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-slate-800 border-r border-slate-100 dark:border-slate-700 p-6 gap-6 sticky top-16 h-[calc(100vh-64px)] z-30">
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Main Menu</span>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const isSelected = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center justify-between py-3 px-4 rounded-xl text-left transition-all duration-150 ${
                      isSelected
                        ? "bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold glow-brand"
                        : "text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-750"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon className={`w-5 h-5 ${isSelected ? "text-indigo-600 dark:text-indigo-400" : ""}`} />
                      <div>
                        <span className="text-sm block">{item.label}</span>
                        <span className="text-[9px] font-telugu text-slate-400 font-semibold block leading-none mt-0.5">{item.sub}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer info */}
          <div className="mt-auto border-t border-slate-100 dark:border-slate-700 pt-4 text-center text-[10px] text-slate-400">
            📘 CEFR B2 Verb Suite<br />
            500 English Verbs with Meanings
          </div>
        </aside>

        {/* MOBILE DRAWER NAVIGATION Overlay */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex">
            {/* Backdrop */}
            <div 
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setIsMobileMenuOpen(false)}
            ></div>
            
            {/* Panel */}
            <div className="relative w-64 max-w-xs bg-white dark:bg-slate-800 h-full p-6 shadow-xl flex flex-col gap-6 animate-fade-in z-50">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-700">
                <span className="font-serif font-black text-lg text-slate-800 dark:text-white">Nav System</span>
                <button 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Stats for mobile */}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-900 p-3 rounded-xl">
                <div className="text-center">
                  <span className="text-[9px] font-bold text-slate-400 block">STREAK</span>
                  <span className="text-sm font-black text-amber-500 font-sans mt-0.5">{progress.streak} Days</span>
                </div>
                <div className="text-center border-l border-slate-200 dark:border-slate-800">
                  <span className="text-[9px] font-bold text-slate-400 block">TOTAL XP</span>
                  <span className="text-sm font-black text-indigo-500 font-sans mt-0.5">{progress.totalXP}</span>
                </div>
              </div>

              <nav className="space-y-1 flex-1">
                {navItems.map((item) => {
                  const isSelected = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center gap-3 py-3 px-4 rounded-xl text-left transition ${
                        isSelected
                          ? "bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold"
                          : "text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-750"
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      <div>
                        <span className="text-sm block">{item.label}</span>
                        <span className="text-[9px] font-telugu text-slate-400 block mt-0.5">{item.sub}</span>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        {/* CORE APPLICATION CONTAINER */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full overflow-hidden">
          {activeTab === "dashboard" && <Dashboard onNavigate={handleNavigate} />}
          
          {activeTab === "dictionary" && (
            <VerbDictionary 
              onNavigate={handleNavigate} 
              searchFilter={navigationArgs?.search || ""} 
            />
          )}
          
          {activeTab === "flashcards" && <Flashcards />}
          
          {activeTab === "quiz" && <QuizZone />}
          
          {activeTab === "aiVisualLab" && (
            <AIVisualLab 
              initialVerb={navigationArgs?.verb || null}
              onNavigate={handleNavigate}
            />
          )}
          
          {activeTab === "bookmarks" && <Bookmarks onNavigate={handleNavigate} />}
        </main>

      </div>
    </div>
  );
}

export default function App() {
  return (
    <ProgressProvider>
      <AppContent />
    </ProgressProvider>
  );
}
