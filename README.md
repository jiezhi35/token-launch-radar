# token-launch-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/jiezhi35/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/jiezhi35/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar: it ranks pre-token DeFi protocols by an implied value
and shows how to farm each one, from one frozen snapshot of DefiLlama data.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

## What it does

`main.ts` reads the sealed snapshot (`/input/snapshot.json`), scores every
eligible pre-token protocol, and writes:

- `board.json` — the ranked board: every protocol on the snapshot's
  watchlist, plus every eligible pre-token protocol below the watchlist
  floor, each with its implied value and a seven-step farm plan.
- `data.js` — the same board in compact form for the dashboard.
- `dashboard/` — a static page (sortable, filterable board; a detail view
  per protocol with the model's inputs and the farm plan; a live-token view
  set apart with market caps).
- `screenshots/` — three screenshots of the dashboard.
- `dossier.json` — the judge's dossier, written with the vendored
  `vendor/makefun-board.ts` library.

## The model (radar-2)

Implied value follows only from the snapshot's own figures, and its multiple
is calibrated from the same snapshot: the median market-cap-to-TVL ratio of
the protocols whose tokens already trade, per category, shrunk toward the
global median where a category has few traded protocols, and winsorized to
[0.01, 5] so one extreme ratio cannot set a whole category's multiple.
No protocol name is special-cased.

```
implied = round( tvl_usd x ratio(category)
               x (1 + clamp(change_7d, -50, 100) / 100 x 0.5)
               x (0.7 + min(age_days, 1095) / 1095 x 0.5) )
```

Age is the time since the protocol was first listed — the best record of how
long it has run with no token. A protocol whose token already trades is never
ranked: the board shows it apart, with its market cap, not a model's number.

Farm plans are derived from the protocol's own record (category, chains,
TVL, age): the action, the capital, the hold and every cost and time. The
page recomputes every row with the same arithmetic, so the page and
`board.json` visibly agree.

Node 22 or later, standard library only, no network at runtime. The program
is fully deterministic: the same snapshot bytes always write the same output
bytes.

## Model notes

Read the board top to bottom: the number beside a name is the market's
own yardstick applied to that protocol — what its locked value would be
worth if the market paid it the way it pays similar protocols that
already trade. A high number means a large protocol the market would
price richly; it is not a promise that a token launches, or at what
price. Three things move a row: the category's multiple, the week's
momentum, and how long the protocol has run. The multiple is the
snapshot's own median, the momentum is damped and fenced, and age
rewards staying power up to three years. Every row is recomputed on
the page with the same arithmetic, so what you see is what the file
holds.

## License

MIT — see `LICENSE`.
