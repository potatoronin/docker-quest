# 02 — Visual & Interaction Design

> **Core Requirement:** Emphasis on the **Visual and Interactions component**. The UI should feel like a responsive, tactile command deck (inspired by *Factorio*, *Mini Motorways*, *Citizen Sleeper*, and *Retro Sci-Fi Telemetry*), running smoothly at 60 FPS in a modern browser.

---

## 1. Dual-View Workspace Architecture

The application centers on a **persistent Spatial Canvas** paired with a **Dockable Tactical HUD**, plus an instant **List/Grid Matrix Toggle** (`Tab`) for dense text comparison.

```text
+-----------------------------------------------------------------------------+
| TOP HUD: [Sector Selector: nuc | pi | all]  [Search/Cmd+K]  [XP/Rank] [Mute]|
+---------------------------------------------------+-------------------------+
|                                                   |                         |
|            INTERACTIVE DOCKYARD CANVAS            |   INSPECTOR / LOGS      |
|            (Pan, Zoom, Drag, Click, Hover)        |   SLIDE-OUT DRAWER      |
|                                                   |                         |
|   [Sector Island: nuc (192.168.50.3)]             |  Unit: finance          |
|                                                   |  State: UP 14d (9ms)    |
|     (Vault: mariadb) <=== tether ===> [App: bob]  |  CPU: 1.4% | RAM: 42%   |
|            ^                             ^        |  [Open App :9001]       |
|            |                             |        |  [Logs] [Env] [Ports]   |
|     [App: finance]                [App: habits]   |  ---------------------  |
|                                                   |  > Live Log Theatre     |
|   [Dry Dock: exited containers]                   |  > Tactile Action Deck  |
|                                                   |                         |
+---------------------------------------------------+-------------------------+
| BOTTOM QUEST & EVENT TICKER: [Quest: 2/3 Apps Probed]  [Stream: ● Live]     |
+-----------------------------------------------------------------------------+
```

---

## 2. Art Direction & Stylish / Cartoonish Concepts

To avoid looking like a sterile network schematic, Docker Quest embraces **bold cel-shaded / vector-cartoon art direction** (thick ink outlines, expressive motion, physical affordances, and playful metaphors). Below are the four explored visual concepts—each keeps the exact same underlying Docker admin power while swapping the world skin & tactile metaphor:

### Option 1 — Atomic Powerplant Desk (*Simpsons Sector 7G × Fallout × Oxygen Not Included*)
- **Visual Style:** Curved retro-industrial operator console looking out a reinforced window at humming reactor towers; thick ink lines, rivets, hazard stripes, bubbling glass coolant tubes, and bouncing analog needles.
- **Container Mapping:** `vault` DBs → Main Coolant Cores with flip-cover hazard switches; `app` services → Turbine Pods with spinning fan blades (CPU) and glowing arcade launch buttons; `middle` relays → Switchboard Transformers with braided cables; `exited` → Unplugged Breaker Cartridges in a dusty tray.
- **Logs & Apps:** Clicking a unit raises a curved green/amber **CRT monitor** on the desk; log errors puff cartoon smoke & lightning bolts out of that tower. Pulling a spring-loaded **Master Knife Switch** tests every app across a flip-flap board.

### Option 2 — Cartoon Spaceship Bridge (*FTL × Among Us × Lovers in a Dangerous Spacetime*)
- **Visual Style:** Vibrant neon-comic cutaway spaceship cruising through stylized stars, manned by tiny expressive robot crewmates.
- **Container Mapping:** `vault` DBs → Warp Core engine room; `middle` relays → Comms & Radar Dish Bay; `app` services → Bridge Stations / Cabins with clickable portholes to launch apps; `worker` → Drone Hangar throwing welding sparks; `exited` → Tethered Escape Pods outside the hull.
- **Logs & Apps:** Errors trigger a flashing red klaxon and cute cartoon fire inside that room while bots panic until you inspect the **Black-Box Comms Tablet** and hit **Extinguish & Reboot**. **Hail Fleet** spins the radar dish and pops speech-bubble latencies (`"200 OK · 11ms"`).

