import { a as require_jsx_runtime, n as useQuery } from "../_libs/react+tanstack__react-query.mjs";
import { a as ShieldAlert, y as Eye } from "../_libs/lucide-react.mjs";
import { a as RiskBadge, c as Td, g as fetchResults, i as Empty, l as Th, n as Btn, o as Shell, r as Card, t as Addr } from "./cg-BDDSjzDE.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/results-DrsR837l.js
var import_jsx_runtime = require_jsx_runtime();
function Section({ title, icon, rows, tone }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		title,
		icon,
		action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: `text-xs font-semibold ${tone}`,
			children: [rows.length, " wallets"]
		}),
		children: rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			icon,
			title: "No entries found",
			hint: "Wallets will appear here once a data source is connected and the analysis pipeline has run."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "-m-5 overflow-x-auto",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				className: "w-full",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Wallet" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Risk Score" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Risk Level" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Reason" })
				] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: rows.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
					className: "hover:bg-accent/40",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Addr, {
							a: w.address,
							n: 10
						}) }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, {
							className: "font-mono font-semibold tabular-nums",
							children: w.score
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RiskBadge, { level: w.level }) }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Td, {
							className: "text-muted-foreground",
							children: w.reasons[0]
						})
					]
				}, w.address)) })]
			})
		})
	});
}
function Results() {
	const { data, isLoading, isError, error, refetch } = useQuery({
		queryKey: ["results"],
		queryFn: () => fetchResults(),
		refetchInterval: 5e3
	});
	const wallets = data?.wallets ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, {
		title: "Risk Results",
		subtitle: "Click any wallet to open an investigation. Scores indicate risk, not proof of wrongdoing.",
		children: [isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between rounded-xl border border-risk-high/40 bg-risk-high/10 px-4 py-3 text-sm text-risk-high",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Failed to load risk results: ", error instanceof Error ? error.message : "Unknown error"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn, {
				variant: "ghost",
				onClick: () => refetch(),
				children: "Retry"
			})]
		}), isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			icon: ShieldAlert,
			title: "Loading risk results…",
			hint: "Fetching scored wallets from the backend."
		}) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
			title: "HIGH RISK · INVESTIGATE",
			icon: ShieldAlert,
			tone: "text-risk-high",
			rows: wallets.filter((w) => w.score >= 55)
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
			title: "LOWER RISK · MONITOR",
			icon: Eye,
			tone: "text-risk-low",
			rows: wallets.filter((w) => w.score < 55)
		})] })]
	});
}
//#endregion
export { Results as component };
