import { a as require_jsx_runtime, n as useQuery } from "../_libs/react+tanstack__react-query.mjs";
import { f as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { _ as FolderPlus, f as Network, n as TriangleAlert, p as LoaderCircle, t as Wallet } from "../_libs/lucide-react.mjs";
import { a as RiskBadge, b as riskBg, c as Td, f as cn, i as Empty, l as Th, n as Btn, o as Shell, r as Card, t as Addr, u as TxLink, v as fetchWallet, x as riskText, y as levelFor } from "./cg-BDDSjzDE.mjs";
import { t as Route } from "./wallet._address-x1wj6D12.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/wallet._address-CJFn0d2Y.js
var import_jsx_runtime = require_jsx_runtime();
var linkBtn = "inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold uppercase tracking-wide";
function WalletPage() {
	const { address } = Route.useParams();
	const { data, isLoading, isError, error, refetch } = useQuery({
		queryKey: ["wallet", address],
		queryFn: () => fetchWallet(address)
	});
	const w = data?.wallet;
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, {
		title: "Wallet Investigation",
		subtitle: address,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			icon: LoaderCircle,
			title: "Loading wallet profile…",
			hint: "Fetching GraphSAGE/CNN scores and Ethereum history."
		}) })
	});
	if (isError || !w) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, {
		title: "Wallet Investigation",
		subtitle: address,
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn, {
			variant: "ghost",
			onClick: () => refetch(),
			children: "Retry"
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			icon: Wallet,
			title: "Wallet data unavailable",
			hint: isError && error instanceof Error ? error.message : "This wallet isn't in the dataset yet."
		}) })
	});
	const txs = data?.transactions ?? [];
	const rec = w.score >= 55 ? "Investigation Recommended" : "Monitor";
	const signals = [
		["Behavioral", w.behavioral],
		["Anomaly", w.anomaly],
		["Graph", w.graph],
		["Final Risk", w.score]
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, {
		title: "Wallet Investigation",
		subtitle: w.address,
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/graph/$address",
			params: { address: w.address },
			className: cn(linkBtn, "border bg-secondary hover:bg-accent"),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Network, { className: "size-4" }), "Network Graph"]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/case/$address",
			params: { address: w.address },
			className: cn(linkBtn, "bg-primary text-primary-foreground shadow-glow hover:bg-primary/90"),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderPlus, { className: "size-4" }), "Create Case"]
		})] }),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 md:grid-cols-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "md:col-span-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs text-muted-foreground",
							children: "Risk Score"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: cn("mt-1 text-5xl font-semibold tabular-nums", riskText[w.level]),
							children: w.score
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RiskBadge, { level: w.level })
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					className: "md:col-span-3",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-y-4 sm:grid-cols-4",
						children: [
							["Recommendation", rec],
							["Transactions", w.txCount],
							["ETH Sent", w.sent],
							["ETH Received", w.received],
							["Counterparties", w.counterparties],
							["Failed Tx", w.failed],
							["Contract Interactions", w.contracts],
							["Risk Level", w.level]
						].map(([k, v]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs text-muted-foreground",
							children: k
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: cn("mt-0.5 font-medium tabular-nums", k === "Recommendation" && w.score >= 55 && "text-risk-high"),
							children: v
						})] }, k))
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-6 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Reasons for Flagging",
					icon: TriangleAlert,
					children: w.reasons.length === 0 && w.score < 55 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
						icon: TriangleAlert,
						title: "No flagging reasons",
						hint: "This wallet has no recorded risk signals yet."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "space-y-2 text-sm",
						children: [w.reasons.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn("mt-1.5 size-1.5 shrink-0 rounded-full", riskBg[w.level]) }), r]
						}, r)), w.score >= 55 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "mt-1.5 size-1.5 shrink-0 rounded-full bg-risk-medium" }), "Potentially Suspicious activity pattern relative to peer wallets"]
						})]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "AI Signals",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-4",
						children: signals.map(([k, v]) => {
							const l = levelFor(v);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: k === "Final Risk" ? "font-semibold" : "",
									children: k
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: cn("font-mono", riskText[l]),
									children: v
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-1.5 h-1.5 rounded-full bg-muted",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: cn("h-full rounded-full", riskBg[l]),
									style: { width: `${v}%` }
								})
							})] }, k);
						})
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Transaction History",
				children: txs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
					title: "No entries found",
					hint: "Transactions involving this wallet will appear here once data is loaded."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "-m-5 overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Hash" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Direction" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Counterparty" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
								className: "text-right",
								children: "Value"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Status" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Risk" })
						] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: txs.map((t) => {
							const out = t.from === w.address;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-accent/40",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TxLink, { h: t.hash }) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, {
										className: out ? "text-risk-elevated" : "text-risk-low",
										children: out ? "OUT" : "IN"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Addr, { a: out ? t.to : t.from }) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, {
										className: "text-right font-mono tabular-nums",
										children: t.value
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, {
										className: t.status === "Failed" ? "text-risk-high" : "text-muted-foreground",
										children: t.status
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RiskBadge, { score: t.risk }) })
								]
							}, t.hash);
						}) })]
					})
				})
			})
		]
	});
}
//#endregion
export { WalletPage as component };
