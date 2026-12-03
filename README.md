<p align="center">
  <img src="resources/logo.png" width="112" alt="EnHydro Logo" />
</p>

<h1 align="center">EnHydro</h1>

<p align="center">
  <strong>A private, local-first AI platform for your desktop — every capability unlocked, 100% on-device, and open-source under AGPL-3.0.</strong>
</p>

<p align="center">
  Run open models for <em>chat, vision, reasoning, image &amp; video generation, voice, and embeddings</em> behind one local OpenAI-compatible gateway — paired with an always-on personal memory, workspace, and assistant layer that never leaves your machine.
</p>

<p align="center">
  <a href="https://github.com/Enhydro/Enhydro/releases/latest">Download</a> ·
  <a href="#a-look-inside">Screenshots</a> ·
  <a href="#everything-included">Features</a> ·
  <a href="#local-openai-compatible-gateway">Local Gateway</a> ·
  <a href="#build-from-source">Build from Source</a> ·
  <a href="#repository-layout">Architecture</a>
</p>

<p align="center">
  <img alt="Windows x64" src="https://img.shields.io/badge/Windows-x64-0f172a?style=flat-square" />
  <img alt="macOS Apple Silicon" src="https://img.shields.io/badge/macOS-Apple%20Silicon-0f172a?style=flat-square" />
  <img alt="Linux x64" src="https://img.shields.io/badge/Linux-x64-0f172a?style=flat-square" />
  <img alt="License AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-2563eb?style=flat-square" />
  <img alt="100% On-Device" src="https://img.shields.io/badge/inference-100%25%20on--device-0891b2?style=flat-square" />
  <img alt="No Paywall" src="https://img.shields.io/badge/features-all%20unlocked-10b981?style=flat-square" />
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/chat-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/chat-light.webp" />
    <img src="src/renderer/src/assets/guide/chat-dark.webp" width="94%" alt="EnHydro Chat Studio" />
  </picture>
</p>

<p align="center">
  <sub>Screenshots automatically adapt to your GitHub dark or light theme.</sub>
</p>

---

## Why EnHydro?

**EnHydro** brings together a full local AI studio, an OpenAI-compatible inference gateway, and a complete **local Pro workspace** in a single desktop application — replacing paid, license-gated tiers with a **100% local, unlocked, open-source** platform. There is **no cloud inference, no account, no API key, and no paywall**.

