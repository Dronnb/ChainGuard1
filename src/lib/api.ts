import type { RiskLevel, Tx, Wallet } from "./chain-data";

export const API_BASE =
  (import.meta.env?.["VITE_API_URL"] as string | undefined) || "http://127.0.0.1:8000";

export type OverviewResponse = {
  transactions: number;
  wallets: number;
  highRiskAddresses: number;
  riskDistribution: { level: RiskLevel; count: number; fill: string }[];
  recentHighRisk: Tx[];
};

export type LiveStatusResponse = {
  state: "idle" | "running" | "paused" | "stopped";
  count: number;
  target: number;
  error: string | null;
  transactions: Tx[];
};

export type ResultsResponse = {
  wallets: Wallet[];
  total?: number;
};

export type TxDetailResponse = {
  transaction: Tx;
};

export type WalletDetailResponse = {
  wallet: Wallet;
  transactions: Tx[];
};

export type GraphNodeItem = {
  wallet: Wallet;
  frequency: number;
  ethValue: number;
};

export type GraphResponse = {
  center: Wallet;
  nodes: GraphNodeItem[];
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { detail?: string };
      if (data?.detail) message = data.detail;
    } catch {
      const text = await res.text().catch(() => "");
      if (text) message = text;
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const fetchOverview = () => request<OverviewResponse>("/api/overview");
export const fetchLiveStatus = () => request<LiveStatusResponse>("/api/live/status");
export const startLiveMonitoring = () => request<{ state: string }>("/api/live/start", { method: "POST" });
export const stopLiveMonitoring = () => request<{ state: string }>("/api/live/stop", { method: "POST" });
export const fetchResults = (q?: string) =>
  request<ResultsResponse>(q ? `/api/results?q=${encodeURIComponent(q)}` : "/api/results");
export const fetchTx = (hash: string) => request<TxDetailResponse>(`/api/tx/${encodeURIComponent(hash)}`);
export const fetchWallet = (address: string) =>
  request<WalletDetailResponse>(`/api/wallet/${encodeURIComponent(address)}`);
export const fetchGraph = (address: string) =>
  request<GraphResponse>(`/api/graph/${encodeURIComponent(address)}`);
