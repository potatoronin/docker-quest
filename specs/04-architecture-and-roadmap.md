# 04 — System Architecture & Implementation Roadmap

## 1. Tech Stack (Aligned with `personal-os`)

| Layer | Choice | Rationale |
|---|---|---|
| **Runtime & Backend** | **Node.js 26+ / TypeScript / Express 5** | Matches `bob` (TS + Express) and `habits`/`personal-finance` (Express 5 + Node); clean Docker build |
| **Real-Time Transport** | **WebSockets (`ws`) + SSE** | WebSocket for multiplexed canvas telemetry ticks & interactive log streaming; SSE fallback for simple log tailing |
| **Container Adapter** | **Portainer REST/Docker Proxy + Docker Socket** | Reuses proven `bob` Portainer pattern (`PORTAINER_URL`, `PORTAINER_USER`, `PORTAINER_PASS`) with optional direct socket mode |
| **Database** | **SQLite (`better-sqlite3` or `node:sqlite`) + optional MariaDB (`mysql2`)** | Zero-setup local dev; seamless shared LAN DB option |
| **Frontend Core** | **Modular Vanilla ES Modules + Pluggable 2D Canvas Renderers + SVG/Tailwind HUD** | Zero heavy framework build overhead (consistent with `personal-finance` & `habits`); clean `WorldRenderer` interface supporting live-switchable **Harbor Town** (2.5D vector) and **Retro Game DX** (`384×240` pixel buffer) views |
| **Testing** | **Node built-in test runner (`node --test`) + Playwright (UI interaction smoke)** | Fast backend unit tests + real browser verification of canvas interactions and log drawer |

---

## 2. High-Level Architecture

```text
+-------------------------------------------------------------------+
| Browser Client (public/)                                          |
|  - World Canvas Host + Pluggable Renderers:                        |
|      * HarborRenderer (2.5D cel-shaded cartoon)                     |
|      * RetroPixelRenderer (384x240 16-bit integer-scaled + CRT)     |
|  - Tactical Matrix View (accessible table parity)                 |
|  - Radial Menu, Guarded Lever, Command Palette, Log Theatre       |
|  - Pluggable Audio Synth (Harbor Chimes / 8-Bit Chiptune)         |
+-------------------------+-----------------------+-----------------+
                          | REST (/api/*)         | WS (/ws/stream)
                          v                       v
+-------------------------------------------------------------------+
| Docker Quest Server (Node / TS / Express)                         |
|  - Telemetry Collector (polls containers + stats -> diff engine)  |
|  - Log Stream Manager (demuxes Docker stdout/stderr + burst calc) |
|  - App Probe Service (HTTP/TCP checks + latency)                  |
|  - Gamification Engine (XP, ranks, quests, incidents, streaks)    |
|  - Adapters: PortainerAdapter | DockerSocketAdapter | BobAdapter  |
+-------------------------+-----------------------+-----------------+
                          |                       |
                          v                       v
             [Portainer / Docker Hosts]   [SQLite / MariaDB]
```

---

## 3. API & Streaming Contract

### 3.1 REST Endpoints

| Method & Path | Purpose |
|---|---|
| `GET /api/health` | Service healthcheck (`{ ok: true, uptime, adapter }`) |
| `GET /api/sector` | Snapshot of all environments, containers, dependency edges, latest probes, and saved canvas positions |
| `GET /api/containers/:env/:id` | Full container inspect payload (ports, mounts, masked env vars, labels, health history) |
| `GET /api/containers/:env/:id/logs` | Historical log tail (`tail`, `since`, `level`, `q`) |
| `GET /api/containers/:env/:id/stats` | Single stats snapshot (CPU %, Mem MB/limit, Net Rx/Tx, Block I/O) |
| `POST /api/containers/:env/:id/action` | Lifecycle action (`start`, `stop`, `restart`, `pause`, `unpause`, `remove`) + audit log + XP check |
| `POST /api/probes/run` | Trigger HTTP/TCP probe for one app or entire environment ("Radar Sweep") |
| `PUT /api/layout/position` | Save dragged unit `(x, y)` or reset auto-layout |
| `GET /api/gamification` | Operator profile (including active theme/sky/CRT prefs), XP, level, streak, active quests, recent Captain's Log |
| `PATCH /api/profile/preferences` | Persist live-switched `theme` (`harbor-town` \| `retro-dx`), `sky_mode`, `crt_enabled`, `sound_enabled`, `calm_mode` |
| `POST /api/gamification/quests/:id/claim` | Acknowledge/claim completed quest (if manual) or refresh daily quests |
| `POST /api/logs/bookmark` | Save an annotated log line snippet |

