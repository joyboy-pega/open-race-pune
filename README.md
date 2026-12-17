# Open Race Pune

A **3D multiplayer web racing game** set across iconic roads and neighborhoods of **Pune**, built for racing, cruising, and having fun with friends right in the browser.

## End Goal

Build an open-world / multi-zone 3D web game featuring multiple recognizable parts of Pune where players can jump into rooms with friends, pick iconic local rides, and race across the city.

## Milestone 1: Katraj to Swargate (First Playable)

Our first major milestone focuses on delivering a complete, playable multiplayer race along one of Pune's busiest corridors:

- **3D Map — Katraj to Swargate Road:** A 3D playable stretch from Katraj to Swargate featuring recognizable junctions, bus stops, road markings, signage, and Pune street atmosphere.
- **3 Types of PMPML Buses:** Three distinct playable PMPML bus variants with unique visuals and driving feel:
  1. **Standard City Bus** — Balanced speed, classic PMPML livery, reliable cornering.
  2. **Electric / AC e-Bus** — Quick acceleration, smooth handling, modern low-floor profile.
  3. **BRT / Heavy Bus** — High top speed and weight, built for straightaways and chaotic overtakes.
- **Multiplayer Racing:** Real-time online rooms so you and your friends can join a lobby, line up at Katraj, and race to Swargate together.

## Future Vision

- Additional Pune zones & routes (e.g., FC Road, JM Road, Sinhagad Road, Koregaon Park, Hinjewadi).
- More local vehicles and custom liveries.
- Time trials, checkpoints, and friend leaderboards.

## Project Docs & Agent Skills

- [ROADMAP.md](./ROADMAP.md) — Phased plan from Milestone 1 (Katraj–Swargate) to multi-zone Pune.
- `.agents/skills/` — Workspace skills for building Pune 3D maps, PMPML bus variants, and multiplayer race sync.

## Contributing

Contributions, ideas, and feedback are welcome! Feel free to open an issue or submit a pull request.

## Local Preview & Browser Check

Install the project tools, then open the game at `http://127.0.0.1:4173/`:

```sh
npm install
npm start
```

Install Playwright’s Chromium browser once and run the map check with:

```sh
npx playwright install chromium
npm run test:e2e
```

The route includes a solo passenger race. For rooms with friends, run the server on a machine reachable by them and share the game URL with its `?room=ROOMCODE` invite link. Rooms are temporary and support up to eight drivers; the host starts the shared countdown from the game panel.
