# Arknights Chooser

A web application for **Arknights**, designed for browsing operators, managing your personal roster, and assisting with squad and run planning.

## Purpose

The goal of this project is to provide a fast, modern browser-based tool to:

- **Browse operators and manage your roster:** search, filter by class/rarity/pool, and inspect max stats and detailed operator information.
- **Random Squad Builder:** generate randomized 12-operator squads with configurable constraints (class balance, factions, or banner pools).
- **Integrated Strategies (IS#2 – IS#7):** Tactical Squad randomizer and Hope-aware opening recruitment assistant across multiple IS themes (from IS#2 Phantom through IS#7 Bolívar).
- **Customizable appearance:** theme background selector persisted locally in the browser.
- **Extensible architecture:** structured to support upcoming modes (such as *Reclamation Algorithm* and *Stronghold Protocol*, currently marked as *coming soon*).

## Tech Stack

- **Frontend:** React 19, TypeScript, React Router, Tailwind CSS v4, Lucide Icons
- **Build & Dev:** Vite
- **Testing:** Vitest + Testing Library
- **Deployment:** GitHub Actions (GitHub Pages)

## Data & Image Sources

All game data and character portraits are sourced from community-maintained Arknights data and asset repositories:

- **Operator list, stats, banner pools, and Integrated Strategies themes:**
  - Source: [`ArknightsAssets/ArknightsGamedata`](https://github.com/ArknightsAssets/ArknightsGamedata) (`en/gamedata/excel`, including `roguelike_topic_table.json`).
  - `scripts/sync-gamedata.mjs` and `scripts/sync-is-themes.mjs` process those JSON tables into the local files `src/data/operators.json` and `src/data/is-themes.json`.
- **Operator portraits (avatars):**
  - Primary source: [`ArknightsAssets/ArknightsAssets2`](https://github.com/ArknightsAssets/ArknightsAssets2) (`en/assets/dyn/arts/charavatars`).
  - Fallback source: [`Aceship/Arknight-Images`](https://github.com/Aceship/Arknight-Images) (`main/avatars`), plus a local SVG silhouette (`public/assets/fallback/operator-silhouette.svg`) if remote images fail to load.
- **Local assets:** class icons, IS squad emblems, and SVG backgrounds are stored in `public/assets/`.

## Local Development

```bash
npm install
npm run dev      # Start development server
npm test         # Run tests with Vitest
npm run build    # Type-check and build for production
```

## AI Collaboration

This project was developed in collaboration with AI agents, which assisted with architecture design, UI and game-mode implementation, data synchronization scripts, automated testing, and repository maintenance.

---

> Non-profit fan-made project. *Arknights* and all its characters and assets belong to Hypergryph / Yostar.
