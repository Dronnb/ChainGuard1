// Mock investigation data for the ChainGuard prototype. Deterministic so links stay stable.
export type RiskLevel = "Low" | "Medium" | "Elevated" | "High";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const hex = (r: () => number, n: number) =>
  Array.from({ length: n }, () => Math.floor(r() * 16).toString(16)).join("");

export const levelFor = (score: number): RiskLevel =>
  score >= 75 ? "High" : score >= 55 ? "Elevated" : score >= 35 ? "Medium" : "Low";

export const short = (a: string, n = 6) => `${a.slice(0, n)}…${a.slice(-4)}`;

const REASONS = [
  "Rapid fund dispersion to many new wallets",
  "Interaction with mixer-like contract",
  "Anomalous gas price pattern",
  "High ratio of failed transactions",
  "Circular transfers between linked wallets",
  "Sudden volume spike vs. 30-day baseline",
  "Counterparty linked to high-risk cluster",
  "Peel-chain transfer pattern",
];

export type Wallet = {
  address: string;
  score: number;
  level: RiskLevel;
  reasons: string[];
  txCount: number;
  sent: number;
  received: number;
  counterparties: number;
  failed: number;
  contracts: number;
  behavioral: number;
  anomaly: number;
  graph: number;
};

export type Tx = {
  hash: string;
  from: string;
  to: string;
  value: number;
  gas: number;
  gasPrice: number;
  status: "Success" | "Failed" | "Pending";
  risk: number;
  timestamp: string;
  block: number;
  indicators: string[];
};

const r = rng(42);
export const wallets: Wallet[] = Array.from({ length: 24 }, (_, i) => {
  const score = Math.round(i < 8 ? 76 + r() * 22 : i < 13 ? 52 + r() * 22 : 8 + r() * 40);
  const nReasons = score >= 55 ? 3 : 1;
  const reasons = Array.from({ length: nReasons }, () => REASONS[Math.floor(r() * REASONS.length)]!);
  const jitter = () => Math.max(1, Math.min(99, Math.round(score + (r() - 0.5) * 24)));
  return {
    address: "0x" + hex(r, 40),
    score,
    level: levelFor(score),
    reasons: [...new Set(reasons)],
    txCount: Math.round(40 + r() * 900),
    sent: +(r() * 420).toFixed(2),
    received: +(r() * 420).toFixed(2),
    counterparties: Math.round(5 + r() * 180),
    failed: Math.round(r() * (score / 2)),
    contracts: Math.round(r() * 60),
    behavioral: jitter(),
    anomaly: jitter(),
    graph: jitter(),
  };
}).sort((a, b) => b.score - a.score);

export const getWallet = (address: string) =>
  wallets.find((w) => w.address === address) ?? wallets[0]!;

export function makeTx(seed: number, involving?: Wallet): Tx {
  const t = rng(seed * 7919 + 13);
  const pick = () => wallets[Math.floor(t() * wallets.length)]!;
  const a = involving ?? pick();
  let b = pick();
  if (b.address === a.address) b = wallets[(wallets.indexOf(a) + 1) % wallets.length]!;
  const out = t() > 0.5;
  const from = out ? a : b;
  const to = out ? b : a;
  const risk = Math.max(2, Math.min(99, Math.round((from.score + to.score) / 2 + (t() - 0.5) * 20)));
  const status = t() < 0.1 ? "Failed" : "Success";
  const indicators: string[] = [];
  if (risk >= 55) indicators.push("Potentially Suspicious counterparty");
  if (t() > 0.6) indicators.push("Anomalous Activity: value outside baseline");
  if (status === "Failed") indicators.push("Failed execution");
  if (t() > 0.7) indicators.push("Contract interaction");
  return {
    hash: "0x" + hex(t, 64),
    from: from.address,
    to: to.address,
    value: +(t() * 25).toFixed(4),
    gas: Math.round(21000 + t() * 180000),
    gasPrice: +(8 + t() * 60).toFixed(1),
    status,
    risk,
    timestamp: new Date(Date.UTC(2026, 9, 25, 12, 0, 0) - seed * 47000).toISOString(),
    block: 21450000 - seed,
    indicators,
  };
}

const txCache = new Map<string, Tx>();
export function walletTxs(w: Wallet, n = 12): Tx[] {
  const base = parseInt(w.address.slice(2, 8), 16);
  return Array.from({ length: n }, (_, i) => {
    const tx = makeTx(base + i, w);
    txCache.set(tx.hash, tx);
    return tx;
  });
}
export const recentHighRisk: Tx[] = Array.from({ length: 40 }, (_, i) => makeTx(i + 1))
  .filter((t) => t.risk >= 60)
  .slice(0, 8);
recentHighRisk.forEach((t) => txCache.set(t.hash, t));
export const rememberTx = (t: Tx) => txCache.set(t.hash, t);
export const getTx = (hash: string) => txCache.get(hash) ?? recentHighRisk[0]!;

export const riskDistribution = (["Low", "Medium", "Elevated", "High"] as RiskLevel[]).map((lvl, i) => ({
  level: lvl,
  count: [18420, 6230, 2140, 812][i],
  fill: `var(--chart-${i + 1})`,
}));

export const caseIdFor = (address: string) => `CG-2026-${address.slice(2, 6).toUpperCase()}`;
