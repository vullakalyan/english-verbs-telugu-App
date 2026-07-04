import React, { useState, useEffect } from "react";
import { useProgress } from "../hooks/useProgress";
import { getVerbs, Verb } from "../data/verbsData";
import { Image as ImageIcon, Sparkles, Wand2, Sliders, RefreshCw, ArrowRight, Download, Edit2, Loader2, ArrowLeft } from "lucide-react";

interface AIVisualLabProps {
  initialVerb?: Verb | null;
  onNavigate?: (tab: string, arg?: any) => void;
}

export const AIVisualLab: React.FC<AIVisualLabProps> = ({ initialVerb, onNavigate }) => {
  const { progress, triggerAchievement, showToast } = useProgress();
  const allVerbs = getVerbs();

  // Selected verb or custom prompt
  const [selectedVerb, setSelectedVerb] = useState<Verb | null>(null);
  const [customPrompt, setCustomPrompt] = useState("");
  const [useCustom, setUseCustom] = useState(false);

  // Configuration
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [style, setStyle] = useState("anime");

  // Output states
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [description, setDescription] = useState("");

  // Edit/Modification state
  const [editPrompt, setEditPrompt] = useState("");
  const [editing, setEditing] = useState(false);

  // Image history for undo/retry
  const [history, setHistory] = useState<string[]>([]);

  // Setup initial verb if passed from dictionary redirect
  useEffect(() => {
    if (initialVerb) {
      setSelectedVerb(initialVerb);
      setUseCustom(false);
      setCustomPrompt("");
    } else {
      // Pick first verb by default
      setSelectedVerb(allVerbs[0]);
    }
  }, [initialVerb]);

  // Loading steps animation
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loading || editing) {
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev + 1) % 4);
      }, 3500);
    }
    return () => clearInterval(interval);
  }, [loading, editing]);

  const loadingMessages = [
    "Gemini is analyzing the sentence grammar structure...",
    "Drafting parallel visual compositions for vocabulary memory...",
    "Generating rich brush strokes and high-resolution details...",
    "Polishing the final visual vocabulary flashcard..."
  ];

  const editMessages = [
    "Gemini is comparing your original image with the new instruction...",
    "Re-rendering overlapping areas with perfect contextual synthesis...",
    "Matching colors, illumination, and shadows of the scene...",
    "Finalizing your customized edited flashcard illustration..."
  ];

  // Pick styles prompts
  const stylesConfig: Record<string, string> = {
    anime: "vibrant anime style illustration, Studio Ghibli inspired, beautiful scenery, detailed characters, cinematic lighting",
    cartoon: "vibrant cartoon design, detailed 3D Disney style, charming character, cute details, bright lighting, playful mood",
    watercolor: "dreamy soft watercolor painting, elegant paper texture, fine ink linework, soft color gradients, pastel tones, beautiful art",
    isometric: "beautiful isometric 3D render, low poly vector design, cute miniature environment, vibrant lighting, highly styled",
    photorealistic: "cinematic photorealistic capture, professional 8k photography, shallow depth of field, natural dramatic lighting, beautiful composition"
  };

  // 1. Generate Image Call
  const handleGenerate = async () => {
    let finalPrompt = "";
    
    if (useCustom) {
      if (!customPrompt.trim()) {
        showToast("Please enter a custom prompt first!", "warning");
        return;
      }
      finalPrompt = customPrompt.trim();
    } else if (selectedVerb) {
      const cleanSentence = selectedVerb.example.replace(/<\/?em>/g, "");
      finalPrompt = `An educational illustration representing the English verb "${selectedVerb.v1}" in action. Concept: ${cleanSentence}. Style: ${stylesConfig[style]}. Do not include any text or words on the image.`;
    }

    setLoading(true);
    setLoadingStep(0);
    setGeneratedUrl(null);
    setDescription("");
    setEditPrompt("");

    try {
      const response = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: finalPrompt,
          aspectRatio
        })
      });

      const data = await response.json();
      if (data.success) {
        setGeneratedUrl(data.imageUrl);
        setDescription(data.description || "Generated beautifully by Gemini 3.1.");
        setHistory([data.imageUrl]);
        
        // Unlock achievement "ai_creator"
        triggerAchievement("ai_creator");
      } else {
        showToast("Image generation failed: " + data.error, "error");
      }
    } catch (e: any) {
      console.error(e);
      showToast("Failed to communicate with full-stack server: " + e.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // 2. Edit Image Call
  const handleEdit = async () => {
    if (!generatedUrl || !editPrompt.trim()) return;

    setEditing(true);
    setLoadingStep(0);

    const promptText = `Please modify this image based on the following instructions: "${editPrompt.trim()}". Keep the overall style, composition, and characters intact but edit the requested elements precisely. Do not add any text or words.`;

    try {
      const response = await fetch("/api/edit-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: generatedUrl,
          prompt: promptText,
          aspectRatio
        })
      });

      const data = await response.json();
      if (data.success) {
        setGeneratedUrl(data.imageUrl);
        setHistory(prev => [...prev, data.imageUrl]);
        setEditPrompt("");
      } else {
        showToast("Editing failed: " + data.error, "error");
      }
    } catch (e: any) {
      console.error(e);
      showToast("Error calling image editor: " + e.message, "error");
    } finally {
      setEditing(false);
    }
  };

  // Undo edit
  const handleUndo = () => {
    if (history.length > 1) {
      const nextHistory = history.slice(0, -1);
      setHistory(nextHistory);
      setGeneratedUrl(nextHistory[nextHistory.length - 1]);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Introduction banner */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
        <div className="space-y-1">
          <h2 className="text-xl font-bold font-serif text-slate-800 dark:text-white flex items-center gap-2">
            🎨 AI Visual Laboratory • విజువల్ లాబొరేటరీ
          </h2>
          <p className="text-xs text-slate-400">
            Combine text prompts, themed styles, and aspect ratios to create or edit memory-assisting illustrative flashcards with Gemini 3.1.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Configuration Panel (Col 5) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Sliders className="w-4 h-4 text-indigo-500" /> Lab Configurations
            </h3>
            {onNavigate && (
              <button 
                onClick={() => onNavigate("dictionary", { search: selectedVerb?.v1 || "" })}
                className="text-xs font-semibold text-indigo-500 hover:text-indigo-600 flex items-center gap-1 transition-colors bg-indigo-50 dark:bg-slate-700 p-1.5 px-2.5 rounded-lg"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            )}
          </div>

          {/* Toggle Custom vs Verb */}
          <div className="flex bg-slate-50 dark:bg-slate-900 p-1 rounded-xl">
            <button
              onClick={() => setUseCustom(false)}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition ${
                !useCustom
                  ? "bg-white dark:bg-slate-800 text-indigo-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Learn Verb Visually
            </button>
            <button
              onClick={() => setUseCustom(true)}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition ${
                useCustom
                  ? "bg-white dark:bg-slate-800 text-indigo-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Custom Text Prompt
            </button>
          </div>

          {!useCustom ? (
            /* Selected Verb */
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Choose Verb</label>
              <select
                value={selectedVerb?.id || ""}
                onChange={(e) => {
                  const match = allVerbs.find(v => v.id === parseInt(e.target.value, 10));
                  if (match) setSelectedVerb(match);
                }}
                className="w-full text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2.5 px-4 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans text-slate-800 dark:text-white"
              >
                {allVerbs.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.v1} - {v.telugu}
                  </option>
                ))}
              </select>

              {selectedVerb && (
                <div className="p-3 bg-indigo-50/30 rounded-xl text-xs space-y-1">
                  <div className="font-semibold text-slate-600">Context example model:</div>
                  <div className="text-slate-500 italic" dangerouslySetInnerHTML={{ __html: selectedVerb.example }}></div>
                </div>
              )}
            </div>
          ) : (
            /* Custom Prompt Input */
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Custom Prompts</label>
              <textarea
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Describe the image you want to create (e.g. 'A small brown puppy jumping over a wooden fence in a sunny backyard, watercolor painting style')"
                rows={4}
                className="w-full text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2.5 px-4 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-white font-sans"
              />
            </div>
          )}

          {/* Style Configuration */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Artistic Style</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "anime", label: "Anime Art", emoji: "🌸" },
                { id: "cartoon", label: "3D Cartoon", emoji: "🧸" },
                { id: "watercolor", label: "Watercolor", emoji: "🎨" },
                { id: "isometric", label: "Isometric", emoji: "🧱" },
                { id: "photorealistic", label: "Photo", emoji: "📸" }
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setStyle(item.id)}
                  className={`py-2 px-3 text-xs rounded-xl border text-left font-semibold flex items-center gap-1.5 transition ${
                    style === item.id
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-bold"
                      : "border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900/50 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <span>{item.emoji}</span> {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Aspect Ratio */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Aspect Ratio</label>
            <div className="flex bg-slate-50 dark:bg-slate-900 p-1 rounded-xl gap-1">
              {[
                { id: "1:1", label: "1:1 Square" },
                { id: "4:3", label: "4:3 Standard" },
                { id: "16:9", label: "16:9 Wide" }
              ].map((ratio) => (
                <button
                  key={ratio.id}
                  onClick={() => setAspectRatio(ratio.id)}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition ${
                    aspectRatio === ratio.id
                      ? "bg-white dark:bg-slate-800 text-indigo-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {ratio.label}
                </button>
              ))}
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={loading || editing}
            className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 text-white rounded-xl font-bold transition shadow-md hover:scale-102 duration-200"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Sparkles className="w-5 h-5 fill-current" />
            )}
            {loading ? "Generating Artwork..." : "Render Image with Gemini"}
          </button>
        </div>

        {/* Output & Editing Canvas (Col 7) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          
          {/* Main Visual Frame */}
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col items-center justify-center min-h-[450px] relative overflow-hidden">
            
            {/* Loading Cover */}
            {(loading || editing) && (
              <div className="absolute inset-0 bg-white/95 dark:bg-slate-900/95 z-30 flex flex-col items-center justify-center p-8 text-center animate-fade-in">
                <div className="w-16 h-14 relative flex items-center justify-center">
                  <Wand2 className="w-10 h-10 text-indigo-500 animate-pulse" />
                  <Loader2 className="w-14 h-14 text-cyan-400 absolute animate-spin border-t-2" />
                </div>
                <div className="mt-6 space-y-2">
                  <h3 className="font-bold text-slate-800 dark:text-white">
                    {editing ? "Editing Image..." : "Visualizing Vocabulary..."}
                  </h3>
                  <p className="text-xs text-indigo-500 dark:text-indigo-400 font-semibold max-w-sm">
                    {editing ? editMessages[loadingStep] : loadingMessages[loadingStep]}
                  </p>
                </div>
              </div>
            )}

            {/* Render Output */}
            {generatedUrl ? (
              <div className="w-full flex flex-col items-center gap-6 animate-fade-in">
                
                {/* Image aspect container */}
                <div 
                  className="w-full bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center justify-center overflow-hidden"
                  style={{
                    aspectRatio: aspectRatio === "16:9" ? "16/9" : aspectRatio === "4:3" ? "4/3" : "1/1",
                    maxHeight: "400px"
                  }}
                >
                  <img
                    src={generatedUrl}
                    alt="AI Visual Flashcard"
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>

                {/* Info and Actions */}
                <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
                  <div className="text-xs text-slate-400 max-w-sm">
                    💡 **Tip**: Type edit prompts below to modify elements of this image.
                  </div>

                  <div className="flex items-center gap-2 self-end">
                    {/* Undo option */}
                    {history.length > 1 && (
                      <button
                        onClick={handleUndo}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:text-slate-300 transition"
                      >
                        Undo Edit
                      </button>
                    )}

                    {/* Download */}
                    <a
                      href={generatedUrl}
                      download={`flashcard-${selectedVerb?.v1 || "custom"}.png`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-900 dark:hover:bg-slate-750 dark:text-slate-300 font-bold text-xs rounded-xl transition shadow-sm"
                    >
                      <Download className="w-3.5 h-3.5" /> Download PNG
                    </a>
                  </div>
                </div>

                {/* Multimodal EDIT image Prompt box */}
                <div className="w-full bg-indigo-50/20 dark:bg-slate-900/30 p-5 rounded-2xl border border-indigo-50/40 dark:border-slate-800 space-y-3">
                  <h4 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Edit2 className="w-3.5 h-3.5" /> Edit generated image with instructions
                  </h4>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editPrompt}
                      onChange={(e) => setEditPrompt(e.target.value)}
                      placeholder="e.g., 'change background to sunset' or 'add a cat playing violin next to him'..."
                      className="flex-1 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2.5 px-4 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-white"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && editPrompt.trim() && !editing) {
                          handleEdit();
                        }
                      }}
                    />
                    <button
                      onClick={handleEdit}
                      disabled={editing || !editPrompt.trim()}
                      className="px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition flex items-center gap-1"
                    >
                      <Wand2 className="w-3.5 h-3.5" /> Modify
                    </button>
                  </div>
                </div>

              </div>
            ) : (
              /* Empty Frame Placeholder */
              <div className="flex flex-col items-center justify-center text-center p-8 gap-4 text-slate-400">
                <div className="w-20 h-20 rounded-full bg-indigo-50 dark:bg-slate-900 flex items-center justify-center text-indigo-400">
                  <ImageIcon className="w-10 h-10 animate-bounce" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                    Image Lab Empty • కళాశాల సిద్ధంగా ఉంది
                  </h3>
                  <p className="text-xs max-w-sm">
                    Select a verb from our configuration menu or write a custom descriptive prompt, pick your style preference, and click Render! Gemini will construct a tailored visual learning card.
                  </p>
                </div>
              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
};