All inference runs directly on your hardware via bundled `llama.cpp`, `stable-diffusion.cpp`, `whisper.cpp`, [`sherpa-onnx`](https://github.com/k2-fsa/sherpa-onnx), and **Kokoro-82M**. Your prompts, documents, recordings, notes, clipboard history, and vault stay encrypted on your own device.

| Pillar | What it gives you |
| --- | --- |
| **Local AI Studio** | Text, vision, and reasoning chat, on-device image &amp; video generation, sandboxed live artifacts, voice in/out, MCP connectors, and local RAG over your own files. |
| **OpenAI-Compatible Gateway** | One local endpoint (`http://127.0.0.1:7878/v1`) serving chat, vision, images, transcription, speech, and embeddings — usable from any OpenAI SDK or headless on a server. |
| **Memory, Workspace &amp; Assistant** | Opt-in local activity timeline (`Day`), `Entities` CRM, `Replay`, `Reflect`, `Meetings`, `Dictation`, `Clipboard`, `Scribe`, `Notes`, `Vault`, `God Mode`, and approval-gated `Actions` — all free and built in. |

---

## A Look Inside

### Core Studio &amp; Connectivity

<table>
<tr>
<td width="50%">
  <strong>Model Catalog &amp; Hugging Face</strong><br>
  <sub>Curated size-bucketed picks plus direct GGUF search and hardware-aware settings.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/models-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/models-light.webp" />
    <img src="src/renderer/src/assets/guide/models-dark.webp" width="100%" alt="EnHydro Models" />
  </picture>
</td>
<td width="50%">
  <strong>Projects &amp; Local RAG</strong><br>
  <sub>Group conversations with PDF, DOCX, Markdown, image, audio, and video sources.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/projects-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/projects-light.webp" />
    <img src="src/renderer/src/assets/guide/projects-dark.webp" width="100%" alt="EnHydro Projects" />
  </picture>
</td>
</tr>
<tr>
<td width="50%">
  <strong>Connectors (MCP)</strong><br>
  <sub>Attach Model Context Protocol servers and invoke local or remote tools mid-chat.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/connectors-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/connectors-light.webp" />
    <img src="src/renderer/src/assets/guide/connectors-dark.webp" width="100%" alt="EnHydro Connectors" />
  </picture>
</td>
<td width="50%">
  <strong>Image Generation</strong><br>
  <sub>Local diffusion with live step previews, progress/ETA, and an artifacts gallery.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/images-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/images-light.webp" />
    <img src="src/renderer/src/assets/guide/images-dark.webp" width="100%" alt="EnHydro Image Generation" />
  </picture>
</td>
</tr>
<tr>
<td width="50%">
  <strong>God Mode</strong><br>
  <sub>Personality-driven local assistant grounded in your projects and memory.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/explore-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/explore-light.webp" />
    <img src="src/renderer/src/assets/guide/explore-dark.webp" width="100%" alt="EnHydro God Mode" />
  </picture>
</td>
<td width="50%">
  <strong>Encrypted Device Pairing</strong><br>
  <sub>Pair devices over your local network with end-to-end encrypted peer sync.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/devices-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/devices-light.webp" />
    <img src="src/renderer/src/assets/guide/devices-dark.webp" width="100%" alt="EnHydro Devices" />
  </picture>
</td>
</tr>
</table>

### Personal Memory, Productivity &amp; Automation

<table>
<tr>
<td width="50%">
  <strong>Day Timeline</strong><br>
  <sub>Structured workday timeline, time-by-app breakdown, and open to-dos.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/day-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/day-light.webp" />
    <img src="src/renderer/src/assets/guide/day-dark.webp" width="100%" alt="EnHydro Day" />
  </picture>
</td>
<td width="50%">
  <strong>Entities</strong><br>
  <sub>Private, auto-built local CRM of people, projects, and companies.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/entities-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/entities-light.webp" />
    <img src="src/renderer/src/assets/guide/entities-dark.webp" width="100%" alt="EnHydro Entities" />
  </picture>
</td>
</tr>
<tr>
<td width="50%">
  <strong>Meetings</strong><br>
  <sub>Local meeting recording, Whisper transcription, summaries, and action items.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/meetings-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/meetings-light.webp" />
    <img src="src/renderer/src/assets/guide/meetings-dark.webp" width="100%" alt="EnHydro Meetings" />
  </picture>
</td>
<td width="50%">
  <strong>Unified Search</strong><br>
  <sub>Search across conversations, notes, meetings, clipboard, and captured memory.</sub><br><br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/search-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/search-light.webp" />
    <img src="src/renderer/src/assets/guide/search-dark.webp" width="100%" alt="EnHydro Search" />
  </picture>
</td>
</tr>
</table>

<details>
<summary><strong>More screenshots</strong> — Reflect, Replay, Dictation, Clipboard, Scribe, Notes, Vault, Actions, Notifications &amp; Video</summary>
<br>
<table>
<tr>
<td width="50%">
  <strong>Reflect</strong> — attention balance &amp; Day/Week trends<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/reflect-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/reflect-light.webp" />
    <img src="src/renderer/src/assets/guide/reflect-dark.webp" width="100%" alt="EnHydro Reflect" />
  </picture>
</td>
<td width="50%">
  <strong>Replay</strong> — scrub back through your captured screen history<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/replay-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/replay-light.webp" />
    <img src="src/renderer/src/assets/guide/replay-dark.webp" width="100%" alt="EnHydro Replay" />
  </picture>
</td>
</tr>
<tr>
<td width="50%">
  <strong>Dictation</strong> — on-device speech-to-text pasted anywhere<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/voice-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/voice-light.webp" />
    <img src="src/renderer/src/assets/guide/voice-dark.webp" width="100%" alt="EnHydro Dictation" />
  </picture>
</td>
<td width="50%">
  <strong>Clipboard</strong> — searchable history + quick-paste popup<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/clipboard-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/clipboard-light.webp" />
    <img src="src/renderer/src/assets/guide/clipboard-dark.webp" width="100%" alt="EnHydro Clipboard" />
  </picture>
</td>
</tr>
<tr>
<td width="50%">
  <strong>Scribe</strong> — on-device grammar, clarity, and tone assistant<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/scribe-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/scribe-light.webp" />
    <img src="src/renderer/src/assets/guide/scribe-dark.webp" width="100%" alt="EnHydro Scribe" />
  </picture>
</td>
<td width="50%">
  <strong>Notes</strong> — local markdown notes you own<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/notes-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/notes-light.webp" />
    <img src="src/renderer/src/assets/guide/notes-dark.webp" width="100%" alt="EnHydro Notes" />
  </picture>
</td>
</tr>
<tr>
<td width="50%">
  <strong>Vault</strong> — encrypted local credentials &amp; secrets<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/vault-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/vault-light.webp" />
    <img src="src/renderer/src/assets/guide/vault-dark.webp" width="100%" alt="EnHydro Vault" />
  </picture>
</td>
<td width="50%">
  <strong>Actions</strong> — approval-gated tasks and audit log<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/actions-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/actions-light.webp" />
    <img src="src/renderer/src/assets/guide/actions-dark.webp" width="100%" alt="EnHydro Actions" />
  </picture>
</td>
</tr>
<tr>
<td width="50%">
  <strong>Notifications</strong> — approvals and to-dos waiting on you<br>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/renderer/src/assets/guide/notifications-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="src/renderer/src/assets/guide/notifications-light.webp" />
    <img src="src/renderer/src/assets/guide/notifications-dark.webp" width="100%" alt="EnHydro Notifications" />
  </picture>
</td>
<td width="50%">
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

## Everything Included

Every feature in EnHydro is free, unlocked, and open-source — no accounts, subscriptions, or feature gates:

### Studio &amp; Models
- **Chat &amp; Reasoning** — streaming text and vision chat, toggleable thinking mode, per-chat temperature/context tuning, and multi-GPU / VRAM allocation controls.
- **Image &amp; Video Generation** — local text-to-image and image-to-image via `stable-diffusion.cpp` (CUDA, Vulkan, Metal, CPU) with live previews, cancellation, lightbox, and a local media gallery.
- **Live Artifacts / Canvas** — render generated HTML, React/JSX, SVG, Mermaid diagrams, and Markdown inside a sandboxed local preview with Code/Preview toggle and one-click export.
- **Projects &amp; Local RAG** — organize chats by workspace, attach documents (`txt`, `md`, `PDF`, `DOCX`, images, audio, video), and chat grounded in cited local snippets powered by LanceDB.
- **Connectors (MCP) &amp; Tools** — built-in tools plus any Model Context Protocol servers you add, executed through an in-chat agentic loop.
- **Model Catalog** — curated size-bucketed recommendations, direct Hugging Face GGUF search, and per-modality active model management.

### Memory, Writing &amp; Productivity
- **Day, Reflect &amp; Replay** — optional, visible-indicator local screen capture → OCR → structured workday timeline, attention analytics, and a scrubbable screen replay.
- **Entities &amp; Unified Search** — automatically organized local profiles for people, projects, and organizations, searchable alongside chats, notes, meetings, and clipboard entries.
- **Meetings &amp; Dictation** — local meeting recording and Whisper / Parakeet transcription, plus system-wide push-to-talk or tap-to-toggle dictation pasted directly at your cursor, and Kokoro-82M text-to-speech.
- **Scribe &amp; Notes** — on-device grammar, spelling, clarity, and tone assistance with a personal dictionary, alongside local plain-file Markdown notes.
- **Clipboard &amp; Vault** — searchable on-device clipboard history (text, images, PDFs, files) with a quick-paste popup, plus an encrypted local credential vault.

### Assistant &amp; Control
- **God Mode &amp; Skills** — customizable assistant personalities (`General`, `Work`, `Relationships`, `Wellbeing`, `Money`, `Creativity`) backed by your local memory, plus reusable `/skills` workflows.
- **Actions &amp; Approvals** — every external or automated action goes through an explicit approval queue and audit log before execution.
- **Local Network Sync** — encrypted peer-to-peer pairing across your own devices on the same LAN.

---

## Local OpenAI-Compatible Gateway

EnHydro exposes one local HTTP server at **`http://127.0.0.1:7878`** implementing the OpenAI API — no API key required:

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
    messages=[{"role": "user", "content": "Summarize why local AI matters."}],
)
print(reply.choices[0].message.content)
```

Interactive API documentation and the OpenAPI schema are served locally at `http://127.0.0.1:7878/docs` and `http://127.0.0.1:7878/openapi.json`.

