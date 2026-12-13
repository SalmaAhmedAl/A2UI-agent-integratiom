import { useState } from "react";
import { A2uiSurface, type ReactCatalogComponent } from "@a2ui/react";
import { MessageProcessor } from "@a2ui/web_core";
import { basicCatalog } from "@a2ui/web_core/catalogs/basic/v1";

export default function App() {
  const [prompt, setPrompt] = useState("Plan a relaxed 3-day weekend in Kyoto for a first-time visitor.");
  const [processor, setProcessor] = useState<MessageProcessor<ReactCatalogComponent> | null>(null);
  const [wireMessages, setWireMessages] = useState<unknown[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setProcessor(null);
    setWireMessages([]);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? "The agent request failed.");
      }

      // A new processor per request keeps this sample to one fresh surface.
      const nextProcessor = new MessageProcessor<ReactCatalogComponent>([basicCatalog]);
      nextProcessor.processMessages(payload);
      setWireMessages(payload);
      setProcessor(nextProcessor);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  const surfaces = processor
    ? Array.from(processor.model.surfacesMap.values())
    : [];

  return (
    <main className="page">
      <header className="hero">
        <p className="eyebrow">LOCAL MODEL · A2UI</p>
        <h1>Ask for a plan. Get an interface.</h1>
        <p className="intro">
          Qwen 2.5 runs through Ollama on your machine. The agent compiles its
          A2UI response, and this React app renders it with the A2UI catalog.
        </p>
      </header>

      <form className="prompt-form" onSubmit={generate}>
        <label htmlFor="prompt">What should the agent help with?</label>
        <textarea
          id="prompt"
          rows={3}
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="e.g. Plan a quiet Saturday in Copenhagen"
        />
        <button type="submit" disabled={busy || !prompt.trim()}>
          {busy ? "Asking Qwen 2.5…" : "Generate A2UI"}
        </button>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {busy && <p className="status">Waiting for the local model…</p>}

      <section className="result" aria-live="polite">
        {surfaces.map((surface) => (
          <A2uiSurface key={surface.id} surface={surface} />
        ))}
      </section>

      {wireMessages.length > 0 && (
        <details className="wire">
          <summary>Inspect the A2UI JSON sent to the client</summary>
          <pre>{JSON.stringify(wireMessages, null, 2)}</pre>
        </details>
      )}

      <footer>
        The agent and renderer share an allowlisted catalog. The model returns
        a declarative UI description, not HTML or JavaScript.
      </footer>
    </main>
  );
}
