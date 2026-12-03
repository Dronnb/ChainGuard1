import { a as require_jsx_runtime, n as useQuery } from "../_libs/react+tanstack__react-query.mjs";
import { p as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { D as Activity, S as ChartColumn, g as FolderSearch, n as TriangleAlert, s as RefreshCw, t as Wallet, w as Bell } from "../_libs/lucide-react.mjs";
import { a as RiskBadge, c as Td, h as fetchOverview, i as Empty, l as Th, n as Btn, o as Shell, r as Card, s as Stat, t as Addr, u as TxLink } from "./cg-BDDSjzDE.mjs";
import { a as Cell, i as Bar, n as YAxis, o as ResponsiveContainer, r as XAxis, s as Tooltip, t as BarChart } from "../_libs/recharts+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BcHM8d78.js
var import_jsx_runtime = require_jsx_runtime();
function Overview() {
	const nav = useNavigate();
	const { data, isLoading, isError, error, refetch } = useQuery({
		queryKey: ["overview"],
		queryFn: fetchOverview,
		refetchInterval: 5e3
	});
	const transactions = data?.transactions ?? 0;
	const wallets = data?.wallets ?? 0;
	const highRiskAddresses = data?.highRiskAddresses ?? 0;
	const riskDistribution = data?.riskDistribution ?? [];
	const recentHighRisk = data?.recentHighRisk ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, {
		title: "Overview",
		subtitle: "Ethereum risk posture across monitored activity",
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
			onClick: () => nav({
				to: "/live",
				search: { auto: true }
			}),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "size-4" }), "Fetch Live Data"]
		}),
		children: [
			isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between rounded-xl border border-risk-high/40 bg-risk-high/10 px-4 py-3 text-sm text-risk-high",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Failed to load overview from backend: ", error instanceof Error ? error.message : "Unknown error"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn, {
					variant: "ghost",
					onClick: () => refetch(),
					children: "Retry"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-4 lg:grid-cols-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Transactions",
						value: isLoading ? "…" : transactions.toLocaleString(),
						icon: Activity
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Wallets",
						value: isLoading ? "…" : wallets.toLocaleString(),
						icon: Wallet
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "High-Risk Addresses",
						value: isLoading ? "…" : highRiskAddresses.toLocaleString(),
						icon: TriangleAlert,
						tone: "text-risk-high"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Investigations",
						value: "0",
						icon: FolderSearch,
						tone: "text-primary"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Alerts",
						value: isLoading ? "…" : highRiskAddresses.toLocaleString(),
						icon: Bell,
						tone: "text-risk-medium"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-6 lg:grid-cols-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Risk Distribution",
					className: "lg:col-span-1",
					children: riskDistribution.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
						icon: ChartColumn,
						title: "No data available",
						hint: "Risk distribution will appear here once wallets have been scored."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-64",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
							data: riskDistribution,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
									dataKey: "level",
									stroke: "var(--muted-foreground)",
									fontSize: 12,
									tickLine: false,
									axisLine: false
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
									stroke: "var(--muted-foreground)",
									fontSize: 11,
									tickLine: false,
									axisLine: false
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {
									cursor: { fill: "var(--accent)" },
									contentStyle: {
										background: "var(--popover)",
										border: "1px solid var(--border)",
										borderRadius: 8
									}
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
									dataKey: "count",
									radius: [
										6,
										6,
										0,
										0
									],
									children: riskDistribution.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cell, { fill: d.fill }, d.level))
								})
							]
						}) })
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Recent High-Risk Transactions",
					icon: TriangleAlert,
					className: "lg:col-span-2",
					children: recentHighRisk.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
						icon: TriangleAlert,
						title: "No entries found",
						hint: "High-risk transactions will be listed here after you fetch and analyze live data."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "-m-5 overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Hash" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "From" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "To" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
									className: "text-right",
									children: "Value (ETH)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Risk" })
							] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: recentHighRisk.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-accent/40",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TxLink, { h: t.hash }) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Addr, { a: t.from }) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Addr, { a: t.to }) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, {
										className: "text-right font-mono tabular-nums",
										children: t.value
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RiskBadge, { score: t.risk }) })
								]
							}, t.hash)) })]
						})
					})
				})]
			})
		]
	});
}
//#endregion
export { Overview as component };
