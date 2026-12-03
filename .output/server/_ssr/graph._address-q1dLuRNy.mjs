import { a as require_jsx_runtime, n as useQuery } from "../_libs/react+tanstack__react-query.mjs";
import { p as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { f as Network, p as LoaderCircle } from "../_libs/lucide-react.mjs";
import { S as short, a as RiskBadge, i as Empty, n as Btn, o as Shell, p as fetchGraph, r as Card } from "./cg-BDDSjzDE.mjs";
import { t as Route } from "./graph._address-D6-GpSmr.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/graph._address-q1dLuRNy.js
var import_jsx_runtime = require_jsx_runtime();
var fill = {
	Low: "var(--risk-low)",
	Medium: "var(--risk-medium)",
	Elevated: "var(--risk-elevated)",
	High: "var(--risk-high)"
};
function Graph() {
	const nav = useNavigate();
	const { address } = Route.useParams();
	const { data, isLoading, isError, error, refetch } = useQuery({
		queryKey: ["graph", address],
		queryFn: () => fetchGraph(address)
	});
	const center = data?.center;
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, {
		title: "Network Graph",
		subtitle: address,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			icon: LoaderCircle,
			title: "Loading counterparty network…",
			hint: "Querying GraphSAGE edges and Ethereum transfers."
		}) })
	});
	if (isError || !center) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, {
		title: "Network Graph",
		subtitle: address,
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn, {
			variant: "ghost",
			onClick: () => refetch(),
			children: "Retry"
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			icon: Network,
			title: "Graph data unavailable",
			hint: isError && error instanceof Error ? error.message : "Could not load counterparty network."
		}) })
	});
	const others = data?.nodes ?? [];
	const W = 800, H = 560, cx = W / 2, cy = H / 2;
	const nodes = others.map((item, i) => {
		const w = item.wallet;
		const ang = i / Math.max(1, others.length) * Math.PI * 2;
		const rad = 170 + i % 3 * 45;
		const freq = Math.min(8, Math.max(1, item.frequency));
		return {
			w,
			x: cx + Math.cos(ang) * rad,
			y: cy + Math.sin(ang) * rad,
			r: Math.min(24, 8 + Math.sqrt(Math.max(1, w.txCount)) / 2.2),
			freq
		};
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, {
		title: "Network Graph",
		subtitle: `Centered on ${center.address}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-6 lg:grid-cols-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				className: "lg:col-span-3",
				children: nodes.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
					icon: Network,
					title: "No counterparties found",
					hint: "This wallet has no known counterparties yet."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
					viewBox: `0 0 ${W} ${H}`,
					className: "w-full",
					children: [
						nodes.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
							x1: cx,
							y1: cy,
							x2: n.x,
							y2: n.y,
							stroke: "var(--muted-foreground)",
							strokeOpacity: .35,
							strokeWidth: n.freq * .8
						}, "e" + n.w.address)),
						nodes.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
							className: "cursor-pointer",
							onClick: () => nav({
								to: "/graph/$address",
								params: { address: n.w.address }
							}),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
								cx: n.x,
								cy: n.y,
								r: n.r,
								fill: fill[n.w.level],
								fillOpacity: .85,
								stroke: "var(--background)",
								strokeWidth: 2
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
								x: n.x,
								y: n.y + n.r + 14,
								textAnchor: "middle",
								fontSize: 11,
								fill: "var(--muted-foreground)",
								fontFamily: "var(--font-mono)",
								children: short(n.w.address, 6)
							})]
						}, n.w.address)),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx,
							cy,
							r: 34,
							fill: fill[center.level],
							stroke: "var(--primary)",
							strokeWidth: 4
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
							x: cx,
							y: 336,
							textAnchor: "middle",
							fontSize: 12,
							fill: "var(--foreground)",
							fontFamily: "var(--font-mono)",
							fontWeight: 600,
							children: short(center.address, 8)
						})
					]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					title: "Selected Wallet",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "break-all font-mono text-xs",
							children: center.address
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-3 flex items-center gap-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RiskBadge, { score: center.score })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => nav({
								to: "/wallet/$address",
								params: { address: center.address }
							}),
							className: "mt-4 w-full rounded-md border bg-secondary py-2 text-xs font-semibold uppercase hover:bg-accent",
							children: "Open investigation"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Legend",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "space-y-2 text-sm",
						children: [Object.keys(fill).map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "size-3 rounded-full",
									style: { background: fill[l] }
								}),
								l,
								" risk"
							]
						}, l)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
							className: "pt-2 text-xs text-muted-foreground",
							children: "Node size = activity · Edge thickness = transaction frequency · Click a node to recenter"
						})]
					})
				})]
			})]
		})
	});
}
//#endregion
export { Graph as component };
