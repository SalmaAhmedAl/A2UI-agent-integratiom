# A2UI + local Ollama sample

A minimal local demo that connects a **Qwen 2.5 model served by Ollama** to an **A2UI agent** and an **official React A2UI renderer**.

The flow is:

```text
Prompt in React
   → local Express server
   → Ollama /api/chat (Qwen 2.5)
   → A2UI Agent SDK parses and validates the model's A2UI Express output
   → A2UI v1.0 JSON messages
   → React MessageProcessor + A2uiSurface render the interface
```

The model generates a declarative A2UI interface, not HTML or JavaScript. Both server and client register the Basic Catalog, which limits the components the agent can ask the renderer to display.

For a prompt such as “Plan a weekend in Kyoto,” the model is instructed to produce a compact A2UI Express block, for example:

```text
<a2ui>
root = Card(Column([
  Text("Kyoto weekend plan"),
  Text("Day 1: Explore Higashiyama."),
  Text("Day 2: Visit Arashiyama."),
  Text("Day 3: Enjoy a relaxed café morning.")
]))
</a2ui>
```

The A2UI Agent SDK compiles and validates that notation, then sends standard v1.0 wire messages to the React app. The UI has a wire-message inspector so you can see the JSON.

## Requirements

- Node.js 20 or newer
- Ollama installed and running on the same machine as this sample
- The Qwen 2.5 model available in Ollama

If needed, download the model with:

```bash
ollama pull qwen2.5
```

## Run locally

In one terminal, make sure the Ollama server is running. If it is not already running as a background service, start it with:

```bash
ollama serve
```

Then, in another terminal, from this repository:

```bash
npm install
cp .env.example .env
npm run dev
```

Open <http://127.0.0.1:5173>. Type a request or use the suggested Kyoto trip prompt, then select **Generate A2UI**. Expand **Inspect the A2UI JSON sent to the client** to see the wire messages.

You can also check the agent server at <http://127.0.0.1:3001/api/health>.

## Ollama settings

The sample defaults to:

```dotenv
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2.5
AGENT_PORT=3001
```

If your local Ollama model has a tag such as `qwen2.5:7b`, set that exact name as `OLLAMA_MODEL` in `.env`. `OLLAMA_BASE_URL` must be reachable from the **Node agent server**. If the server runs in a container or on another computer, `127.0.0.1` refers to that environment—not your desktop—so configure a reachable Ollama URL or run the app locally beside Ollama.

## Where to look

- `server/index.ts` — calls Ollama and compiles/validates model output with `@a2ui/agent`.
- `src/App.tsx` — sends prompts, processes returned messages, and mounts `A2uiSurface`.
- `.env.example` — local model and server settings.

## Security note

This is a learning sample, not a production agent. Add authentication, request limits, domain-tool validation, and user confirmation before adapting it for actions that change real data. At the time this sample was built, `npm audit` reported a high-severity transitive Zod advisory in the A2UI dependency tree with no compatible fix reported by the audit tool. Re-check package advisories before deploying; do not treat this demo as production-ready.
