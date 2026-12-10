# Sunvale Millstead

![make.fun](https://make.fun/badge/best-farming-game-20261210-0800.svg)
![rank](https://make.fun/badge/best-farming-game-20261210-0800/wwwaang3/makefun-farming-sunvale-millstead/rank.svg)
![reward](https://make.fun/badge/best-farming-game-20261210-0800/wwwaang3/makefun-farming-sunvale-millstead/reward.svg)

Built for the make.fun competition: [best-farming-game-20261210-0800](https://make.fun/c/best-farming-game-20261210-0800).

**Sunvale Millstead** is an original Three.js 3D golden-hour pastoral farming game that runs offline from static files with zero external network requests.

## Gameplay

- **Till, Sow, Water & Harvest**: Work 24 Valley Meadow plots (plus 12 unlockable East Terrace orchard plots) across a 3-season, 21-day farming calendar (**Spring**, **Summer**, **Autumn**, 7 days each).
- **6 Original Crops with Distinct 3D Stages**:
  - `Sun-Turnip` (Spring/Autumn, 1-day fast turnaround)
  - `Golden Wheat` (Spring/Summer/Autumn, tall amber sheaves)
  - `Ember Tomato` (Spring/Summer, trellised red tomatoes that regrow every 2 days)
  - `Honey Pumpkin` (Summer/Autumn, large ribbed gourds)
  - `Star-Melon` (Summer, jade-and-gold striped melons)
  - `Frost-Berry` (Autumn, indigo-and-gold berry bushes that regrow every 2 days)
- **Animals & Farmstead Life**: Feed and care for **Golden Hens** (fresh eggs) and **Ivory Sheep** (fleece wool) in the fenced barn pasture, watch the **Watermill Wheel** turn beside the arched wooden footbridge, and rest at the **Farmhouse Cottage** (`[End Day]`) to advance time.
- **Economy, Weather & Upgrades**: Plan around `Sunny` vs `Rainy` days (rain auto-waters soil), **Harvest Fair** surge multipliers, tool upgrades (`Copper Hoe`, `Brass Can`, `Silver Scythe`) that expand tile reach and cut stamina cost, and the **East Terrace Deed**.

## Controls

- `W A S D` or `Arrow Keys`: Move the farmer around Sunvale Millstead
- `Left Click` on tile / `Space`: Use equipped tool, plant seed, feed animal, ship goods, or rest at cottage
- `Right Click` or `Click Ground`: Move toward destination
- `1` - `9`: Select tools, seed pouches, or produce in the hotbar
- `M`: Toggle Market, Upgrades & Calendar drawer
- `E`: End Day (Sleep at cottage)
- `Q` / `R`: Rotate camera angle slightly or reset view

## Local Run & Export

```bash
node serve.ts
# Open http://localhost:8080

mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT (`SPDX-License-Identifier: MIT`).
