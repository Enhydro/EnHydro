<p align="center">
  <img src="resources/logo.png" width="112" alt="EnHydro" />
</p>

<h1 align="center">EnHydro</h1>

<p align="center">
  <strong>Private, on-device AI. Your models, your data — no cloud, no accounts, no API keys.</strong>
</p>

<p align="center">
  A local-first AI runtime, desktop studio, and personal memory platform — run open models (<em>text, vision, image, voice, speech</em>)
  entirely on your machine behind one OpenAI-compatible gateway, alongside an always-on layer that
  <em>sees, remembers, reflects, and acts</em> — all on-device and unlocked for everyone under AGPL-3.0.
</p>

<p align="center">
  <a href="https://github.com/Enhydro/Enhydro/releases/latest">Download</a> ·
  <a href="docs/FEATURES.md">Features</a> ·
  <a href="#the-gateway">Local Gateway</a> ·
  <a href="#build-from-source">Build from Source</a>
</p>

<p align="center">
  <img alt="platform" src="https://img.shields.io/badge/Windows-x64-black" />
  <img alt="platform" src="https://img.shields.io/badge/macOS-Apple%20Silicon-black" />
  <img alt="platform" src="https://img.shields.io/badge/Linux-x64-black" />
  <img alt="license" src="https://img.shields.io/badge/license-AGPL--3.0-blue" />
  <img alt="local" src="https://img.shields.io/badge/100%25-on--device-0891b2" />
</p>

---

## What it is

