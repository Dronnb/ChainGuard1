// Data layer for ChainGuard. All datasets start empty — wire these to your
// database / API when integrating a real backend.
export type RiskLevel = "Low" | "Medium" | "Elevated" | "High";

export const levelFor = (score: number): RiskLevel =>
  score >= 75 ? "High" : score >= 55 ? "Elevated" : score >= 35 ? "Medium" : "Low";

export const short = (a: string, n = 6) => `${a.slice(0, n)}…${a.slice(-4)}`;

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

// No data loaded yet — populate from your database integration.
export const wallets: Wallet[] = [];

export const getWallet = (address: string): Wallet | undefined =>
  wallets.find((w) => w.address === address);

export function walletTxs(_w: Wallet, _n = 12): Tx[] {
  return [];
}

export const recentHighRisk: Tx[] = [];

export const rememberTx = (_t: Tx) => {};
export const getTx = (_hash: string): Tx | undefined => undefined;

export const riskDistribution: { level: RiskLevel; count: number; fill: string }[] = [];

export const caseIdFor = (address: string) => `CG-2026-${address.slice(2, 6).toUpperCase()}`;
