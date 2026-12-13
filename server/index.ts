import "dotenv/config";
import express from "express";
import {
  A2uiGenerator,
  CatalogConfig,
  ExpressFormatFactory,
} from "@a2ui/agent";
import { basicCatalog } from "@a2ui/web_core/catalogs/basic/v1";

const app = express();
app.use(express.json({ limit: "32kb" }));

const ollamaBaseUrl = (process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434").replace(/\/$/, "");
const ollamaModel = process.env.OLLAMA_MODEL ?? "qwen2.5";
const port = Number(process.env.AGENT_PORT ?? 3001);

// The same catalog must be registered on the agent and the client renderer.
const generator = new A2uiGenerator(
  [new CatalogConfig(basicCatalog)],
  undefined,
  new ExpressFormatFactory(),
);

app.post("/api/generate", async (req, res) => {
  const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
  if (!prompt) {
    res.status(400).json({ error: "Send a non-empty prompt." });
    return;
  }

  // This demo starts a fresh surface per request, so each request gets a fresh
  // processor/state. The SDK compiles and validates the model output.
  const requestProcessor = generator.createProcessor({
    "1.0": { supportedCatalogIds: [basicCatalog.id] },
  });
  const systemPrompt = [
    "You are an assistant that responds by composing a small useful interface.",
    "For this request, create exactly one trip-planning result surface using only components from the A2UI catalog below.",
    "Use a Card with a Column and concise Text components: include a clear title, a short summary, and 2–4 practical itinerary ideas or steps.",
    "Do not invent bookings, live availability, or verified prices. Do not include prose outside the A2UI block.",
    requestProcessor.promptSnippet,
  ].join("\n\n");

  try {
    const ollamaResponse = await fetch(`${ollamaBaseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: ollamaModel,
        stream: false,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt },
        ],
        options: { temperature: 0.2 },
      }),
    });

    if (!ollamaResponse.ok) {
      const detail = await ollamaResponse.text();
      res.status(502).json({
        error: `Ollama returned HTTP ${ollamaResponse.status}. Is Ollama running and is ${ollamaModel} installed?`,
        detail,
      });
      return;
    }

    const result = (await ollamaResponse.json()) as {
      message?: { content?: string };
    };
    const modelText = result.message?.content;
    if (!modelText) {
      res.status(502).json({ error: "Ollama returned an empty assistant message." });
      return;
    }

    const parts = requestProcessor.parseResponse(modelText);
    const messages = parts.flatMap((part) => (part.type === "a2ui" ? part.a2ui : []));

    if (messages.length === 0) {
      res.status(502).json({
        error: "The model did not return a valid A2UI block. Try a simpler prompt or a larger Qwen2.5 model.",
        modelOutput: modelText,
      });
      return;
    }

    res.json(messages);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const isConnectionError = message.includes("fetch failed") || message.includes("ECONNREFUSED");
    res.status(isConnectionError ? 503 : 500).json({
      error: isConnectionError
        ? `Cannot reach Ollama at ${ollamaBaseUrl}. Start Ollama on this same machine, then retry.`
        : message,
    });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, model: ollamaModel, ollamaBaseUrl });
});

app.listen(port, "127.0.0.1", () => {
  console.log(`A2UI agent listening at http://127.0.0.1:${port}`);
  console.log(`Ollama model: ${ollamaModel} (${ollamaBaseUrl})`);
});
