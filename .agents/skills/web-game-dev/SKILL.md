---
name: web-game-dev
description: >-
  Use this skill when building or refactoring core gameplay systems for Open Race
  Pune, including the fixed-timestep game loop, arcade vehicle physics and
  collisions, input handling (keyboard/touch), chase camera, game state machine,
  racing HUD, and Web Audio sound effects.
---

# Web Game Development (Open Race Pune)

Core architecture, gameplay loop, input, audio, and HUD standards for building a smooth 60 FPS 3D browser racing game with Three.js.

> **Companion skills:** Use `threejs-engineering` for Three.js rendering/GPU disposal, `pune-3d-map-builder` for the Katraj–Swargate route and props, `pmpml-bus-vehicles` for the 3 PMPML bus configs, and `multiplayer-race-sync` for room lobbies and state sync.

## 1. Game Loop & Fixed-Timestep Physics

- Decouple **variable-rate rendering** (`requestAnimationFrame`) from **fixed-timestep physics** (`FIXED_DT = 1 / 60`) using an accumulator.
- Clamp frame delta (`Math.min(dt, 0.05)`) so tab-switching or frame hitches never cause vehicles to tunnel through barriers.
- Separate update phases cleanly:
  1. Read input state (keyboard / touch / gamepad)
  2. Step local vehicle physics & collisions (`FIXED_DT`)
  3. Update checkpoint progress & race timer
  4. Interpolate remote multiplayer vehicles
  5. Update chase camera, particles, and Web Audio parameters
  6. Render scene and refresh throttled HUD values

## 2. Arcade Vehicle Physics & Collisions

- Keep bus handling responsive and fun rather than over-simulating rigid-body suspension:
  - Derive forward acceleration, braking, reverse, and speed-sensitive steering from the active bus config (`standard`, `ebus`, `brt`).
  - Apply lateral grip / drift damping so buses feel weighty without spinning uncontrollably.
  - Resolve curb/divider/barrier collisions using lightweight AABB or swept circle-vs-segment checks with wall-sliding response (preserve tangential velocity, damp normal velocity) instead of dead-stopping.
- Support bus-to-bus soft separation impulses in multiplayer/traffic so vehicles don't overlap.

## 3. Input & Mobile Touch Controls

- Support unified input normalization (`throttle`, `brake`, `steer` in `[-1, 1]`, `horn`, `cameraToggle`, `resetToTrack`):
  - **Desktop:** `W/A/S/D` and Arrow keys, `Space` (handbrake/brake), `H` (horn), `C` (camera), `R` (respawn at last checkpoint).
  - **Mobile / Touch:** Responsive on-screen left/right steer buttons (or virtual steer pad) + throttle/brake pedals, revealed automatically on coarse pointers (`pointer: coarse`).
- Prevent default browser scrolling on game keys and touch controls (`touch-action: none`).

## 4. Chase Camera & Speed Feel

- Smoothly damp camera position and look-at target (`1 - Math.exp(-k * dt)`) behind the bus along its heading.
- Add subtle dynamic FOV widening with speed (e.g., `45°` idle → `58°` top speed) and gentle camera shake on curb/barrier impacts.
- Allow toggling camera presets (Chase, Far Chase, Hood/Bumper) if needed.

## 5. HUD & Game State Machine

- Drive UI visibility from an explicit state machine: `menu` → `lobby` → `countdown` → `racing` → `paused` / `finished`.
- Keep the in-race HUD minimal and legible:
  - Speedometer (km/h) & active bus badge
  - Route progress bar / mini-map (Katraj → Swargate)
  - Position / leaderboard (`1st / N`) & lap/race timer
  - Wrong-way indicator & respawn prompt (`R`)
- Update DOM text nodes only when values change (avoid per-frame `innerHTML` churn).

## 6. Web Audio (Engine, Horn & Ambience)

- Lazily initialize `AudioContext` on the first user gesture (button click or key press) to satisfy browser autoplay policies.
- Synthesize or loop engine pitch/gain dynamically from normalized speed/RPM, trigger a classic PMPML bus horn on `H`, and play impact/countdown/finish cues.
- Provide a single mute/volume toggle in the HUD.

## Verification

- Run the game in desktop and mobile-emulated viewports; confirm 60 FPS during driving, no tunneling on tab-switch, working keyboard + touch controls, clean state transitions (`menu` → `racing` → `finished`), and zero console errors.