### 3.2 WebSocket Stream (`ws://.../ws/stream`)
- **Client → Server subscriptions:**
  - `{ type: "subscribe:sector", env: "all" }` — receive 1.5s container state/CPU/RAM/burst ticks.
  - `{ type: "subscribe:logs", env, containerId, tail: 200 }` — start streaming live demuxed log frames.
  - `{ type: "unsubscribe:logs", containerId }` — stop log stream when drawer closes.
- **Server → Client events:**
  - `sector:tick` — delta updates for container metrics, state changes, and error burst counters.
  - `log:line` — `{ containerId, ts, stream: "stdout"|"stderr", level, html, raw }`.
  - `incident:spawn` / `incident:resolved` — real-time boss/alert transitions.
  - `xp:awarded` — `{ delta, totalXp, level, reason }` for floating `+25 XP` toast on canvas.

---

## 4. Security & Operational Guardrails

1. **LAN-Safe Secret Masking:** Container environment variables matching sensitive patterns (`PASS`, `SECRET`, `TOKEN`, `KEY`, `JWT`, `AUTH`) are masked (`••••••••`) in API responses by default, with an explicit audited reveal action if needed.
2. **Read-Only Mode Flag (`READ_ONLY=true`):** Allows running Docker Quest purely as a safe visual monitor & log viewer without exposing Start/Stop/Restart/Remove endpoints.
3. **Destructive Action Guard:** Backend rejects `remove` on running containers (`force=false` enforced) and requires `confirmProtected: true` header/body flag for units marked `tier=vault` or `dq.protect=true`.
4. **Bounded Memory & Stream Cleanup:** Log WebSocket streams automatically close on client disconnect, and ring-buffer caches cap log history per container in memory to keep container RAM under `--memory=128m` / `256m`.

---

## 5. Phased Implementation Roadmap

### Milestone 1 — Dual-Theme Interactive Prototype (Mock/Seeded Mode)
- Scaffold `docker-quest` package, TypeScript/Express server, and static frontend.
- Implement shared `WorldState` + pluggable `WorldRenderer` interface with **Theme Switcher (`Harbor Town` ↔ `Retro Game DX`)**, `Day/Sunset/Night` sky cycle, CRT toggle, drag-to-pin, and `Ctrl+K` camera focus.
- Build **Radial Action Wheel**, **Guarded Safety Lever**, and **Matrix Table View** parity using a realistic mock host adapter so visuals & interactions can be iterated rapidly before touching live Docker.

### Milestone 2 — Live Portainer & Docker Adapter
- Implement `PortainerAdapter` (referencing `bob/src/adapters/portainer.ts`) + optional `DockerSocketAdapter` + `READ_ONLY` flag.
- Wire real container listing, inspect panel (with env masking), live CPU/RAM stats, and Start/Stop/Restart/Remove actions.
- Persist dragged unit coordinates in SQLite.

### Milestone 3 — Live Log Theatre & App Radar Probes
- Implement Docker multiplexed stream demuxer + WebSocket live log tailing.
- Build **Log Theatre** drawer (level filters, regex search, error heat-strip minimap, bookmarking, canvas spark feedback on errors).
- Build **App Fleet** bar & **Radar Sweep** HTTP health probing with latency badges.

### Milestone 4 — Gamification Loop & Incident Engine
- Implement XP ledger, operator ranks, unlockable canvas themes, daily quests, and automated Incident Encounters (Crash Loop, Log Flood, Memory Siege, Severed Tether).
- Add **Captain's Log** timeline and procedural **Web Audio** feedback + **Calm Mode** toggle.

### Milestone 5 — Polish, Tests & `personal-os` Deployment
- Add `Dockerfile`, `.dockerignore`, `.env.example`, and GitLab CI pipeline entries in `.gitlab-ci.yml` (`build:docker-quest`, `deploy:docker-quest` on `nuc` with `--net=dev` and appropriate labels).
- End-to-end Playwright interaction tests + backend unit tests (`node --test`).
