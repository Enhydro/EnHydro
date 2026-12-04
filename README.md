<p align="center">
  <img src="resources/logo.png" width="156" alt="EnHydro crystal icon" />
</p>

<h1 align="center">EnHydro</h1>

<p align="center">
  <strong>Private, on-device AI — with the full local Pro workspace unlocked for everyone.</strong>
</p>

<p align="center">
  Run open models for <em>chat, vision, reasoning, image &amp; video generation, speech, and embeddings</em> entirely on your own hardware behind a single OpenAI-compatible gateway, paired with an opt-in personal memory, productivity, and assistant layer that never leaves your device.
</p>

<p align="center">
  <a href="https://github.com/Enhydro/Enhydro/releases/latest"><strong>Download</strong></a> ·
  <a href="#visual-tour">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#local-openai-compatible-gateway">Local Gateway</a> ·
  <a href="#build-from-source">Build from Source</a> ·
  <a href="#architecture">Architecture</a>
</p>

<p align="center">
  <img alt="Windows x64" src="https://img.shields.io/badge/Windows-x64-0f172a?style=flat-square&logo=windows&logoColor=white" />
  <img alt="macOS Apple Silicon" src="https://img.shields.io/badge/macOS-Apple%20Silicon-0f172a?style=flat-square&logo=apple&logoColor=white" />
  <img alt="Linux x64" src="https://img.shields.io/badge/Linux-x64-0f172a?style=flat-square&logo=linux&logoColor=white" />
  <img alt="License AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-2563eb?style=flat-square" />
  <img alt="100% On-Device" src="https://img.shields.io/badge/inference-100%25%20local-0891b2?style=flat-square" />
  <img alt="Local Pro Unlocked" src="https://img.shields.io/badge/edition-local%20pro%20unlocked-10b981?style=flat-square" />
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/chat-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/chat-light.webp" />
    <img src="src/renderer/src/assets/guide/chat-dark.webp" width="96%" alt="EnHydro Desktop Studio" />
  </picture>
</p>

<p align="center">
  <sub>All screenshots automatically adapt to GitHub's dark and light themes.</sub>
</p>

---

## What Is EnHydro?

Most local AI tools stop at a chat box. **EnHydro** combines three layers into one self-contained, local-first desktop platform — with **no cloud inference, no accounts, no API keys, and no paid Pro paywall**:

- **A Complete AI Studio** — Chat with text, vision, and reasoning models; generate images and video locally; render live HTML/React/SVG/Mermaid artifacts in a sandbox; build RAG projects over your own documents; and connect MCP tools.
- **A Local OpenAI-Compatible Gateway** — Serve every installed modality from `http://127.0.0.1:7878/v1` for your own scripts, editors, and apps — or run headless in server-only mode.
- **A Full Local Pro Workspace (Unlocked)** — Replaces paid, license-gated tiers with a 100% local, AGPL-3.0 implementation of every Pro feature: `Day` timeline, `Entities` CRM, `Replay`, `Reflect`, `Meetings`, `Dictation`, `Clipboard`, `Scribe`, `Notes`, `Vault`, `God Mode`, `Skills`, and approval-gated `Actions`.

