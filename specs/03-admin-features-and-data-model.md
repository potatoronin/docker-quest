# 03 — Admin Features & Data Model

## 1. Functional Requirements (Docker Host Admin)

### 1.1 Multi-Host Environment Discovery & Container Listing
- **Sources (Adapter Priority):**
  1. **Portainer API Adapter** (mirrors `bob/src/adapters/portainer.ts`): enumerates all Portainer environments (`GET /api/endpoints`) and proxies Docker Engine requests (`/api/endpoints/:id/docker/...`), resolving `urlHost` per environment and generating Portainer deep links (`port_url`).
  2. **Direct Docker Socket / TCP Adapter** (optional fallback for single-host dev): connects to `/var/run/docker.sock` or `DOCKER_HOST` (`tcp://...`).
  3. **Optional `bob` Infra Sync:** merges Noco/local-apps metadata (`bob` `/api/infra/apps`) so non-Docker or custom-URL apps also appear cleanly if enabled.
- **Container List Capabilities:**
  - Show all containers (`all=true`), grouped or filterable by:
    - **Environment / Sector** (`nuc`, `local`, `docker-pi`, etc.)
    - **State** (`running`, `restarting`, `paused`, `exited`, `dead`)
    - **Labels & Stack** (`tier=app`, `tier=middle`, `cicd=gitlab`, `com.docker.compose.project`)
    - **Search query** (name, image, port, label key/value)
  - Live diffing: detect container creation, removal, state transitions, and restart count increments in real time.