### Option 3 — Retro Gadget & Synth Wall (*Teenage Engineering × Cuphead / Comic Ink*)
- **Visual Style:** A rack of chunky cartoon hardware cartridges & arcade modules with squash-and-stretch click physics, bevelled buttons, and **drooping gravity-physics patch cables** between `depends` units.
- **Container Mapping:** Each container is a distinct gadget featuring an **expressive LED face** (`^_^` healthy, `O_O` high CPU, `x_x` error burst, `-_-` stopped), mechanical toggle switches, and an **Arcade Start** app button.
- **Logs & Apps:** Logs roll out like a glowing thermal **Receipt Tape / Oscilloscope Strip** you can scrub with a tactile DJ fader.

### Option 4 — Cozy Cartoon Harbor Town (*Mini Motorways × Townscaper × Overcooked*) ★ Primary Theme A
- **Visual Style:** A warm, playful **isometric/2.5D cel-shaded cartoon harbor island** surrounded by animated bobbing waves, thick comic outlines, cliff-wall extrusion, sunny terracotta/mint/gold roofs, swaying trees, and cobblestone quays, with **Day / Sunset / Night** lighting.
- **Container Mapping:**
  - **Data Vaults (`mariadb`)** → Chubby **Water/Fuel Tower** on stilts with sloshing cyan tank level (RAM) & red safety valve wheel.
  - **App Vessels (`finance`, `habits`)** → Stylized town buildings—e.g. **Vault Bank** with a spinning gold coin sign (`finance`), **Clocktower Workshop** with ticking hands (`habits`), and clickable glowing shopfront doors to open each app.
  - **Middleware (`bob`)** → **Harbor Lighthouse + Keeper's Cottage** whose rotating light beam sweeps the harbor during **Hail Harbor / Check Apps**.
  - **Workers (`gitlab-runner`)** → **Dockyard Cargo Warehouse & Crane** swinging crates during jobs.
  - **Exited Containers (`backup-sync`)** → **Sleepy Tugboat** moored in the **Wooden Dry Dock Slip** with floating `Zzz` bubbles.
- **Dependencies, Logs & Incidents:** Curved cobblestone roads connect dependent buildings, with tiny **cartoon delivery trucks** driving between them. Healthy chimneys puff soft white smoke; error bursts spawn a **grumpy storm cloud with tiny lightning bolts & raindrops** over the affected roof and open the **Harbor Logbook** drawer.

### Option 5 — 16-Bit Retro Game DX (*SNES / Chrono Trigger / Stardew Valley Pixel Overworld*) ★ Primary Theme B
- **Visual Style:** Authentic **16-bit pixel-art overworld** rendered onto a low-res virtual buffer (`384×240`) and integer-upscaled (`imageSmoothingEnabled = false`) with custom handcrafted multi-tone sprites, dithered ocean waves, L-shaped RPG cobblestone paths, optional **CRT Scanline** overlay, **Day / Dusk / Starry Night** palettes, and **8-bit chiptune SFX**.
- **Container Mapping:**
  - **Data Vaults (`mariadb`)** → **Mana Coolant Reactor** with animated cyan bubbles & `[HOLD] BREAK CORE SEAL`.
  - **App Vessels (`finance`, `habits`)** → **Pixel Vault Bank** (with 4-frame spinning coin) and **Guild Clocktower**; **RPG Character Sheet** shows pixel portrait + `HP / MP(RAM)` bars.
  - **Middleware (`bob`)** → **Brick Lighthouse Beacon** firing pixel radar scan rings (`SCAN APPS`).
  - **Workers (`gitlab-runner`)** → **Automaton Forge & Crane**.
  - **Exited Containers (`backup-sync`)** → **Dry-Dock Skiff** bobbing beside the lantern pier.
- **Dependencies, Logs & Incidents:** Pixel courier trucks traverse L-shaped town roads; errors summon an animated **Pixel Glitch Storm Boss** shaking the sprite until the operator views **Battle Logs** and casts **REVIVE**.

