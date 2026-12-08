# Token Radar

[![bounty](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/abdurrohman69/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/abdurrohman69/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

A token launch radar: it ranks 198 pre-token protocols by implied value and shows how to
farm each one before its token launches. Built for the [token-radar-01 bounty](https://make.fun/bounty/token-radar-01) on make.fun.

## How it works

`main.ts` (Node 22, stdlib only) reads a sealed protocol snapshot, scores every protocol
with the original **radar-2** value model (see `lib/model.ts`):

- implied value = TVL × 0.30 × growth (7d change, clamped −50…+150%, weight 0.6) × maturity (age-based) × chain breadth (+3% per extra chain) × sector multiple
- a 6-step farm plan with cost + time, generated from each protocol's own category, chains, TVL tier and age

It writes `board.json` + `data.js`, copies the static `dashboard/` and `screenshots/`, and
writes `dossier.json`. The run is deterministic: two runs produce byte-identical output.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
# then open out/dashboard/index.html
```

The dashboard is static (no network, no framework): search / category / chain /
watchlist-only / sort controls, a Top 10 implied-value chart, a sortable board, a
click-a-row detail drawer with the model breakdown and farm plan, and an "Already trading"
table for live-token protocols.

## Results (practice snapshot)

- Board: 198 rows (40 watchlist + 158 further pre-token protocols at any size; wrapped/staked/bridged products of live tokens are never ranked), top pick Steakhouse Financial, $713.1M implied; total implied value $5.16B.
- Dossier: under 750 KB (cap 1.5 MiB).
