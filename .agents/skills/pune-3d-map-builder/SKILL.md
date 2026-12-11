---
name: pune-3d-map-builder
description: >-
  Use this skill when designing, building, or optimizing 3D Pune road maps and
  environments for Open Race Pune, starting with the Katraj to Swargate corridor.
---

# Pune 3D Map Builder

Guidelines and workflow for building 3D Pune road maps that run smoothly in the browser.

## Corridor-First Workflow (Katraj to Swargate)

1. **Define the Route Spline**
   - Model the primary road as a continuous spline or modular road segments with consistent lane widths and banked/flat transitions.
   - Place ordered checkpoints along the route from **Katraj** (start) to **Swargate** (finish) so race progress and wrong-way detection are deterministic.
2. **Place Landmarks & Street Props**
   - Add recognizable Pune corridor elements: PMPML bus stops/shelters, road dividers, traffic signals, street lights, flyover/underpass cues, and low-poly roadside buildings.
   - Use instanced meshes (`InstancedMesh`) for repeating props (trees, light poles, dividers, buildings) to keep draw calls low.
3. **Collision & Boundaries**
   - Keep driving boundaries aligned with road curbs/dividers using lightweight box/segment colliders so buses bounce or scrape cleanly without tunneling.
4. **Performance Budget**
   - Target 60 FPS in desktop and mobile browsers.
   - Dispose unused geometries, materials, and textures when switching zones.
   - Keep triangle counts and texture sizes web-friendly (compressed/atlas textures where possible).

## Verification

- Verify the full Katraj → Swargate route can be driven start-to-finish without collision gaps, missing road tiles, or fallen-through-world bugs.
- Confirm checkpoint progression triggers in order from 0% to 100%.