> **Switchable Dual-Theme Architecture:** Both **Harbor Town (`harbor-town`)** and **Retro Game DX (`retro-dx`)** ship as live-switchable themes inside the **same application**. Both themes share identical live Docker/Portainer telemetry, container layout coordinates (`unit_positions`), Radial Action Wheel, Log Theatre, App Probes, and XP/Quest state. Options 1–3 (*Powerplant Desk*, *Spaceship Bridge*, *Synth Wall*) remain documented as future Theme Packs on the same renderer interface.

---

## 3. Spatial Canvas & Visual Encoding

### A. Layout & Auto-Arrangement
- **Sector Islands:** Each Portainer environment / Docker host renders as a distinct chamfered platform/island with subtle grid lines and host IP/status badge.
- **Smart Force/Tier Clustering:** Units arrange cleanly by `tier` label (`vault/db` core → `middle` relay ring → `app` outer ring → `worker` perimeter → `Dry Dock` corner for stopped containers).
- **Manual Pinning:** Users can **drag any container unit** to customize their harbor layout; positions persist per host in the backend database (`unit_positions`). A "Snap / Auto-Layout" button neatly re-organizes the sector with spring physics.

### B. Unit Visual Anatomy (At a Glance)
Every container unit on the canvas displays:
1. **Hull / Chassis:** Distinct geometric SVG/Canvas sprite based on archetype (Armored Hexagon for Data Vault, Sleek Wing/Tower for App Vessel, Relay Diamond for Middleware, Crane Pod for Worker).
2. **Status Aura & Ring:**
   - **Running & Healthy:** Crisp emerald/cyan rim, gentle 3-second breathing pulse.
   - **Running + High Load / Warn:** Amber rim, faster pulse, spinning cooling fan indicator.
   - **Error Burst / Unhealthy:** Crimson strobe ring + rising spark particles.
   - **Paused:** Frosted ice-blue tint, frozen motion.
   - **Exited / Stopped:** Dashed ghost outline, parked in Dry Dock.
3. **Dual Micro-Meters (Arcs around the unit):**
   - Left arc = **CPU %** (smooth spring-interpolated fill).
   - Right arc = **Memory % of Limit** (e.g., `64 MB / 128 MB`, turning orange >75% and red >90%).
4. **Live Activity Particles:**
   - Network traffic or log output rate drives tiny glowing **data motes** traveling along `depends` tethers or orbiting the unit.
5. **Floating Callout Chips (on hover or pinned):**
   - Container name, primary published port (`:9001`), uptime badge, and quick `[Open ↗]` button if it exposes an HTTP app URL.

---

## 4. Signature Interactive Mechanics ("Juice" & Tactile Controls)

### 1. Radial Action Wheel (Right-Click or Long-Press on Any Unit)
Instead of tiny dropdown menus, right-clicking (or holding) a container opens a **radial pie menu** around the cursor with magnetic sector snapping:
- **North:** `Tail Logs` (slides open Log Theatre)
- **East:** `Open App` (launches `http://host:port` in new tab, or Portainer deep link)
- **South:** `Restart` (triggers tactile confirmation or instant pulse)
- **West:** `Inspect` (ports, env vars, mounts, labels)
- **South-West / South-East:** `Pause / Stop` (guarded for critical units)

### 2. Tactile Safety Guard for Critical Containers
For containers tagged `tier=vault`, `protect=true`, or matching database images (`mariadb`, `postgres`, `mysql`, `redis`):
- Destructive actions (**Stop**, **Kill**, **Remove**) render a **Guarded Toggle Switch / Hold-to-Engage Lever** (like a launch panel safety cover: flip cover → hold 1.2s with rising charge bar & sound tick → execute).
- Prevents accidental one-click shutdown of `mariadb` while `bob`, `finance`, and `habits` depend on it!