### Headless Gateway Mode

Run only the inference gateway (no desktop UI, no capture) on a workstation or homelab machine:

```bash
OFFGRID_SERVER_ONLY=1 npm run gateway
```

Manage models completely over HTTP:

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

This repository is **self-contained** — the main app (`src/`), full feature suite (`pro/`), UI component library (`packages/ui-library`), and all workspace packages (`packages/*`) are included directly so anyone can clone and build immediately.

### Windows (x64)

**Prerequisites:** Node.js 20+, Python 3.12, Visual Studio 2022 Build Tools (for native addons), and Git.

```powershell
git clone https://github.com/Enhydro/Enhydro.git
cd Enhydro
npm install
./scripts/fetch-win-binaries.ps1   # fetches win64 llama.cpp, whisper.cpp, sd.cpp, ffmpeg into resources/bin
npm run dev                        # run EnHydro locally
npm run build:win                  # package dist\win-unpacked\EnHydro.exe + dist\nsis-web\EnHydro-*-setup.exe
```

### macOS (Apple Silicon)

```bash
git clone https://github.com/Enhydro/Enhydro.git
cd Enhydro
git lfs install && git lfs pull    # pulls bundled macOS native binaries
npm install
npm run dev                        # run EnHydro locally
npm run build:mac                  # package macOS .dmg
```

