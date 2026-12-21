import "dotenv/config";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import type { Request, Response } from "express";
import { GoogleGenAI } from "@google/genai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const TTS_MODEL = "gemini-3.8-flash-lite-tts";
const ALLOWED_VOICES = new Set(["Puck", "Charon", "Kore", "Fenrir", "Zephyr"]);
const MAX_CACHE_ENTRIES = 64;

// Dedicated module-scope v1beta client required for Gemini 3.8 TTS speechMetadata & speechConfig.
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const audioCache = new Map<string, string>();

function setCacheEntry(key: string, audioBase64: string): void {
  if (audioCache.has(key)) {
    audioCache.delete(key);
  } else if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = audioCache.keys().next().value;
    if (oldest) audioCache.delete(oldest);
  }
  audioCache.set(key, audioBase64);
}

interface TtsRequestBody {
  text?: unknown;
  voiceName?: unknown;
  style?: unknown;
}

async function synthesizeWithGemini(
  text: string,
  voiceName: string,
  style: string,
): Promise<string> {
  const part: Record<string, unknown> = { text };
  if (style) {
    part.speechMetadata = { style };
  }

  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ttsAi.models.generateContent({
        model: TTS_MODEL,
        contents: [
          {
            role: "user",
            parts: [part],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find(
        (p) => typeof p.inlineData?.data === "string" && p.inlineData.data.length > 0,
      );
      const base64Audio = audioPart?.inlineData?.data;
      if (!base64Audio) {
        throw new Error("Respons Gemini TTS tidak mengandung data audio.");
      }
      return base64Audio;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /500|502|503|504|ECONNRESET|ETIMEDOUT|fetch failed/i.test(msg);
      if (!isTransient || attempt === 1) break;
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }
  throw lastError;
}

function classifyGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(raw)) {
    return {
      status: 403,
      message: "API key Gemini tidak valid atau tidak memiliki izin. Silakan periksa Settings > Secrets.",
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return {
      status: 429,
      message: "Kuota permintaan Gemini TTS sedang penuh (429). Coba lagi sebentar lagi.",
    };
  }
  if (/NOT_FOUND|404/i.test(raw)) {
    return {
      status: 404,
      message: `Model TTS (${TTS_MODEL}) tidak ditemukan pada endpoint saat ini.`,
    };
  }
  return {
    status: 500,
    message: `Gagal membuat audio TTS: ${raw}`,
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: "256kb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      ok: true,
      ttsModel: TTS_MODEL,
      ttsReady: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post("/api/tts", async (req: Request, res: Response) => {
    const body = (req.body || {}) as TtsRequestBody;
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const rawVoice = typeof body.voiceName === "string" ? body.voiceName.trim() : "Kore";
    const voiceName = ALLOWED_VOICES.has(rawVoice) ? rawVoice : "Kore";
    const style = typeof body.style === "string" ? body.style.trim().slice(0, 240) : "";

    if (!text) {
      res.status(400).json({ error: "Teks dialog tidak boleh kosong." });
      return;
    }
    if (text.length > 600) {
      res.status(400).json({ error: "Teks dialog maksimal 600 karakter per baris." });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: "GEMINI_API_KEY belum tersedia di server. Silakan cek panel Settings > Secrets.",
      });
      return;
    }

    const cacheKey = crypto
      .createHash("sha256")
      .update(`${TTS_MODEL}|${voiceName}|${style}|${text}`)
      .digest("hex");

    const cached = audioCache.get(cacheKey);
    if (cached) {
      res.json({
        audioBase64: cached,
        mimeType: "audio/wav",
        voiceName,
        cached: true,
      });
      return;
    }

    try {
      const audioBase64 = await synthesizeWithGemini(text, voiceName, style);
      setCacheEntry(cacheKey, audioBase64);
      res.json({
        audioBase64,
        mimeType: "audio/wav",
        voiceName,
        cached: false,
      });
    } catch (err) {
      const { status, message } = classifyGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  const repoRoot = path.resolve(__dirname, "..");
  for (const mount of ["shared", "references", "blender", "project"]) {
    app.use(`/${mount}`, express.static(path.join(repoRoot, mount)));
  }

  if (process.env.NODE_ENV === "production") {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true",
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`Puppet Studio 2D server listening at http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start Puppet Studio 2D server:", err);
  process.exit(1);
});
