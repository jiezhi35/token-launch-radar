// Token Radar's value model (radar-2): the snapshot scores itself.
//
// The board ranks every pre-token protocol the house's watchlist rule keeps:
// the 40 on the watchlist, plus every protocol below the floor that passes the
// same rule (no token on record, not a wrapped, staked or bridged product of a
// token that already trades, not a versioned pool, not an exchange). Above the
// floor the watchlist is the authority: a protocol the house left out stays
// out, because the house saw the parent record the snapshot does not carry.
// Live-token protocols are never ranked; they are set aside with the market's
// own values, so the board never mixes a model's claim with a traded price.
//
// Implied value follows only from the snapshot's own figures, and the
// multiple is calibrated from the same snapshot: the median market-cap-to-TVL
// ratio of the protocols whose tokens already trade, per category, shrunk
// toward the global median where a category has few traded protocols. No
// protocol name is ever special-cased: the same function scores every row.
//
//   ratio(category) = shrink(median(mcap/tvl of traded in category), global)
//   base           = tvl_usd x ratio(category)
//   growth         = clamp(change_7d, -50, 100) per cent
//   growthMult     = 1 + (growth / 100) x 0.5
//   maturity       = 0.7 + min(age_days, 1095) / 1095 x 0.5   (age unknown: 365)
//   implied        = max(1, round(base x growthMult x maturity))
//
// The dashboard recomputes every row with the same arithmetic, so the page
// and board.json visibly agree. Farm plans are derived from the protocol's
// own record (category, chains, TVL, age), never from a hand-written list.
//
// Why the model is built this way.
//
// A launch has no price, so the board prices it the way a buyer would: by
// what the market already pays for locked value in comparable protocols.
// The snapshot itself supplies both sides of that comparison — the traded
// names give the multiples, the pre-token names receive them — so the board
// never leans on an outside price feed or a hand-picked comparable.
//
// A median, not a mean, sets each category's multiple, because one
// spectacular ratio would otherwise drag the whole category with it. The
// same caution caps every single traded ratio before it enters a median:
// a lone 400x name is trimmed to the fence instead of moving the middle.
//
// Thin categories borrow strength from the whole market. Where only one or
// two names trade in a category, the category's own median is blended with
// the market-wide median, five observations' worth, so the result stays
// close to what the wider market pays until the category earns its own
// voice. A category with nothing trading at all simply takes the
// market-wide figure.
//
// The weekly move is real signal but a noisy one, so it counts at half
// strength and is fenced in: a crash beyond fifty percent and a rally
// beyond a hundred are both read as the fence, not as the print. Age works
// the other way — it rewards staying power, a protocol that has run for
// years without launching is more likely to be a launch worth watching —
// but the reward tops out at three years, and a protocol with no listing
// date at all is treated as a year old, the middle of the road, neither a
// newborn nor a veteran.
//
// The value never falls below a dollar, so every ranked row carries a
// positive whole number, and ties break on the slug, so the same snapshot
// bytes always print the same board in the same order.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them. */
export interface ModelConstants {
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  shrink_prior: number;
  ratio_floor: number;
  ratio_cap: number;
  winsor_low: number;
  winsor_high: number;
}

export const MODEL: ModelConstants = {
  growth_weight: 0.5,
  growth_floor: -50,
  growth_cap: 100,
  maturity_floor: 0.7,
  maturity_range: 0.5,
  maturity_days: 1095,
  unknown_age_days: 365,
  shrink_prior: 5,
  ratio_floor: 0.03,
  ratio_cap: 1.5,
  winsor_low: 0.01,
  winsor_high: 5,
};

/** The model's version label: the dashboard names it. */
export const MODEL_VERSION = 'radar-2';

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** One calibrated ratio: a category's median, its sample size, and the shrunk ratio used. */
export interface CategoryRatio {
  category: string;
  n: number;
  median: number | null;
  ratio: number;
}