### Linux (x64, Ubuntu 24.04+)

```bash
git clone https://github.com/Enhydro/Enhydro.git
cd Enhydro
npm install
npm run build:linux                # builds AppImage / .deb (uses Docker for CUDA Whisper/image runtimes)
```

> You can also bootstrap a fresh Ubuntu 24.04 machine with `scripts/Setup-OGAD-Source.sh`. At runtime, the packaged app does not require Docker or a CUDA toolkit — it uses the host NVIDIA driver, with Vulkan and CPU fallbacks.

### Common Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Launch EnHydro in development mode |
| `npm run gateway` | Run the headless OpenAI-compatible gateway on `:7878` |
| `npm run typecheck` | Type-check Node (`main`/`preload`) and Web (`renderer`) TypeScript projects |
| `npm test` | Run unit and integration test suites |
| `npm run build` | Build main, preload, and renderer bundles (`out/`) |
| `npm run build:win` / `build:mac` / `build:linux` | Build native desktop installers |

---

## Repository Layout

| Path | Contents |
| --- | --- |
| `src/main` | Electron main process, local model runners, gateway server, SQLite/LanceDB storage, IPC |
| `src/preload` | Typed contextBridge API exposed to the renderer |
| `src/renderer` | React 19 + Tailwind v4 desktop UI, theme system (light/dark/system), feature guide |
| `src/shared` | Shared types, product identity, ports, and runtime contracts |
| `pro/` | Built-in memory, workspace, CRM, vault, dictation, meetings, scribe, notes, and God Mode modules |
| `packages/ui-library` | `@offgrid/operator-ui` component library and design skins |
| `packages/*` | Vendored workspace packages (`automation`, `clipboard`, `design`, `executorch-speech`, `failures`, `features`, `i18n`, `models`, `notes`, `notes-editor`, `rag`, `speech`, `sync`, `ui`, `use`, `writing`) |

**Tech stack:** Electron 39 · React 19 · TypeScript · Tailwind CSS v4 · `electron-vite` · `better-sqlite3-multiple-ciphers` · `@lancedb/lancedb` · `llama.cpp` · `whisper.cpp` · `stable-diffusion.cpp` · `sherpa-onnx` · `ffmpeg`.

---

## Privacy &amp; Security

- **Local by default:** All model inference, RAG indexing, transcription, and screen/memory processing run on your hardware.
- **Encrypted local storage:** Databases and vault data are stored locally using SQLCipher (`better-sqlite3-multiple-ciphers`) and OS keychain protection.
- **No forced telemetry:** Anonymous usage statistics and crash reports are off unless you explicitly opt in, and never include prompts, replies, file names, paths, or URLs.

---

## License

Licensed under **[AGPL-3.0-only](LICENSE)**.
