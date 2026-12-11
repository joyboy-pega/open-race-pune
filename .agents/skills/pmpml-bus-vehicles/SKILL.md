---
name: pmpml-bus-vehicles
description: >-
  Use this skill when creating, styling, or tuning the 3 PMPML bus variants
  (Standard City Bus, Electric AC e-Bus, and BRT/Heavy Bus) in Open Race Pune.
---

# PMPML Bus Vehicles

Specifications and workflow for building the 3 playable PMPML bus types in Three.js / WebGL.

## The 3 PMPML Bus Variants

Define each bus in a shared vehicle config table rather than duplicating physics code:

1. **Standard City Bus (`standard`)**
   - **Visuals:** Classic PMPML city bus silhouette, destination board (`Katraj - Swargate`), front/rear lights, side windows.
   - **Handling:** Balanced top speed, steady acceleration, predictable steering.
2. **Electric / AC e-Bus (`ebus`)**
   - **Visuals:** Modern low-floor e-bus profile, AC roof unit, sleeker windshield and LED route display.
   - **Handling:** Fast off-the-line acceleration, tighter turning radius, slightly lower top speed.
3. **BRT / Heavy Bus (`brt`)**
   - **Visuals:** Longer/heavier BRT-style chassis with distinct livery accents.
   - **Handling:** Slower initial launch, higher mass/momentum, highest top speed on straightaways.

## Implementation Checklist

1. **Shared Vehicle Controller:** Parameterize `maxSpeed`, `acceleration`, `brakeForce`, `turnSpeed`, `driftGrip`, and `mass` from config.
2. **Visual Feedback:** Rotate front wheels with steering angle, spin all wheels by forward speed, illuminate brake lights when braking/reversing, and add subtle chassis pitch/roll on turns.
3. **Camera & HUD:** Attach a smooth-damped chase camera and expose current speed (km/h) and selected bus type to the HUD.

## Verification

- Test all 3 bus variants on the Katraj–Swargate route to confirm each feels distinct, steers cleanly at high speed, and has properly aligned wheels and lights.