/** The calibration: the global median and one row per category the board covers. */
export interface Calibration {
  global_median: number;
  categories: CategoryRatio[];
}

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  model: {
    ratio: number;
    ratio_n: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The dashboard's compact view of one row, with farm plans generated in the page. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  ratio: number;
  growth_multiplier: number;
  maturity_multiplier: number;
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** Everything the dashboard needs: the board, the live set, and the model it runs. */
export interface RadarData {
  as_of: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  calibration: Calibration;
  watchlist: string[];
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** The median of a sorted array, or null when it is empty. */
function medianOf(sorted: number[]): number | null {
  if (sorted.length === 0) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
/** Categories the watchlist rule keeps out: wrapped, staked or bridged products of traded tokens. */
const EXCLUDED_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);
/** A name carrying one of these whole words is a wrapped or staked product, not a launch of its own. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;
/** A name beginning with an exchange's name is that exchange's product. */
const EXCHANGE_PREFIX = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol is one the board may rank: pre-token and not a wrapped, staked or bridged product. */
export function isBoardEligible(p: SnapshotProtocol): boolean {
  if (!isPreToken(p)) return false;
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) return false;
  if (VERSIONED.test(p.name)) return false;
  if (WRAPPED_WORD.test(p.name)) return false;
  if (EXCHANGE_PREFIX.test(p.name)) return false;
  return true;
}

/**
 * The calibration, from the snapshot's own traded protocols: the median
 * market-cap-to-TVL ratio overall, and per category, each shrunk toward the
 * global median by a prior of `shrink_prior` observations, then clamped.
 * A category with no traded protocol takes the global median outright.
 * Each traded ratio is winsorized to [`winsor_low`, `winsor_high`] first,
 * so one protocol's extreme ratio cannot set a whole category's median.
 */
export function calibrate(snapshot: Snapshot, model: ModelConstants = MODEL): Calibration {
  // Trim each traded ratio to the fence before it can enter any median.
  const clampRatio = (r: number): number => Math.min(model.winsor_high, Math.max(model.winsor_low, r));
  const traded = snapshot.protocols.filter(
    (p) => !isPreToken(p) && p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0 && p.category !== 'CEX',
  );
  const all = traded.map((p) => clampRatio((p.mcap_usd as number) / p.tvl_usd)).sort((a, b) => a - b);
  // The market-wide median is the fallback every thin category leans on.
  const global = medianOf(all) ?? 0.25;
  const byCategory = new Map<string, number[]>();
  for (const p of traded) {
    const c = p.category ?? 'Other';
    const list = byCategory.get(c) ?? [];
    list.push(clampRatio((p.mcap_usd as number) / p.tvl_usd));
    byCategory.set(c, list);
  }
  const boardCategories = new Set<string>();
  for (const p of snapshot.protocols) {
    if (isBoardEligible(p)) boardCategories.add(p.category ?? 'Other');
  }
  const categories: CategoryRatio[] = [...boardCategories].sort().map((category) => {
    const ratios = (byCategory.get(category) ?? []).sort((a, b) => a - b);
    const med = medianOf(ratios);
    const n = ratios.length;
    // Blend the category's own median with the market-wide one: with few
    // traded names the market's figure does most of the talking.
    const shrunk = med === null ? global : (n * med + model.shrink_prior * global) / (n + model.shrink_prior);
    const ratio = round4(Math.min(model.ratio_cap, Math.max(model.ratio_floor, shrunk)));
    return { category, n, median: med === null ? null : round4(med), ratio };
  });
  return { global_median: round4(global), categories };
}

/** The ratio the model uses for one category, from the calibration. */
export function ratioFor(calibration: Calibration, category: string | null): number {
  const row = calibration.categories.find((c) => c.category === (category ?? 'Other'));
  return row === undefined ? calibration.global_median : row.ratio;
}

/** The three multipliers and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  calibration: Calibration,
  model: ModelConstants = MODEL,
): { implied: number; ratio: number; ratioN: number; growthPct: number; growthMult: number; maturityMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const ratio = ratioFor(calibration, protocol.category);
  const ratioN = calibration.categories.find((c) => c.category === (protocol.category ?? 'Other'))?.n ?? 0;
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  // A hot week lifts the value, a cold week lowers it, but only by half
  // the printed move — the week is signal, not the whole story.
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  // Older is steadier: the multiplier climbs from the floor toward the
  // ceiling as the protocol's age approaches three years, then stops.
  const maturityMult = model.maturity_floor + (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const base = protocol.tvl_usd * ratio;
  // A dollar is the floor: no ranked row ever carries zero or less.
  const implied = Math.max(1, Math.round(base * growthMult * maturityMult));
  return { implied, ratio, ratioN, growthPct, growthMult, maturityMult, age };
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, calibration: Calibration, model: ModelConstants = MODEL): BoardRow[] {
  const index = new Map(snapshot.protocols.map((p) => [p.slug, p]));
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug, even one the snapshot no longer carries.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: eligible pre-token protocols below the watchlist floor, by TVL.
  // Above the floor the watchlist is the authority, so nothing is added there.
  // Below the floor the board finds its own launches; above it, only the house's list counts.
  const early = snapshot.protocols
    .filter((p) => !chosen.has(p.slug) && p.tvl_usd < snapshot.floor_usd && isBoardEligible(p))
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  for (const p of early) chosen.set(p.slug, p);

  const scored = [...chosen.values()].map((p) => {
    const v = impliedValue(p, snapshot.as_of, calibration, model);
    return { p, ...v };
  });
  // Strongest value first; the slug settles ties so the order is fixed.
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token' as const,
    age_days: s.age,
    implied_value_usd: s.implied,
    model: {
      ratio: s.ratio,
      ratio_n: s.ratioN,
      growth_pct: s.growthPct,
      growth_multiplier: round4(s.growthMult),
      maturity_multiplier: round4(s.maturityMult),
      age_days: s.age,
    },
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** What one transaction costs on a chain: the gas the farmer actually pays. */
function gasFor(chain: string): { tx: string; week: string } {
  switch (chain) {
    case 'Ethereum':
      return { tx: 'about $8 of gas', week: 'about $5 of gas a week' };
    case 'Solana':
      return { tx: 'about $0.05 of gas', week: 'about $0.05 of gas a week' };
    case 'Tron':
      return { tx: 'about $2 of gas', week: 'about $1 of gas a week' };
    case 'Binance':
      return { tx: 'about $0.30 of gas', week: 'about $0.20 of gas a week' };
    case 'Bitcoin':
      return { tx: 'about $3 of gas', week: 'about $2 of gas a week' };
    default:
      return { tx: 'about $0.50 of gas', week: 'about $0.30 of gas a week' };
  }
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's main action, in the words a farmer can follow. */
function mainAction(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and keep the position open.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in its app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedge.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one market position on ${name}.`;
  if (c.includes('curator') || c.includes('allocator') || c.includes('risk')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the shares.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield asset on ${chain} and hold it.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy.`;
  if (c.includes('basis')) return `Deposit $${capital} as margin for a basis position on ${name} on ${chain}.`;
  if (c.includes('aggregator')) return `Deposit $${capital} of USDC into ${name}'s highest-yield vault on ${chain}.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** The category's second qualifying action: a different move, so the wallet shows more than one touch. */
function secondAction(p: SnapshotProtocol, second: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Borrow $${second} of the chain's stable asset against the supply, then repay it within the week.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Swap $${second} through ${name} on ${chain} so the wallet shows trading volume as well as liquidity.`;
  if (c.includes('bridge')) return `Bridge a second, smaller amount back the other way to show two-way use.`;
  if (c.includes('staking') || c.includes('restak')) return `Delegate the stake to a second validator, or restake the receipt once.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Close the hedge and open a second small position in the opposite direction.`;
  if (c.includes('prediction')) return `Settle one position and place a second on a different market.`;
  if (c.includes('curator') || c.includes('allocator') || c.includes('risk')) return `Move $${second} into a second ${name} vault on another chain it supports.`;
  if (c.includes('stable')) return `Redeem a small amount of the stable asset and mint again to show both directions.`;
  if (c.includes('rwa')) return `Claim one round of yield and restake it in the same asset.`;
  if (c.includes('insurance')) return `Renew or extend the cover once before it lapses.`;
  if (c.includes('basis')) return `Roll the basis position once when the funding window turns.`;
  if (c.includes('aggregator')) return `Harvest the yield once and redeposit it in the same vault.`;
  return `Make a second deposit of $${second} a week later so the wallet shows repeat activity.`;
}

/**
 * A protocol's farm plan: seven steps, each an action with a cost and a time.
 * The plan is derived from the protocol's own record (category, chains, TVL,
 * age), never from a hand-written list of names.
 */
// The seven steps in order: a clean wallet, the main position, a second
// touch, weekly activity, the hold, the rewards check, and the log.
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const gas = gasFor(chain);
  const capital = capitalFor(p);
  const second = Math.max(25, Math.round(capital / 2 / 5) * 5);
  const hold = holdDaysFor(age);
  return [
    {
      text: `Open a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.`,
      cost: `${gas.tx} for the first transaction on ${chain}`,
      time: '5 minutes',
    },
    {
      text: mainAction(p, capital, chain),
      cost: `$${capital} of capital and ${gas.tx}`,
      time: '15 minutes to set up',
    },
    {
      text: secondAction(p, second, chain),
      cost: `$${second} of capital and ${gas.tx}`,
      time: '20 minutes',
    },
    {
      text: `Do one qualifying action each week — a deposit, a swap, a borrow or a vote — so the wallet stays active.`,
      cost: gas.week,
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Open the protocol's own points or rewards page and confirm the wallet shows activity; claim only from the link it publishes.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Write the wallet, the dates and every transaction hash in a farm log, and plan the unwind before any token launches.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** A board row's compact form for data.js, with the farm plan generated in the page. */
export function radarRow(row: BoardRow): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    ratio: row.model.ratio,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const calibration = calibrate(snapshot, model);
  const board = buildBoard(snapshot, calibration, model);
  const live = liveRows(snapshot);
  const early = board.filter((r) => !snapshot.watchlist.includes(r.slug)).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    calibration,
    watchlist: snapshot.watchlist,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    rows: board.map(radarRow),
    live,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
// The gate's own checklist, run here first: every watchlist slug present,
// ranks 1..n in order, no shared value across the board, steps in range.
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.trim().length < 20 || s.trim().length > 600) return `${r.slug} has a farm step of ${s.trim().length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
