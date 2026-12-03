import { i as __toESM } from "../_runtime.mjs";
import { a as require_jsx_runtime, n as useQuery, o as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { a as useRouterState, f as Link, p as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { C as BrainCircuit, a as ShieldAlert, f as Network, g as FolderSearch, h as Inbox, i as Shield, l as Radio, m as LayoutDashboard, o as Search, t as Wallet } from "../_libs/lucide-react.mjs";
import { t as clsx } from "../_libs/clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/cg-BDDSjzDE.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var levelFor = (score) => score >= 75 ? "High" : score >= 55 ? "Elevated" : score >= 35 ? "Medium" : "Low";
var short = (a, n = 6) => `${a.slice(0, n)}…${a.slice(-4)}`;
var caseIdFor = (address) => `CG-2026-${address.slice(2, 6).toUpperCase()}`;
var API_BASE = {
	"BASE_URL": "/",
	"DEV": false,
	"MODE": "production",
	"PROD": true,
	"SSR": true,
	"TSS_DEV_SERVER": "false",
	"TSS_DEV_SSR_STYLES_BASEPATH": "/",
	"TSS_DEV_SSR_STYLES_ENABLED": "true",
	"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
	"TSS_INLINE_CSS_ENABLED": "false",
	"TSS_ROUTER_BASEPATH": "",
	"TSS_SERVER_FN_BASE": "/_serverFn/"
}["VITE_API_URL"] || "http://127.0.0.1:8000";
async function request(path, init) {
	const res = await fetch(`${API_BASE}${path}`, {
		...init,
		headers: {
			"Content-Type": "application/json",
			...init?.headers ?? {}
		}
	});
	if (!res.ok) {
		let message = `Request failed (${res.status})`;
		try {
			const data = await res.json();
			if (data?.detail) message = data.detail;
		} catch {
			const text = await res.text().catch(() => "");
			if (text) message = text;
		}
		throw new Error(message);
	}
	return await res.json();
}
var fetchOverview = () => request("/api/overview");
var fetchLiveStatus = () => request("/api/live/status");
var startLiveMonitoring = () => request("/api/live/start", { method: "POST" });
var stopLiveMonitoring = () => request("/api/live/stop", { method: "POST" });
var fetchResults = (q) => request(q ? `/api/results?q=${encodeURIComponent(q)}` : "/api/results");
var fetchTx = (hash) => request(`/api/tx/${encodeURIComponent(hash)}`);
var fetchWallet = (address) => request(`/api/wallet/${encodeURIComponent(address)}`);
var fetchGraph = (address) => request(`/api/graph/${encodeURIComponent(address)}`);
function Empty({ icon: Icon = Inbox, title = "No data available", hint, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("flex flex-col items-center justify-center gap-2 py-12 text-center", className),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid size-12 place-items-center rounded-full border bg-muted/50 text-muted-foreground",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-5" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "text-sm font-medium",
				children: title
			}),
			hint && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "max-w-sm text-xs text-muted-foreground",
				children: hint
			})
		]
	});
}
var nav = [
	{
		to: "/",
		label: "Overview",
		icon: LayoutDashboard
	},
	{
		to: "/live",
		label: "Live Monitoring",
		icon: Radio
	},
	{
		to: "/analysis",
		label: "AI Analysis",
		icon: BrainCircuit
	},
	{
		to: "/results",
		label: "Risk Results",
		icon: ShieldAlert
	}
];
function Shell({ title, subtitle, actions, children }) {
	const path = useRouterState({ select: (s) => s.location.pathname });
	const navTo = useNavigate();
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [searchError, setSearchError] = (0, import_react.useState)(null);
	const { data: resultsData } = useQuery({
		queryKey: ["sidebar-top-wallet"],
		queryFn: () => fetchResults(),
		staleTime: 3e4
	});
	const top = resultsData?.wallets?.[0]?.address;
	const handleSearch = (e) => {
		e.preventDefault();
		const q = searchQuery.trim();
		if (/^0x[a-fA-F0-9]{64}$/.test(q)) {
			setSearchError(null);
			navTo({
				to: "/tx/$hash",
				params: { hash: q.toLowerCase() }
			});
			return;
		}
		if (/^0x[a-fA-F0-9]{40}$/.test(q)) {
			setSearchError(null);
			navTo({
				to: "/wallet/$address",
				params: { address: q.toLowerCase() }
			});
			return;
		}
		setSearchError("Enter a valid 0x wallet address (42 chars) or tx hash (66 chars).");
	};
	const extra = [
		{
			to: "/wallet/$address",
			label: "Wallet Investigation",
			icon: Wallet,
			prefix: "/wallet"
		},
		{
			to: "/graph/$address",
			label: "Network Graph",
			icon: Network,
			prefix: "/graph"
		},
		{
			to: "/case/$address",
			label: "Investigation Case",
			icon: FolderSearch,
			prefix: "/case"
		}
	];
	const item = (active) => cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors", active ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
			className: "sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-sidebar p-4 md:flex",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/",
					className: "mb-8 flex items-center gap-2 px-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid size-8 place-items-center rounded-md bg-primary/20 text-primary",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "size-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-lg font-semibold tracking-tight",
						children: "ChainGuard"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
					className: "space-y-1",
					children: [
						nav.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: n.to,
							className: item(path === n.to),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(n.icon, { className: "size-4" }), n.label]
						}, n.to)),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "px-3 pb-1 pt-5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70",
							children: "Investigate"
						}),
						top ? extra.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: n.to,
							params: { address: top },
							className: item(path.startsWith(n.prefix)),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(n.icon, { className: "size-4" }), n.label]
						}, n.to)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground",
							children: "No wallets loaded yet. Connect a data source to start investigating."
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-auto rounded-md border bg-card p-3 text-xs text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-2 rounded-full bg-risk-low pulse-dot" }), "Ethereum Mainnet"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-1",
						children: "Models v3.2 · synced"
					})]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "min-w-0 flex-1",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "flex flex-wrap items-center justify-between gap-4 border-b px-6 py-5 md:px-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-xl font-semibold tracking-tight",
						children: title
					}), subtitle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-sm text-muted-foreground",
						children: subtitle
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleSearch,
							className: "relative flex items-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: searchQuery,
								onChange: (e) => {
									setSearchQuery(e.target.value);
									if (searchError) setSearchError(null);
								},
								placeholder: "Search 0x wallet or tx hash…",
								className: "h-9 w-56 rounded-md border bg-input/40 pl-8 pr-3 font-mono text-xs outline-none focus:w-72 focus:ring-2 focus:ring-ring transition-all"
							})]
						}), actions]
					})]
				}),
				searchError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-6 mt-4 rounded-md border border-risk-high/40 bg-risk-high/10 px-3 py-2 text-xs text-risk-high md:mx-8",
					children: searchError
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-6 p-6 md:p-8",
					children
				})
			]
		})]
	});
}
function Card({ title, icon: Icon, action, className, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: cn("rounded-xl border bg-card", className),
		children: [title && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between border-b px-5 py-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
				className: "flex items-center gap-2 text-sm font-medium",
				children: [Icon && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4 text-muted-foreground" }), title]
			}), action]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "p-5",
			children
		})]
	});
}
function Btn({ variant = "primary", className, ...p }) {
	const v = {
		primary: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-glow",
		ghost: "border bg-secondary text-secondary-foreground hover:bg-accent",
		danger: "bg-risk-high/15 text-risk-high border border-risk-high/40 hover:bg-risk-high/25",
		warn: "bg-risk-medium/15 text-risk-medium border border-risk-medium/40 hover:bg-risk-medium/25"
	}[variant];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		...p,
		className: cn("inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold uppercase tracking-wide transition-colors disabled:pointer-events-none disabled:opacity-40", v, className)
	});
}
var levelCls = {
	Low: "bg-risk-low/15 text-risk-low border-risk-low/30",
	Medium: "bg-risk-medium/15 text-risk-medium border-risk-medium/30",
	Elevated: "bg-risk-elevated/15 text-risk-elevated border-risk-elevated/30",
	High: "bg-risk-high/15 text-risk-high border-risk-high/30"
};
var riskText = {
	Low: "text-risk-low",
	Medium: "text-risk-medium",
	Elevated: "text-risk-elevated",
	High: "text-risk-high"
};
var riskBg = {
	Low: "bg-risk-low",
	Medium: "bg-risk-medium",
	Elevated: "bg-risk-elevated",
	High: "bg-risk-high"
};
function RiskBadge({ score, level }) {
	const l = level ?? levelFor(score ?? 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium", levelCls[l]),
		children: [score !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-mono",
			children: score
		}), l === "High" ? "High Risk" : l]
	});
}
function Addr({ a, n = 6 }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to: "/wallet/$address",
		params: { address: a },
		className: "font-mono text-xs text-primary hover:underline",
		children: short(a, n)
	});
}
function TxLink({ h }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to: "/tx/$hash",
		params: { hash: h },
		className: "font-mono text-xs text-primary hover:underline",
		children: short(h, 10)
	});
}
function Th({ children, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
		className: cn("px-3 py-2 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground", className),
		children
	});
}
function Td({ children, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
		className: cn("border-t px-3 py-2.5 text-sm", className),
		children
	});
}
function Stat({ label, value, icon: Icon, tone }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-xl border bg-card p-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between text-xs text-muted-foreground",
			children: [label, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: cn("size-4", tone) })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: cn("mt-2 text-2xl font-semibold tabular-nums", tone),
			children: value
		})]
	});
}
//#endregion
export { startLiveMonitoring as C, short as S, fetchTx as _, RiskBadge as a, riskBg as b, Td as c, caseIdFor as d, cn as f, fetchResults as g, fetchOverview as h, Empty as i, Th as l, fetchLiveStatus as m, Btn as n, Shell as o, fetchGraph as p, Card as r, Stat as s, Addr as t, TxLink as u, fetchWallet as v, stopLiveMonitoring as w, riskText as x, levelFor as y };