**EnHydro** is a **local-first AI platform** for your desktop. Download open models from the
built-in catalog (or any GGUF from Hugging Face) and use them across every modality — all
inference runs on your hardware via bundled `llama.cpp`, `stable-diffusion.cpp`,
`whisper.cpp`, [`sherpa-onnx`](https://github.com/k2-fsa/sherpa-onnx), and Kokoro. Nothing routes through external servers; your conversations,
files, memory, and models never leave your device.

Everything is included out of the box under **AGPL-3.0**:

1. **A studio** — chat (text + vision + reasoning), on-device image and video generation, voice
   in/out, live sandboxed artifacts/canvas, projects with local RAG, and in-chat tools.
2. **A gateway** — one local OpenAI-compatible API (`http://127.0.0.1:7878/v1`, no key required)
   for chat, vision, image, audio, and embeddings. Run it headless as just the gateway.
3. **Personal memory, intelligence & automation** — local screen/context capture, Day timeline,
   Entities CRM, Replay, Reflect, Meetings transcription, Dictation, Clipboard history, Scribe,
   Notes, Vault, God Mode, and approval-gated Actions — all on-device, with no paywall or license key.

## A look inside

### Studio, Models & Connectivity

<table>
<tr>
<td width="50%"><strong>Chat</strong> — text, vision, reasoning, tools, and artifacts on-device<br><img src="src/renderer/src/assets/guide/chat-dark.webp" width="100%" alt="EnHydro Chat" /></td>
<td width="50%"><strong>Models</strong> — curated catalog + Hugging Face search<br><img src="src/renderer/src/assets/guide/models-dark.webp" width="100%" alt="EnHydro Models" /></td>
</tr>
<tr>
<td width="50%"><strong>Projects</strong> — group chats and local RAG over your documents<br><img src="src/renderer/src/assets/guide/projects-dark.webp" width="100%" alt="EnHydro Projects" /></td>
<td width="50%"><strong>Connectors (MCP)</strong> — add local/remote MCP servers and use them in chat<br><img src="src/renderer/src/assets/guide/connectors-dark.webp" width="100%" alt="EnHydro Connectors" /></td>
</tr>
<tr>
<td width="50%"><strong>Image Generation</strong> — local diffusion with live previews<br><img src="src/renderer/src/assets/guide/images-dark.webp" width="100%" alt="EnHydro Images" /></td>
<td width="50%"><strong>Devices</strong> — encrypted peer-to-peer pairing on your local network<br><img src="src/renderer/src/assets/guide/devices-dark.webp" width="100%" alt="EnHydro Devices" /></td>
</tr>
</table>

### Memory, Intelligence & Automation (Included)

<table>
<tr>
<td width="50%"><strong>Day</strong> — timeline and to-dos built from local activity<br><img src="src/renderer/src/assets/guide/day-dark.webp" width="100%" alt="EnHydro Day" /></td>
<td width="50%"><strong>Entities</strong> — private local CRM of people, projects, and companies<br><img src="src/renderer/src/assets/guide/entities-dark.webp" width="100%" alt="EnHydro Entities" /></td>
</tr>
<tr>
<td width="50%"><strong>Reflect</strong> — attention, balance, and Day/Week trends<br><img src="src/renderer/src/assets/guide/reflect-dark.webp" width="100%" alt="EnHydro Reflect" /></td>
<td width="50%"><strong>Unified Search</strong> — search across chats, notes, meetings, and memory<br><img src="src/renderer/src/assets/guide/search-dark.webp" width="100%" alt="EnHydro Search" /></td>
</tr>
<tr>
<td width="50%"><strong>Meetings</strong> — local recording and Whisper transcription<br><img src="src/renderer/src/assets/guide/meetings-dark.webp" width="100%" alt="EnHydro Meetings" /></td>
<td width="50%"><strong>Replay</strong> — scrub back through your captured workday<br><img src="src/renderer/src/assets/guide/replay-dark.webp" width="100%" alt="EnHydro Replay" /></td>
</tr>
<tr>
<td width="50%"><strong>Dictation</strong> — on-device speech-to-text pasted anywhere<br><img src="src/renderer/src/assets/guide/voice-dark.webp" width="100%" alt="EnHydro Dictation" /></td>
<td width="50%"><strong>Clipboard</strong> — searchable local clipboard history + quick-paste<br><img src="src/renderer/src/assets/guide/clipboard-dark.webp" width="100%" alt="EnHydro Clipboard" /></td>
</tr>
<tr>
<td width="50%"><strong>God Mode</strong> — personality-driven assistant backed by your memory<br><img src="src/renderer/src/assets/guide/explore-dark.webp" width="100%" alt="EnHydro God Mode" /></td>
<td width="50%"><strong>Actions &amp; Notifications</strong> — approval-gated tasks and audit log<br><img src="src/renderer/src/assets/guide/actions-dark.webp" width="100%" alt="EnHydro Actions" /></td>
</tr>
<tr>
<td width="50%"><strong>Scribe</strong> — on-device grammar, clarity, and tone assistant<br><img src="src/renderer/src/assets/guide/scribe-dark.webp" width="100%" alt="EnHydro Scribe" /></td>
<td width="50%"><strong>Notes</strong> — local markdown notes you own<br><img src="src/renderer/src/assets/guide/notes-dark.webp" width="100%" alt="EnHydro Notes" /></td>
</tr>
<tr>
<td width="50%"><strong>Vault</strong> — encrypted local credentials and secrets<br><img src="src/renderer/src/assets/guide/vault-dark.webp" width="100%" alt="EnHydro Vault" /></td>
<td width="50%"><strong>Notifications</strong> — approvals and action items waiting on you<br><img src="src/renderer/src/assets/guide/notifications-dark.webp" width="100%" alt="EnHydro Notifications" /></td>
</tr>
</table>

<sub>Light mode is supported across every screen (`Theme: System / Light / Dark`).</sub>

## Core Capabilities

- **Chat** — text + vision, streaming, reasoning ("thinking") mode, and per-chat model settings (temperature, context window, multi-GPU/VRAM controls).
- **Image & Video generation** — text→image and image→image via `stable-diffusion.cpp` (CUDA, Vulkan, Metal, CPU) with live per-step preview, progress + ETA, lightbox, and gallery.
- **Voice & Dictation** — speech-to-text (`whisper.cpp` / `sherpa-onnx` Parakeet) and text-to-speech (**Kokoro-82M**), plus hands-free voice mode and system-wide push-to-talk dictation.
- **Artifacts / canvas** — HTML, React/JSX, SVG, Mermaid, and Markdown render live in a sandboxed iframe with Code/Preview toggle and download.
- **Projects & Local RAG** — group chats, ingest documents (txt/md/PDF/DOCX, image, audio, video), and chat grounded in local cited sources.
- **Connectors (MCP) & Tools** — agentic tool loop calling built-in tools and any Model Context Protocol servers you configure.
- **Always-on Memory & Workspace** — optional on-device screen capture → OCR → timeline, Entities CRM, Replay, Reflect, Meetings, Clipboard, Scribe, Notes, Vault, God Mode, and approval-gated Actions.

A full feature breakdown is in [docs/FEATURES.md](docs/FEATURES.md).

## The Gateway

One local server (`http://127.0.0.1:7878`) speaks the OpenAI API:

| Capability           | Endpoint                                     |
| -------------------- | -------------------------------------------- |
| Chat (text + vision) | `POST /v1/chat/completions`                  |
| Text → Image         | `POST /v1/images` (`/generations`, `/edits`) |
| Speech → Text        | `POST /v1/audio/transcriptions`              |
| Text → Speech        | `POST /v1/audio/speech`                      |
| Embeddings           | `POST /v1/embeddings`                        |
| Models               | `GET /v1/models`                             |

```bash
curl http://127.0.0.1:7878/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model":"local","messages":[{"role":"user","content":"Hello!"}]}'
```

```python
from openai import OpenAI
client = OpenAI(base_url="http://127.0.0.1:7878/v1", api_key="not-needed")
print(client.chat.completions.create(model="local",
      messages=[{"role":"user","content":"Hello!"}]).choices[0].message.content)
```

Interactive API reference and OpenAPI spec are served at `/docs` and `/openapi.json`.

### Run just the gateway (headless)

You can run **only** the gateway (no UI, no capture) and point any OpenAI client at it:

```bash
# from source
OFFGRID_SERVER_ONLY=1 npm run gateway
```

Manage models over HTTP with no UI required:

| Action                    | Endpoint                                                                            |
| ------------------------- | ----------------------------------------------------------------------------------- |
| List the catalog          | `GET /v1/models/catalog`                                                            |
| List installed            | `GET /v1/models/installed`                                                          |
| Active model per modality | `GET /v1/models/active`                                                             |
| **Pull** a model          | `POST /v1/models/pull` `{ "id": "…" }` → poll `GET /v1/models/pull/status?id=…`     |
| **Activate** a model      | `POST /v1/models/activate` `{ "id": "…", "kind"?: "image\|speech\|transcription" }` |
| **Delete** a model        | `POST /v1/models/delete` `{ "id": "…" }`                                            |

## Build from source

Everything — including `pro/`, `packages/ui-library`, and all vendored `packages/*` workspace dependencies — is included in this repository so you can clone and build directly.

### Windows

Prereqs: Node 20+, Python 3.12, VS 2022 Build Tools (for native addons), and Git.

```powershell
git clone https://github.com/Enhydro/Enhydro.git
cd Enhydro
npm install
./scripts/fetch-win-binaries.ps1   # pull win64 llama/whisper/sd/ffmpeg into resources/bin
npm run dev                        # run locally, or:
npm run build:win                  # package EnHydro.exe + installer → dist\nsis-web\EnHydro-*-setup.exe
```

### macOS

```bash
git clone https://github.com/Enhydro/Enhydro.git
cd Enhydro
git lfs install && git lfs pull   # pull bundled macOS native binaries
npm install
npm run dev                       # full app
npm run gateway                   # headless gateway only (:7878)
npm run build:mac                 # package a macOS app
```

### Linux

Run `scripts/Setup-OGAD-Source.sh` on Ubuntu 24.04 x64 to install build tools and build the app, or:

```bash
git clone https://github.com/Enhydro/Enhydro.git
cd Enhydro
npm install
npm run build:linux
```

`npm run build:linux` uses Docker to compile the CUDA Whisper and image binaries with the pinned NVIDIA toolkit; Vulkan and CPU remain available when CUDA cannot run.

### Stack

- **Desktop & UI:** Electron 39 + React 19 + Tailwind v4 (`electron-vite`) + vendored `packages/ui-library`
- **Storage & Vectors:** `better-sqlite3-multiple-ciphers` (encrypted local SQLite) + `@lancedb/lancedb`
- **Local Runtimes:** `llama.cpp`, `whisper.cpp`, `stable-diffusion.cpp`, `sherpa-onnx`, `ffmpeg`
- **Verify changes:** `npm run typecheck`

## Privacy

All model inference and personal memory processing run locally on your device. There are no required accounts, no cloud inference, and no API keys. You can run EnHydro completely offline.

## License

[AGPL-3.0-only](LICENSE).