### 1.2 Checking Apps ("App Fleet" & Health Probes)
- **Canonical App URL Resolution:**
  - Lowest published TCP `PublicPort` combined with environment `urlHost` (matching `bob`'s `primaryPublishedTcpPort` logic), overrideable via custom label (`dq.url` / `app.url`) or user bookmark.
  - Display secondary ports in the Inspect panel.
- **Active Health Probing (On-Demand & Scheduled):**
  - Backend HTTP/TCP probe (`GET` or `HEAD` with 3s timeout, configurable probe path e.g. `/`, `/api/status`, `/health`).
  - Records `statusCode`, `latencyMs`, `checkedAt`, and `ok` boolean.
  - Visualized via **Radar Sweep** on the canvas and status pills on App Fleet cards.
- **Dependency Graph (`depends` label):**
  - Parses comma-separated `depends` labels (e.g., `--label depends=mariadb` from `.gitlab-ci.yml`) and Docker Compose `depends_on` / shared network membership (`--net=dev`) to draw live **Supply Tethers** between containers.

### 1.3 Checking & Tailing Logs ("Log Theatre")
- **Historical & Live Streaming Logs:**
  - Fetch last `N` lines (`tail=200` default, configurable up to `5000`) via Docker Engine `GET /containers/{id}/logs?stdout=1&stderr=1&timestamps=1&tail=...`.
  - Stream live output (`follow=1`) over Server-Sent Events (SSE) or WebSocket to the UI.
  - Properly demultiplex Docker's 8-byte multiplexed stream header (`stdout` vs `stderr`) when `Tty=false`.
- **Log Intelligence & UX:**
  - Parse ANSI color codes safely into styled HTML spans.
  - Classify log lines heuristically (`ERROR`, `WARN`, `INFO`, `DEBUG`) using stream type (`stderr`) + common patterns (`error`, `exception`, `fatal`, `panic`, `warn`, `ECONNREFUSED`, HTTP `5xx`).
  - **Error Burst Detector:** Tracks sliding 60-second error count per container to drive canvas spark emitters and incident alerts without requiring the user to keep every log drawer open.
  - **Tools:** Regex/substring filter, auto-scroll pause on scroll-up, jump-to-bottom pill, timestamp toggle, line bookmarking, and `.log` download.

### 1.4 Container Inspection & Lifecycle Controls
- **Read-Only Inspection:**
  - Full `GET /containers/{id}/json` summary: Image & tag, Created/Started timestamps, RestartCount, Healthcheck status & last 5 health log outputs, Env vars (with automatic **secret masking** for keys matching `*PASS*`, `*SECRET*`, `*TOKEN*`, `*KEY*` unless explicitly revealed), Volume/Bind mounts, Port bindings, Network IPs, Resource limits (`Memory`, `NanoCpus`).
- **Live Resource Telemetry:**
  - Stream/poll `GET /containers/{id}/stats?stream=false` (or streaming) to calculate CPU %, Memory MB / Limit MB, Network Rx/Tx rate, and Block I/O rate.
- **Safe Lifecycle Actions:**
  - `Start`, `Restart`, `Pause`, `Unpause`, `Stop`, `Remove` (exited/stopped only).
  - **Safety Guard Rules:** Containers with `tier=vault`, `protect=true`, or database images (`mariadb`, `mysql`, `postgres`, `redis`) require the **Guarded Hold-to-Engage Lever** for `Stop` and cannot be `Remove`d from the quick radial menu.
  - Every lifecycle action writes an audit entry to the **Captain's Log** (`activity_log`).

---

## 2. Persistence Data Model (SQLite Default / MariaDB Optional)

Following `personal-finance` conventions, Docker Quest uses **SQLite** by default (`data/docker-quest.sqlite`) for zero-config startup, with optional **MariaDB** support via `MYSQL_*` env vars.

### Core Tables

```sql
-- Operator profile & progression
CREATE TABLE operator_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  callsign TEXT NOT NULL DEFAULT 'Commander',
  xp INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  streak_days INTEGER NOT NULL DEFAULT 0,
  last_active_date TEXT,
  theme TEXT NOT NULL DEFAULT 'harbor-town', -- 'harbor-town' | 'retro-dx'
  sky_mode TEXT NOT NULL DEFAULT 'day',      -- 'day' | 'sunset' | 'night'
  crt_enabled INTEGER NOT NULL DEFAULT 1,    -- CRT scanlines when theme='retro-dx'
  sound_enabled INTEGER NOT NULL DEFAULT 0,
  calm_mode INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

-- Custom spatial positions on the Dockyard canvas
CREATE TABLE unit_positions (
  env_name TEXT NOT NULL,
  container_name TEXT NOT NULL,
  x REAL NOT NULL,
  y REAL NOT NULL,
  pinned INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (env_name, container_name)
);

-- App health probe configuration & latest result
CREATE TABLE app_probes (
  env_name TEXT NOT NULL,
  container_name TEXT NOT NULL,
  probe_url TEXT,
  probe_path TEXT DEFAULT '/',
  last_status INTEGER,
  last_latency_ms INTEGER,
  last_ok INTEGER,
  last_checked_at TEXT,
  PRIMARY KEY (env_name, container_name)
);

-- Active & completed quests
CREATE TABLE quests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quest_key TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL, -- 'daily' | 'incident' | 'maintenance'
  target_count INTEGER NOT NULL DEFAULT 1,
  progress_count INTEGER NOT NULL DEFAULT 0,
  xp_reward INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- 'active' | 'completed' | 'expired'
  meta_json TEXT,
  created_at TEXT NOT NULL,
  completed_at TEXT
);

-- Incidents & Captain's Log (audit + gamified timeline)
CREATE TABLE activity_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL, -- 'action' | 'incident_open' | 'incident_resolved' | 'quest_done' | 'probe'
  env_name TEXT,
  container_name TEXT,
  summary TEXT NOT NULL,
  xp_delta INTEGER NOT NULL DEFAULT 0,
  details_json TEXT,
  created_at TEXT NOT NULL
);

-- Bookmarked log snippets for incident notes
CREATE TABLE log_bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  env_name TEXT NOT NULL,
  container_name TEXT NOT NULL,
  log_ts TEXT,
  stream TEXT,
  line_text TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL
);
```

---

## 3. Container Label Conventions (Zero-Config + Opt-In)

Docker Quest works out-of-the-box with zero labels, and enhances visuals/safety when `personal-os` labels are present:

| Label | Example | Effect in Docker Quest |
|---|---|---|
| `tier` | `app`, `middle`, `vault`, `worker` | Assigns unit archetype, ring placement, and safety level |
| `depends` | `mariadb` or `mariadb,redis` | Draws animated Supply Tethers to upstream containers |
| `cicd` | `gitlab` | Displays CI/CD origin badge on the unit |
| `dq.probe` | `/api/status` or `none` | Customizes app health probe endpoint (or disables HTTP probe) |
| `dq.protect` | `true` | Forces two-step Guarded Lever for Stop/Remove |
| `dq.icon` | `finance`, `database`, `radar` | Overrides default sprite icon |