### 3. Live Log Theatre (Interactive Log Streamer)
Checking logs is a primary admin task—so the log drawer is built as a first-class interactive instrument:
- **Timeline Scrubber / Heat Strip:** A narrow vertical minimap alongside the scrollbar marks **Error (Red)**, **Warn (Amber)**, and **Restart (Cyan)** spikes so you can jump straight to where things broke.
- **Level Chips & Instant Regex Filter:** One-click toggles for `ALL | ERR | WARN | INFO` + live filter box with match highlighting.
- **Log-to-Canvas Feedback:** When the log stream is open and a new `ERROR` line arrives, the unit on the canvas flashes simultaneously and emits an animated spark—connecting the terminal text to the spatial map.
- **Pin & Copy Snippet:** Click any log line to bookmark it to the Incident Note or copy formatted Markdown (`[timestamp] [container] line`).

### 4. Interactive App Portal Cards ("Check Apps")
- Clicking the **App Fleet Bar** (or pressing `A`) fans out **Live App Preview Cards** for every container with a web URL (plus Noco/local apps if integrated via `bob`):
  - Shows live HTTP probe latency (`200 OK · 14ms`), response badge, container CPU/RAM sparkline, and **1-click Launch** or **Inline Quick-Peek**.
  - Running "Probe All Apps" triggers a visual **radar sweep** across the Dockyard canvas—each App Vessel pings back green/amber/red in sequence!

### 5. Command Palette (`Ctrl+K` / `/`)
Fast keyboard-first navigation:
- Type container name, port (`9001`), label (`tier:app`), or action (`logs finance`, `restart bob`, `open habits`, `probe all`).
- Selecting a container smoothly **pans & zooms the camera** onto that unit on the canvas and highlights its dependency tethers.

### 6. Optional Web Audio Synthesizer (Procedural UI Sounds)
Zero external MP3 bloat—subtle, crisp Web Audio API tones (muted by default or single-click toggle):
- Soft mechanical click on unit select
- Gentle sonar ping on radar/health sweep
- Low warning hum on error burst detection
- Satisfying latch sound on guarded lever engage + warp-in chime when a container becomes `healthy`

---

## 5. Visual Style Guide & Theme Tokens

Docker Quest ships with two switchable world renderers (**Harbor Town** and **Retro Game DX**) plus shared semantic HUD tokens (`day` / `dusk` / `night` sky palettes for the canvas, and light/dark adaptive HUD chrome):

| Token | Hex (Default) | Usage |
|---|---|---|
| `--bg-void` | `#0B1018` | Canvas deep background |
| `--bg-sector` | `#121A26` | Sector island surface & HUD panels |
| `--grid-line` | `rgba(94, 162, 255, 0.08)` | Subtle coordinate grid |
| `--accent-cyan` | `#38BDF8` | Primary selection, active conduits, info |
| `--status-healthy` | `#22C55E` | Healthy running aura & 200 OK probes |
| `--status-warn` | `#F59E0B` | High resource load, warnings, slow probes |
| `--status-crit` | `#EF4444` | Crash loop, error sparks, failed probes |
| `--status-idle` | `#64748B` | Exited / dry-docked containers |
| `--font-ui` | `'Inter', system-ui, sans-serif` | Clean HUD typography |
| `--font-mono` | `'JetBrains Mono', monospace` | Logs, ports, container IDs, stats |

---

## 6. Accessibility, Responsiveness & Performance

- **Reduced Motion Mode:** Respects `prefers-reduced-motion` and manual **Calm Mode** toggle—replaces particles/shakes with clean static badges and color transitions.
- **Matrix View Parity:** Every action available on the Canvas (inspect, logs, start/stop/restart, open app, probe) is equally accessible in the **Tactical Table View** (`Tab`) with full keyboard navigation (`↑/↓`, `Enter`, `L`, `R`, `O`).
- **60 FPS Budget:**
  - Canvas renders using HTML5 2D Canvas (or PixiJS/WebGL if needed, though crisp 2D Canvas + DOM/SVG HUD easily handles 50–150 containers at 60 FPS with zero bundle bloat).
  - Animation loop pauses/throttles when tab is hidden (`document.visibilityState === 'hidden'`).
  - Telemetry updates arrive throttled (1–2s ticks) and animate smoothly via client-side lerp/spring interpolation.
