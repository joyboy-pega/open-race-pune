---
name: multiplayer-race-sync
description: >-
  Use this skill when implementing or debugging real-time multiplayer lobbies,
  vehicle state synchronization, and race start/finish logic in Open Race Pune.
---

# Multiplayer Race Sync

Workflow and architecture rules for real-time multiplayer bus racing in the browser.

## Core Flow

1. **Lobby & Room Management**
   - Players can host a room (generates a short room code) or join an existing room with a code.
   - Players pick one of the 3 PMPML bus types (`standard`, `ebus`, `brt`) before readying up.
2. **Race Lifecycle**
   - States: `lobby` → `countdown` (3-2-1-GO) → `racing` → `finished`.
   - Assign distinct starting grid slots at Katraj so buses do not spawn overlapping.
3. **State Sync & Interpolation**
   - Send local player transform/velocity at a fixed tick rate (e.g., 15–20 Hz) rather than every render frame.
   - Interpolate remote buses smoothly on the client (`lerp` position, `slerp` quaternion) to avoid jitter.
   - Include checkpoint index / route progress in state updates for live race standings.
4. **Finish & Results**
   - Record finish timestamps when players cross the Swargate finish gate and display final rankings.
   - Handle player disconnects gracefully without crashing active racers.

## Verification

- Open two browser tabs/windows in the same room, select different PMPML bus types, complete the countdown, and verify smooth movement sync and accurate finish order.
