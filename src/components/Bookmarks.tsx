import React from "react";
import { useProgress } from "../hooks/useProgress";
import { getVerbs } from "../data/verbsData";
import { Bookmark, ArrowRight, BookOpen, Trash2 } from "lucide-react";

interface BookmarksProps {
  onNavigate: (tab: string, arg?: any) => void;
}

export const Bookmarks: React.FC<BookmarksProps> = ({ onNavigate }) => {
  const { progress, toggleBookmark } = useProgress();
  const allVerbs = getVerbs();

  // Filter out bookmarked verbs
  const bookmarkedList = allVerbs.filter((v) => progress.bookmarkedVerbs.includes(v.id));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
        <h2 className="text-xl font-bold font-serif text-gradient flex items-center gap-2">
          <Bookmark className="w-5 h-5 text-indigo-500" /> Bookmarked Verbs (భద్రపరిచిన పదాలు)
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Review and practice your bookmarked English verbs. Clicking a bookmarked card opens its deep learning portal in the dictionary.
        </p>
      </div>

      {bookmarkedList.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bookmarkedList.map((v) => (
            <div
              key={v.id}
              className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 flex justify-between gap-4 items-start hover:shadow-md transition duration-200"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-slate-900 dark:text-white font-mono">{v.v1}</span>
                  <span className="text-xs px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-full font-semibold">{v.groupName}</span>
                </div>
                <div className="text-sm font-bold text-rose-600 font-telugu">
                  {v.telugu}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-sans" dangerouslySetInnerHTML={{ __html: v.example }}></p>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => toggleBookmark(v.id)}
                  className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition"
                  title="Remove bookmark"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onNavigate("dictionary", { search: v.v1 })}
                  className="p-1.5 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition"
                  title="Study deep details"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col items-center gap-4">
          <BookOpen className="w-12 h-12 text-slate-300" />
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">Your Bookmark Desk is Empty</h3>
            <p className="text-sm max-w-sm">
              Save verbs while exploring the Dictionary or practicing Flashcards, and they will populate here for rapid reviews.
            </p>
          </div>
          <button
            onClick={() => onNavigate("dictionary")}
            className="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-bold px-5 py-2.5 rounded-full hover:bg-indigo-100 transition text-xs"
          >
            Explore Dictionary
          </button>
        </div>
      )}
    </div>
  );
};
