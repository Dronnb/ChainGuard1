import { i as __toESM } from "../_runtime.mjs";
import { a as require_jsx_runtime, o as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { p as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { T as ArrowRight, p as LoaderCircle, x as Check } from "../_libs/lucide-react.mjs";
import { f as cn, n as Btn, o as Shell, r as Card } from "./cg-BDDSjzDE.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/analysis-DnSDfe_2.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var STEPS = [
	["Data Validation", "Schema, duplicates and malformed records checked"],
	["Feature Extraction", "42 behavioral & value features computed"],
	["Wallet Profiling", "Activity profiles built for involved wallets"],
	["Behavioral ML", "Gradient-boosted classifier scored behavior"],
	["Anomaly Detection", "Isolation forest flagged Anomalous Activity"],
	["Graph Analysis", "Counterparty clusters and flows analyzed"],
	["Risk Scoring", "Signals combined into a 0–100 risk score"],
	["Explanation", "Human-readable reasons generated per wallet"]
];
function Analysis() {
	const nav = useNavigate();
	const [done, setDone] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		if (done >= STEPS.length) return;
		const id = setTimeout(() => setDone((d) => d + 1), 650);
		return () => clearTimeout(id);
	}, [done]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, {
		title: "AI Analysis",
		subtitle: "Running the ChainGuard risk pipeline on the captured batch",
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
			disabled: !(done >= STEPS.length),
			onClick: () => nav({ to: "/results" }),
			children: ["View Risk Results", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })]
		}),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-center gap-2 text-xs",
				children: STEPS.map(([s], i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: cn("rounded-md border px-2.5 py-1", i < done ? "border-primary/40 bg-primary/10 text-primary" : "text-muted-foreground"),
						children: s
					}), i < STEPS.length - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-3 text-muted-foreground" })]
				}, s))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid gap-4 md:grid-cols-2 xl:grid-cols-4",
				children: STEPS.map(([s, d], i) => {
					const st = i < done ? "done" : i === done ? "run" : "wait";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
						className: cn("transition-all", st === "run" && "shadow-glow"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-xs text-muted-foreground",
									children: ["0", i + 1]
								}), st === "done" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4 text-risk-low" }) : st === "run" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin text-primary" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-2 rounded-full bg-muted" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-3 font-medium",
								children: s
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-xs text-muted-foreground",
								children: st === "wait" ? "Queued" : d
							})
						]
					}, s);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "h-2 overflow-hidden rounded-full bg-muted",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-full bg-primary transition-all",
					style: { width: `${done / STEPS.length * 100}%` }
				})
			})
		]
	});
}
//#endregion
export { Analysis as component };
