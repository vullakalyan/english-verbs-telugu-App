import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Increase payload limits for handling base64 images
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ limit: "20mb", extended: true }));

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// API Routes
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// Simple in-memory store for server-side theme
let serverTheme = "light";

// Get current theme preference (Morning/Sun vs Night/Moon)
app.get("/api/theme", (req, res) => {
  res.json({ theme: serverTheme });
});

// Save current theme preference (Morning/Sun vs Night/Moon)
app.post("/api/theme", (req, res) => {
  const { theme } = req.body;
  if (theme === "light" || theme === "dark") {
    serverTheme = theme;
    console.log(`Server theme updated to: ${serverTheme}`);
    return res.json({ success: true, theme: serverTheme });
  }
  res.status(400).json({ success: false, error: "Invalid theme value" });
});

// 1. Generate Image Endpoint
app.post("/api/generate-image", async (req, res) => {
  try {
    const { prompt, aspectRatio } = req.body;
    if (!prompt) {
      return res.status(400).json({ success: false, error: "Prompt is required" });
    }

    console.log(`Generating free image for prompt: "${prompt}", ratio: ${aspectRatio || "1:1"}`);

    let width = 1024;
    let height = 1024;
    if (aspectRatio === "16:9") { width = 1024; height = 576; }
    else if (aspectRatio === "9:16") { width = 576; height = 1024; }
    else if (aspectRatio === "4:3") { width = 1024; height = 768; }
    else if (aspectRatio === "3:4") { width = 768; height = 1024; }

    const encodedPrompt = encodeURIComponent(prompt);
    // Use pollinations.ai for free image generation
    const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&nologo=true`;
    
    const imageResponse = await fetch(pollinationsUrl);
    if (!imageResponse.ok) {
      throw new Error("Failed to generate free image from external API.");
    }
    
    const arrayBuffer = await imageResponse.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Image = buffer.toString("base64");

    res.json({
      success: true,
      imageUrl: `data:image/jpeg;base64,${base64Image}`,
      description: "Generated for free using Pollinations.ai"
    });

  } catch (error: any) {
    console.error("Image generation failed:", error);
    res.status(500).json({ 
      success: false, 
      error: error.message || "An unexpected error occurred during image generation." 
    });
  }
});

// 2. Edit/Modify Image Endpoint
app.post("/api/edit-image", async (req, res) => {
  try {
    const { image, prompt, aspectRatio } = req.body;
    if (!image || !prompt) {
      return res.status(400).json({ success: false, error: "Both initial image and edit instructions are required" });
    }

    console.log(`Editing image with instruction: "${prompt}" (Using free generation fallback)`);

    // Since true img2img requires a paid Gemini plan, we fallback to generating a new image based on the edit prompt.
    let width = 1024;
    let height = 1024;
    if (aspectRatio === "16:9") { width = 1024; height = 576; }
    else if (aspectRatio === "9:16") { width = 576; height = 1024; }
    else if (aspectRatio === "4:3") { width = 1024; height = 768; }
    else if (aspectRatio === "3:4") { width = 768; height = 1024; }

    const encodedPrompt = encodeURIComponent(prompt);
    const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&nologo=true`;
    
    const imageResponse = await fetch(pollinationsUrl);
    if (!imageResponse.ok) {
      throw new Error("Failed to generate edited image from external API.");
    }
    
    const arrayBuffer = await imageResponse.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Image = buffer.toString("base64");

    res.json({
      success: true,
      imageUrl: `data:image/jpeg;base64,${base64Image}`,
      description: "Edited/Re-generated for free using Pollinations.ai"
    });

  } catch (error: any) {
    console.error("Image editing failed:", error);
    res.status(500).json({ 
      success: false, 
      error: error.message || "An unexpected error occurred during image editing." 
    });
  }
});

// 3. AI Verb Explanation / Q&A Endpoint (Explain with Telugu support)
app.post("/api/explain-verb", async (req, res) => {
  try {
    const { verb, sentence, question } = req.body;
    if (!verb) {
      return res.status(400).json({ success: false, error: "Verb is required" });
    }

    console.log(`Explaining verb "${verb}"...`);

    const systemInstruction = `You are a world-class English learning assistant specializing in teaching English to Telugu-speaking students. 
Explain English verbs, their conjugations (V1, V2, V3, V4, V5), and their usage with clear, simple English and Telugu explanations and parallel translations. 
Always use professional, encouraging, and clear formatting. Keep explanations brief and structured. Provide parallel Telugu script translations for your examples.`;

    const prompt = question 
      ? `Explain or answer this question about the English verb "${verb}": "${question}"`
      : `Provide a quick learning card for the English verb "${verb}". Show its forms (V1: ${verb}, V2, V3) and explain its Telugu meaning and usage in the example sentence "${sentence}". Provide 2 more simple everyday example sentences with English and corresponding Telugu translation.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: { systemInstruction }
    });

    res.json({
      success: true,
      explanation: response.text
    });

  } catch (error: any) {
    console.error("AI explanation failed:", error);
    res.status(500).json({ 
      success: false, 
      error: error.message || "An error occurred while generating AI content." 
    });
  }
});

// Vite Setup for Dev vs Prod environments
async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Vite development server middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving static assets from dist/ folder in production...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server successfully started on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || "development"} mode.`);
  });
}

bootstrap().catch((err) => {
  console.error("Failed to bootstrap the server:", err);
  process.exit(1);
});