> **Privacy first:** Every model runs locally via bundled `llama.cpp`, `stable-diffusion.cpp`, `whisper.cpp`, [`sherpa-onnx`](https://github.com/k2-fsa/sherpa-onnx), and **Kokoro-82M**. Your chats, documents, recordings, notes, clipboard history, and vault stay encrypted on your machine.

---

## Visual Tour

### Studio, Models &amp; Tools

<table>
<tr>
<td width="50%" valign="top">
  <strong>Model Catalog &amp; Hugging Face</strong><br>
  <sub>Curated size-bucketed recommendations, direct GGUF search, and multi-GPU / VRAM controls.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/models-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/models-light.webp" />
    <img src="src/renderer/src/assets/guide/models-dark.webp" width="100%" alt="EnHydro Models" />
  </picture>
</td>
<td width="50%" valign="top">
  <strong>Projects &amp; Local RAG</strong><br>
  <sub>Group conversations with PDF, DOCX, Markdown, image, audio, and video files grounded in cited local snippets.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/projects-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/projects-light.webp" />
    <img src="src/renderer/src/assets/guide/projects-dark.webp" width="100%" alt="EnHydro Projects" />
  </picture>
</td>
</tr>
<tr>
<td width="50%" valign="top">
  <strong>Connectors (MCP)</strong><br>
  <sub>Attach Model Context Protocol servers and run local or remote tools inside an agentic chat loop.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/connectors-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/connectors-light.webp" />
    <img src="src/renderer/src/assets/guide/connectors-dark.webp" width="100%" alt="EnHydro Connectors" />
  </picture>
</td>
<td width="50%" valign="top">
  <strong>On-Device Image Generation</strong><br>
  <sub>Local diffusion with live per-step previews, progress/ETA, and a saved artifacts gallery.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/images-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/images-light.webp" />
    <img src="src/renderer/src/assets/guide/images-dark.webp" width="100%" alt="EnHydro Image Generation" />
  </picture>
</td>
</tr>
<tr>
<td width="50%" valign="top">
  <strong>God Mode</strong><br>
  <sub>Personality-driven assistant backed by your projects, notes, and local memory.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/explore-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/explore-light.webp" />
    <img src="src/renderer/src/assets/guide/explore-dark.webp" width="100%" alt="EnHydro God Mode" />
  </picture>
</td>
<td width="50%" valign="top">
  <strong>Encrypted Device Pairing</strong><br>
  <sub>Pair your devices over your local network with end-to-end encrypted peer sync.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/devices-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/devices-light.webp" />
    <img src="src/renderer/src/assets/guide/devices-dark.webp" width="100%" alt="EnHydro Devices" />
  </picture>
</td>
</tr>
</table>

### Local Pro Workspace (All Built In)

<table>
<tr>
<td width="50%" valign="top">
  <strong>Day Timeline</strong><br>
  <sub>Structured workday timeline, time-by-app breakdown, and open to-dos built locally.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/day-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/day-light.webp" />
    <img src="src/renderer/src/assets/guide/day-dark.webp" width="100%" alt="EnHydro Day Timeline" />
  </picture>
</td>
<td width="50%" valign="top">
  <strong>Entities CRM</strong><br>
  <sub>Private, auto-organized profiles of people, projects, and organizations you work with.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/entities-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/entities-light.webp" />
    <img src="src/renderer/src/assets/guide/entities-dark.webp" width="100%" alt="EnHydro Entities" />
  </picture>
</td>
</tr>
<tr>
<td width="50%" valign="top">
  <strong>Meetings</strong><br>
  <sub>Local meeting capture, Whisper transcription, summaries, and extracted action items.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/meetings-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/meetings-light.webp" />
    <img src="src/renderer/src/assets/guide/meetings-dark.webp" width="100%" alt="EnHydro Meetings" />
  </picture>
</td>
<td width="50%" valign="top">
  <strong>Unified Search</strong><br>
  <sub>Instant local search across chats, notes, meetings, clipboard history, and memory.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/search-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/search-light.webp" />
    <img src="src/renderer/src/assets/guide/search-dark.webp" width="100%" alt="EnHydro Unified Search" />
  </picture>
</td>
</tr>
</table>

<details>
<summary><strong>Expand full gallery</strong> — Reflect, Replay, Dictation, Clipboard, Scribe, Notes, Vault, Actions, Notifications &amp; Video</summary>
<br>
<table>
<tr>
<td width="50%" valign="top">
  <strong>Reflect</strong> — attention balance &amp; Day/Week trends<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/reflect-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/reflect-light.webp" />
    <img src="src/renderer/src/assets/guide/reflect-dark.webp" width="100%" alt="EnHydro Reflect" />
  </picture>
</td>
<td width="50%" valign="top">
  <strong>Replay</strong> — scrub back through your captured workday<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/replay-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/replay-light.webp" />
    <img src="src/renderer/src/assets/guide/replay-dark.webp" width="100%" alt="EnHydro Replay" />
  </picture>
</td>
</tr>
<tr>
<td width="50%" valign="top">
  <strong>Dictation</strong> — on-device speech-to-text pasted anywhere<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/voice-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/voice-light.webp" />
    <img src="src/renderer/src/assets/guide/voice-dark.webp" width="100%" alt="EnHydro Dictation" />
  </picture>
</td>
<td width="50%" valign="top">
  <strong>Clipboard</strong> — searchable history + quick-paste popup<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/clipboard-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/clipboard-light.webp" />
    <img src="src/renderer/src/assets/guide/clipboard-dark.webp" width="100%" alt="EnHydro Clipboard" />
  </picture>
</td>
</tr>
<tr>
<td width="50%" valign="top">
  <strong>Scribe</strong> — local grammar, clarity, and tone assistant<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/scribe-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/scribe-light.webp" />
    <img src="src/renderer/src/assets/guide/scribe-dark.webp" width="100%" alt="EnHydro Scribe" />
  </picture>
</td>
<td width="50%" valign="top">
  <strong>Notes</strong> — local Markdown notes you own<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/notes-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/notes-light.webp" />
    <img src="src/renderer/src/assets/guide/notes-dark.webp" width="100%" alt="EnHydro Notes" />
  </picture>
</td>
</tr>
<tr>
<td width="50%" valign="top">
  <strong>Vault</strong> — encrypted local credentials &amp; secrets<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/vault-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/vault-light.webp" />
    <img src="src/renderer/src/assets/guide/vault-dark.webp" width="100%" alt="EnHydro Vault" />
  </picture>
</td>
<td width="50%" valign="top">
  <strong>Actions</strong> — approval-gated tasks &amp; audit log<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/actions-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/actions-light.webp" />
    <img src="src/renderer/src/assets/guide/actions-dark.webp" width="100%" alt="EnHydro Actions" />
  </picture>
</td>
</tr>
<tr>
<td width="50%" valign="top">
  <strong>Notifications</strong> — approvals and to-dos waiting on you<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/notifications-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/notifications-light.webp" />
    <img src="src/renderer/src/assets/guide/notifications-dark.webp" width="100%" alt="EnHydro Notifications" />
  </picture>
</td>
<td width="50%" valign="top">
  <strong>Video</strong> — local video generation library<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/video-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/video-light.webp" />
    <img src="src/renderer/src/assets/guide/video-dark.webp" width="100%" alt="EnHydro Video" />
  </picture>
</td>
</tr>
</table>
</details>

---

## Features

Everything below is included out of the box — no license keys, no subscriptions, and no feature gates.

### AI Studio &amp; Local Inference
- **Chat, Vision &amp; Reasoning** — Streaming conversations with toggleable thinking mode, image understanding, per-chat temperature/context controls, and multi-GPU / VRAM allocation.
- **Image &amp; Video Generation** — Text-to-image and image-to-image via `stable-diffusion.cpp` (CUDA, Vulkan, Metal, CPU) with live step previews, ETA, cancel, lightbox, and a local media gallery.
- **Live Artifacts / Canvas** — Sandboxed local preview for generated HTML, React/JSX, SVG, Mermaid diagrams, and Markdown with Code/Preview toggle and export.
- **Projects &amp; Local RAG** — Organize chats by workspace, attach `txt`, `md`, `PDF`, `DOCX`, images, audio, and video, and chat with cited local retrieval backed by LanceDB.
- **Connectors (MCP) &amp; Tools** — Built-in tools plus any Model Context Protocol servers you configure, invoked directly inside chat.
- **Model Catalog** — Curated recommendations by hardware tier alongside direct Hugging Face GGUF search and per-modality model switching.

### Local Pro Memory, Writing &amp; Productivity
- **Day, Reflect &amp; Replay** — Opt-in local screen capture (with a visible indicator) → OCR → structured workday timeline, attention analytics, and scrubbable screen replay.
- **Entities &amp; Unified Search** — Auto-built local profiles for people, projects, and companies, searchable across chats, notes, meetings, and clipboard entries.
- **Meetings &amp; Dictation** — Local meeting recording and Whisper / Parakeet transcription, system-wide push-to-talk or tap-to-toggle dictation pasted at your cursor, and Kokoro-82M text-to-speech.
- **Scribe &amp; Notes** — On-device grammar, spelling, clarity, and tone assistant with a personal dictionary, plus plain-file Markdown notes.
- **Clipboard &amp; Vault** — Searchable clipboard history (text, images, PDFs, files) with a quick-paste popup, plus an encrypted local credential vault.

### Assistant, Approvals &amp; Local Sync
- **God Mode &amp; Skills** — Customizable assistant personalities (`General`, `Work`, `Relationships`, `Wellbeing`, `Money`, `Creativity`) grounded in your local memory, plus reusable `/skills` workflows.
- **Approval-Gated Actions** — Every automated or external action passes through an explicit approval queue and audit log before executing.
- **Encrypted Device Pairing** — Peer-to-peer local network pairing for your own devices.

---

## Local OpenAI-Compatible Gateway

EnHydro runs a local HTTP gateway on **`http://127.0.0.1:7878`** implementing the OpenAI API — no API key needed:

| Capability | Endpoint |
| --- | --- |
| Chat (text + vision) | `POST /v1/chat/completions` |
| Image generation &amp; edits | `POST /v1/images/generations`, `POST /v1/images/edits` |
| Speech → Text | `POST /v1/audio/transcriptions` |
| Text → Speech | `POST /v1/audio/speech` |
| Embeddings | `POST /v1/embeddings` |
| Models | `GET /v1/models` |

```bash
curl http://127.0.0.1:7878/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model":"local","messages":[{"role":"user","content":"Hello from EnHydro!"}]}'
```

```python
from openai import OpenAI

client = OpenAI(base_url="http://127.0.0.1:7878/v1", api_key="not-needed")
reply = client.chat.completions.create(
    model="local",
    messages=[{"role": "user", "content": "Explain why local AI matters in one sentence."}],
)
print(reply.choices[0].message.content)
```

Interactive API docs and the OpenAPI schema are available locally at `http://127.0.0.1:7878/docs` and `http://127.0.0.1:7878/openapi.json`.

### Headless Server Mode

Run only the inference gateway (no desktop UI, no capture) on a workstation or homelab box:

```bash
OFFGRID_SERVER_ONLY=1 npm run gateway
```

Manage models over HTTP with no UI required:

| Action | Endpoint |
| --- | --- |
| List catalog | `GET /v1/models/catalog` |
| List installed | `GET /v1/models/installed` |
| Active model per modality | `GET /v1/models/active` |
| Pull a model | `POST /v1/models/pull` `{ "id": "…" }` → poll `GET /v1/models/pull/status?id=…` |
| Activate a model | `POST /v1/models/activate` `{ "id": "…", "kind"?: "image\|speech\|transcription" }` |
| Delete a model | `POST /v1/models/delete` `{ "id": "…" }` |

---

## Build from Source

This repository is **completely self-contained** — the Electron app (`src/`), full local Pro suite (`pro/`), UI component library (`packages/ui-library`), and all workspace packages (`packages/*`) are included directly so anyone can clone, install, and build immediately.

### Windows (x64)

**Prerequisites:** Node.js 20+, Python 3.12, Visual Studio 2022 Build Tools (for native addons), and Git.

```powershell
git clone https://github.com/Enhydro/Enhydro.git
cd Enhydro
npm install
./scripts/fetch-win-binaries.ps1   # fetches win64 llama.cpp, whisper.cpp, sd.cpp, ffmpeg into resources/bin
npm run dev                        # launch EnHydro locally
npm run build:win                  # package dist\win-unpacked\EnHydro.exe + dist\nsis-web\EnHydro-*-setup.exe
```

### macOS (Apple Silicon)

```bash
git clone https://github.com/Enhydro/Enhydro.git
cd Enhydro
git lfs install && git lfs pull    # pulls bundled macOS native binaries
npm install
npm run dev                        # launch EnHydro locally
npm run build:mac                  # package macOS .dmg
```

### Linux (x64, Ubuntu 24.04+)

```bash
git clone https://github.com/Enhydro/Enhydro.git
cd Enhydro
npm install
npm run build:linux                # builds AppImage / .deb (uses Docker for CUDA Whisper/image runtimes)
```

> On Ubuntu 24.04 you can also bootstrap build dependencies with `scripts/Setup-OGAD-Source.sh`. At runtime, the packaged app does not require Docker or a CUDA toolkit — it uses the host NVIDIA driver, with Vulkan and CPU fallbacks.

### Common Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Run EnHydro in development mode |
| `npm run gateway` | Start the headless OpenAI-compatible gateway on `:7878` |
| `npm run typecheck` | Type-check main, preload, and renderer TypeScript projects |
| `npm test` | Run unit and integration test suites |
| `npm run build` | Compile main, preload, and renderer bundles into `out/` |
| `npm run build:win` / `build:mac` / `build:linux` | Build native desktop installers |

---

## Architecture

```mermaid
flowchart LR
  UI["Renderer (React 19 + Tailwind v4 + ui-library)"]
  IPC["Preload / IPC Bridge"]
  MAIN["Electron Main Process & Local Pro Services"]
  GW["OpenAI-Compatible Gateway (:7878)"]
  RT["Local Runtimes (llama.cpp, whisper.cpp, sd.cpp, sherpa-onnx, Kokoro)"]
  DB["Encrypted Storage (SQLCipher + LanceDB)"]

  UI <--> IPC <--> MAIN
  GW <--> MAIN
  MAIN <--> RT
  MAIN <--> DB
```

| Directory | Role |
| --- | --- |
| `src/main` | Electron main process, local runtime orchestration, HTTP gateway, SQLite/LanceDB storage, IPC |
| `src/preload` | Typed `contextBridge` API exposed to the renderer |
| `src/renderer` | React 19 + Tailwind v4 desktop UI, adaptive light/dark theme tokens, and interactive feature guide |
| `src/shared` | Shared types, product identity, ports, and runtime contracts |
| `pro/` | Built-in local Pro modules (Day, Entities, Replay, Reflect, Meetings, Dictation, Clipboard, Scribe, Notes, Vault, God Mode, Actions, Sync) |
| `packages/ui-library` | `@offgrid/operator-ui` component library and design system |
| `packages/*` | Vendored workspace packages (`automation`, `clipboard`, `design`, `executorch-speech`, `failures`, `features`, `i18n`, `models`, `notes`, `notes-editor`, `rag`, `speech`, `sync`, `ui`, `use`, `writing`) |

**Tech stack:** Electron 39 · React 19 · TypeScript · Tailwind CSS v4 · `electron-vite` · `better-sqlite3-multiple-ciphers` · `@lancedb/lancedb` · `llama.cpp` · `whisper.cpp` · `stable-diffusion.cpp` · `sherpa-onnx` · `ffmpeg`.

---

## Privacy &amp; Security

- **100% Local Inference:** Text, vision, image, video, speech, and embedding models execute locally on your hardware — works fully offline.
- **Encrypted Storage:** Local databases and vault credentials are protected with SQLCipher (`better-sqlite3-multiple-ciphers`) and OS keychain storage.
- **Opt-In Only:** Optional telemetry and crash reporting are off by default and never collect prompts, replies, file names, paths, or URLs.

---

## License

Licensed under **[AGPL-3.0](LICENSE)**.
