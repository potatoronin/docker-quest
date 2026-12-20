# Docker Quest

**Docker Quest** is a gamified Docker host administration and observability app. It delivers standard Docker host admin workflows—listing containers across environments, checking app health/links, inspecting configs, and tailing logs—through a **high-craft visual and interactive experience** rather than a static CRUD table.

> **Design Thesis:** Infrastructure admin tools don't have to feel like spreadsheets. Every container is a living unit in an interactive Dockyard; CPU/RAM/network traffic drives real-time motion, log errors spark visible alerts, and routine maintenance becomes fast, tactile, and rewarding—without ever slowing down a real debugging workflow.

## Run Locally (Read-Only Iteration 1)

```bash
npm install
npm run build
npm start
```

Open `http://localhost:9012`. With no Portainer credentials or local Docker socket, the app automatically runs in `mock` mode so you can explore both switchable themes (**Harbor Town** and **Retro Game DX**), probes, logs, and secret-masked inspection.

Copy `.env.example` to `.env` to configure:
- `PORT=9012`
- `ADAPTER=auto | portainer | socket | mock`
- `PORTAINER_URL`, `PORTAINER_USER`, `PORTAINER_PASS` for Portainer-backed multi-host discovery
- `DOCKER_HOST=unix:///var/run/docker.sock` (or `tcp://...`) for direct Docker Engine access

## Docker

Build, remove any existing container, and start fresh:

```bash
./deploy.sh
```

Or run manually (override `PORT` / `DATA_DIR` as needed):

```bash
docker build -t docker-quest .
docker rm -f docker-quest || true
docker run -d \
  --restart=always --memory=256m \
  --name docker-quest -p 9012:9012 \
  -v /var/run/docker.sock:/var/run/docker.sock:ro \
  -v "$HOME/docker/docker-quest:/app/data" \
  docker-quest
```

Or pass `PORTAINER_URL`, `PORTAINER_USER`, and `PORTAINER_PASS` instead of mounting the Docker socket.

---

## Specification Index

1. [**01 — Vision & Gamification Mechanics**](specs/01-vision-and-gamification.md)
   - Core metaphor ("Dockyard Command"), progression loop, XP & operator ranks, container health/affinity, daily & incident quests, uptime streaks, and anti-annoyance rules.
2. [**02 — Visual & Interaction Design**](specs/02-visual-and-interaction-design.md)
   - Stylish/cartoonish art-direction concepts (**Powerplant Desk**, **Spaceship Bridge**, **Synth Wall**, and featured **Cozy Cartoon Harbor Town**), spatial canvas animations, radial action wheel, tactile safety switches, command palette, live log theatre, audio/visual juice, and dual-mode (World View + Tactical List) parity.
3. [**03 — Admin Features & Data Model**](specs/03-admin-features-and-data-model.md)
   - Multi-host environments, container inventory & label grouping, app launch & health checks, real-time log streaming/filtering, container inspection & lifecycle controls, and persistent schema (SQLite / MariaDB).
4. [**04 — System Architecture & Implementation Roadmap**](specs/04-architecture-and-roadmap.md)
   - Backend adapters (Docker Engine / Portainer / `bob`), real-time SSE/WebSocket event bus, frontend canvas/UI architecture, security guardrails, and phased milestones (M1–M5).
5. [**Harbor Town Interactive Sketch**](specs/harbor-town-sketch.html)
   - Standalone HTML5 2.5D cel-shaded cartoon canvas mockup for **Theme A: Cozy Cartoon Harbor Town** (draggable landmarks, lighthouse sweep, storm clouds, radial wheel, guarded valve lever, Day/Sunset/Night sky, and Harbor Logbook).
6. [**Retro Game DX Interactive Sketch**](specs/retro-game-sketch.html)
   - Standalone 16-bit SNES pixel-art overworld mockup for **Theme B: Retro Game DX** (`384×240` pixel buffer, custom pixel sprites, CRT scanline toggle, chiptune SFX, Boss Storm battles, RPG character sheet, and Battle Logs).
   - Both themes live in the **same app** as a live-switchable canvas/HUD theme toggle.

---

## Core Design Principles

1. **Admin Utility First, Game Second:** Every gamified visual must encode real telemetry (CPU, memory, restarts, health, error rate) and never hide or delay emergency actions like checking logs or restarting a crashed service.
2. **Tactile & Direct:** Click a container vessel to inspect it, drag-select or chord-key to compare logs, pull a guarded lever to restart a stateful DB, and watch network beams pulse along `depends` links.
3. **Calm at Idle, Electric on Anomaly:** Healthy containers breathe gently; errors, OOM kills, and crash loops emit unmistakable visual/spatial cues so problems pop out in under a second.
4. **LAN-Simple & Self-Contained:** conventions—lightweight Node/TypeScript service, Dockerized, zero heavy external SaaS dependencies.
