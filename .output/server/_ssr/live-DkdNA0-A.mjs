import { a as require_jsx_runtime, i as useQueryClient, n as useQuery, t as useMutation } from "../_libs/react+tanstack__react-query.mjs";
import { p as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { C as BrainCircuit, d as Pause, l as Radio, r as Square, u as Play } from "../_libs/lucide-react.mjs";
import { C as startLiveMonitoring, a as RiskBadge, c as Td, f as cn, i as Empty, l as Th, m as fetchLiveStatus, n as Btn, o as Shell, r as Card, t as Addr, u as TxLink, w as stopLiveMonitoring } from "./cg-BDDSjzDE.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/live-DkdNA0-A.js
var import_jsx_runtime = require_jsx_runtime();
var TARGET = 500;
function Live() {
	const nav = useNavigate();
	const qc = useQueryClient();
	const { data, isLoading, isError, error } = useQuery({
		queryKey: ["live-status"],
		queryFn: fetchLiveStatus,
		refetchInterval: 2e3
	});
	const startMut = useMutation({
		mutationFn: startLiveMonitoring,
		onSuccess: () => qc.invalidateQueries({ queryKey: ["live-status"] })
	});
	const stopMut = useMutation({
		mutationFn: stopLiveMonitoring,
		onSuccess: () => qc.invalidateQueries({ queryKey: ["live-status"] })
	});
	const state = data?.state ?? "idle";
	const txs = data?.transactions ?? [];
	const count = data?.count ?? 0;
	const target = data?.target ?? TARGET;
	const actionError = startMut.error instanceof Error && startMut.error.message || stopMut.error instanceof Error && stopMut.error.message || (isError && error instanceof Error ? error.message : null) || data?.error || null;
	const pct = Math.min(100, Math.round(count / target * 100));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, {
		title: "Live Monitoring",
		subtitle: "Streaming transactions from Ethereum mainnet",
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
				variant: "ghost",
				onClick: () => startMut.mutate(),
				disabled: state === "running" || startMut.isPending,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "size-4" }), startMut.isPending ? "Starting…" : "Start"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
				variant: "warn",
				disabled: true,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "size-4" }), "Pause"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
				variant: "danger",
				onClick: () => stopMut.mutate(),
				disabled: state !== "running" || stopMut.isPending,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "size-4" }), stopMut.isPending ? "Stopping…" : "Stop"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
				onClick: () => nav({ to: "/analysis" }),
				disabled: count === 0 || state === "running",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrainCircuit, { className: "size-4" }), "Analyze"]
			})
		] }),
		children: [
			actionError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-xl border border-risk-high/40 bg-risk-high/10 px-4 py-3 text-sm text-risk-high",
				children: actionError
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 md:grid-cols-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border bg-card p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs text-muted-foreground",
							children: "Network"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 flex items-center gap-2 text-lg font-semibold",
							children: ["Ethereum", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold", state === "running" ? "bg-risk-low/15 text-risk-low" : "bg-muted text-muted-foreground"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn("size-1.5 rounded-full", state === "running" ? "bg-risk-low pulse-dot" : "bg-muted-foreground") }), state === "running" ? "LIVE" : state.toUpperCase()]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border bg-card p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs text-muted-foreground",
							children: "Transactions captured"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 font-mono text-2xl font-semibold tabular-nums",
							children: [
								isLoading ? "…" : count.toLocaleString(),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-sm text-muted-foreground",
									children: ["/ ", target]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border bg-card p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between text-xs text-muted-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Batch progress" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono",
								children: [pct, "%"]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-4 h-2 overflow-hidden rounded-full bg-muted",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-full rounded-full bg-primary transition-all",
								style: { width: `${pct}%` }
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Live Transactions",
				children: txs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
					icon: Radio,
					title: "No transactions captured",
					hint: "Connect a live Ethereum data source, then press Start to begin streaming transactions."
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
								children: "Value"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
								className: "text-right",
								children: "Gas"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Status" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Risk" })
						] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: txs.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "animate-in fade-in hover:bg-accent/40",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TxLink, { h: t.hash }) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Addr, { a: t.from }) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Addr, { a: t.to }) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, {
									className: "text-right font-mono tabular-nums",
									children: t.value
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, {
									className: "text-right font-mono tabular-nums text-muted-foreground",
									children: t.gas.toLocaleString()
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, {
									className: t.status === "Failed" ? "text-risk-high" : "text-risk-low",
									children: t.status
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RiskBadge, { score: t.risk }) })
							]
						}, t.hash)) })]
					})
				})
			})
		]
	});
}
//#endregion
export { Live as component };
