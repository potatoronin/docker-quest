# 01 — Vision & Gamification Mechanics

## 1. Concept: "Dockyard Command"

Docker Quest turns host administration into **Dockyard Command**, a living sci-fi / retro-industrial port simulation where:
- Each **Docker Host / Portainer Environment** (e.g. `local`, `nuc`, `docker-pi`) is a **Sector Island / Harbor**.
- Each **Container** is an autonomous **Dockyard Unit (Rig / Vessel / Core)** moored in its sector, sized and styled by its role (`tier` label, image family, resource footprint).
- **Docker Networks** (`dev`, `bridge`, etc.) are glowing **Conduit Lanes** connecting units.
- **Dependencies** (`depends=mariadb`, etc.) are **Supply Tethers** showing animated energy/data pulses when healthy, or severed red arcs when an upstream unit is down.
- **Logs** are **Telemetry Streams / Sparks** emitted by each unit—clean blue/emerald pulses during normal traffic, amber flares on warnings, and crimson shockwaves on exceptions or exit-code crashes.

The operator is the **Harbor Master / Fleet Commander**, keeping all services healthy, diagnosing anomalies, and maintaining clean uptime without getting bogged down in boring dashboards.

---

## 2. Core Gameplay Loop

```text
Observe Sector (Ambient Telemetry)
   │
   ├──► Spot Anomaly (Smoke, Red Pulse, Error Spark, Downed App Probe)
   │       │
   │       ▼
   │    Investigate (Click Unit → Live Log Theatre + App Health + Inspect)
   │       │
   │       ▼
   │    Resolve (Restart / Config Check / Acknowledge / Fix Upstream)
   │       │
   │       ▼
   │    Reward (XP + Incident Cleared + Streak Preserved + Unit Shield Restored)
   │
   └──► Routine Ops (Check Apps, Prune Stale Exited Containers, Inspect Updates)
           │
           ▼
        Daily Quests & Mastery Badges
```

### Why Gamify Ops (Without Making It Cringey)?
- **Instant situational awareness:** Human vision detects motion, color contrast, and spatial grouping faster than scanning 30 rows of `Up 14 days (healthy)`.
- **Micro-motivation for maintenance:** Stale exited containers, silent error bursts in logs, and unverified app endpoints often go ignored. Turning cleanup and log checks into lightweight quests encourages tidy hosts.
- **Zero Friction Guarantee:** Gamification rewards real actions; it **never** locks admin features behind XP levels or forces mini-games before you can restart a broken container.

---

## 3. Unit Archetypes & Visual Classes

Containers automatically receive a visual archetype derived from Docker labels (`tier`, `com.docker.compose.service`), image name, and exposed ports:

| Archetype | Detection Heuristic | Visual Silhouette | Behavior Metaphor |
|---|---|---|---|
| **App Vessel** | `tier=app` or has HTTP/web `PublicPort` | Sleek cruiser / bridge tower with beacon antenna | Beacon pulses when HTTP probe returns 2xx/3xx; clickable "Launch App" portal |
| **Middle / Gateway Relay** | `tier=middle`, nginx/traefik/caddy/bob | Satellite relay / routing pylon | Emits visible packet arcs toward downstream apps |
| **Data Vault** | `mariadb`, `mysql`, `postgres`, `redis`, `mongo` | Heavy armored reactor / vault dome | Protected by **Safety Guard** (two-step lever to stop/restart); glows steady amber/cyan |
| **Worker / Daemon** | No public port, `cicd`, `cron`, `runner`, `agent` | Automated crane / drone bay | Periodic activity bursts; spark trails during builds/jobs |
| **Stopped / Ghost Hulk** | `state=exited` / `created` / `dead` | Dimmed wireframe / dry-docked hull | Drifts slightly or sits in Dry Dock bay; eligible for cleanup quests |

---

## 4. Progression, XP & Operator Ranks

Actions performed inside Docker Quest earn **Ops XP** (persisted locally in SQLite/MariaDB):

| Action | XP | Cooldown / Anti-Spam Rule |
|---|---|---|
| Open & inspect container telemetry / logs | +5 XP | Once per container per 15 min |
| Run App Health Check (verified HTTP 2xx/3xx) | +10 XP | Once per app per hour |
| Acknowledge & inspect an active Error Burst in logs | +25 XP | Per distinct incident ID |
| Recover an unhealthy/exited container back to `running` | +40 XP | Per incident recovery |
| Clean up / remove a stale `exited` container (`>7d`) | +30 XP | Per container removed |
| Zero-incident host streak (daily check-in / all running) | +50 XP | Once per 24h |

### Operator Ranks
1. **Lv 1–2:** *Deckhand*
2. **Lv 3–5:** *Dock Technician*
3. **Lv 6–9:** *Harbor Engineer*
4. **Lv 10–14:** *Fleet Commander*
5. **Lv 15+:** *Kernel Admiral*

Ranks unlock **cosmetic UI variants, extra sky/palette packs, and ambient sound packs**—**never** core admin functionality. The two flagship world themes (**Cozy Cartoon Harbor Town** and **16-Bit Retro Game DX**) are both available from Level 1 via a live **Theme Switcher** in the top HUD, letting the operator swap seamlessly between 2.5D cartoon harbor and 16-bit SNES pixel overworld without losing state, logs, or dragged unit positions.

---

## 5. Quests, Bounties & Incident Bosses

### A. Daily / Weekly Maintenance Quests (Max 3 Active)
Generated dynamically from real host state (never fake busywork):
- **Morning Roll Call:** Verify 3 App Vessels respond cleanly to health probes.
- **Ghost Buster:** Inspect or remove an `exited` container sitting idle for >7 days.
- **Log Diver:** Tail logs for a container with >10 warning/error lines in the last hour.
- **Vault Check:** Check memory headroom on Data Vault containers (`mariadb`, etc.).

### B. Incident Encounters ("Bosses" / Alerts)
When real telemetry crosses a threshold, an **Incident Encounter** spawns on the affected container:
- **Crash Loop Hydra:** Container restarted `>= 3` times in 10 minutes → unit shakes with red shockwave rings.
- **Log Flood:** Error log rate spikes (`>= 20` error lines/min) → unit spews red/orange sparks onto the canvas.
- **Memory Siege:** Container memory > `85%` of its `--memory` limit (e.g., `128m` / `256m` limits from `.gitlab-ci.yml`) → unit shield bar turns critical magenta and pulses.
- **Severed Tether:** Upstream `depends` container (e.g., `mariadb`) is down while downstream (`bob`, `finance`, `habits`) is running → broken flashing arc between them.

Resolving the underlying issue clears the encounter with a crisp "INCIDENT RESOLVED" banner, XP burst, and timeline entry in the **Captain's Log**.

---

## 6. Anti-Fatigue & Respectful Gamification Rules

1. **Silent Mode / Focus Toggle:** One click (`M` or HUD toggle) mutes all audio and reduces particle animations to subtle status indicators during high-stress debugging.
2. **No Nagging or Punishment:** Missing days never deletes XP or breaks anything permanently; uptime streaks simply reset cleanly.
3. **Truthful Telemetry:** Visual health bars and animations must always map 1:1 to real metrics—never fake "happy" animations if logs are throwing errors.
4. **Keyboard Speed:** Power users can jump to any container (`Cmd/Ctrl + K`), tail logs (`L`), open its web UI (`O`), or restart (`R`) in under 2 seconds.
