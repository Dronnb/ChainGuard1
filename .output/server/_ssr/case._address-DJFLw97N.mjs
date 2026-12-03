import { i as __toESM } from "../_runtime.mjs";
import { a as require_jsx_runtime, n as useQuery, o as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { b as Download, g as FolderSearch, p as LoaderCircle, v as FileText } from "../_libs/lucide-react.mjs";
import { a as RiskBadge, d as caseIdFor, i as Empty, n as Btn, o as Shell, r as Card, t as Addr, v as fetchWallet } from "./cg-BDDSjzDE.mjs";
import { t as Route } from "./case._address-CEDgs0kQ.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/case._address-DJFLw97N.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var STATUSES = [
	"Open",
	"In Review",
	"Escalated",
	"Closed"
];
function CasePage() {
	const { address } = Route.useParams();
	const { data, isLoading, isError, error, refetch } = useQuery({
		queryKey: ["wallet", address],
		queryFn: () => fetchWallet(address)
	});
	const w = data?.wallet;
	const [status, setStatus] = (0, import_react.useState)("Open");
	const [notes, setNotes] = (0, import_react.useState)("");
	const [report, setReport] = (0, import_react.useState)(null);
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, {
		title: "Investigation Case",
		subtitle: address,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			icon: LoaderCircle,
			title: "Loading case data…",
			hint: "Fetching wallet risk profile from backend."
		}) })
	});
	if (isError || !w) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, {
		title: "Investigation Case",
		subtitle: address,
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn, {
			variant: "ghost",
			onClick: () => refetch(),
			children: "Retry"
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			icon: FolderSearch,
			title: "Case data unavailable",
			hint: isError && error instanceof Error ? error.message : "Could not load wallet for this case."
		}) })
	});
	const id = caseIdFor(w.address);
	const timeline = [];
	const generate = () => {
		setReport([
			`CHAINGUARD INVESTIGATION REPORT`,
			`Case ID: ${id}`,
			`Wallet: ${w.address}`,
			`Risk Score: ${w.score} (${w.level})`,
			`Recommendation: ${w.score >= 55 ? "Investigation Recommended" : "Monitor"}`,
			`Status: ${status}`,
			``,
			`Reasons for flagging:`,
			...w.reasons.length ? w.reasons.map((r) => `  - ${r}`) : ["  (none recorded)"],
			``,
			`AI signals: Behavioral ${w.behavioral} · Anomaly ${w.anomaly} · Graph ${w.graph}`,
			`Activity: ${w.txCount} tx · ${w.sent} ETH sent · ${w.received} ETH received · ${w.counterparties} counterparties`,
			``,
			`Investigator notes:`,
			notes || "  (none)",
			``,
			`Note: Risk scores indicate High Risk / Potentially Suspicious behavior and are not a determination of wrongdoing.`
		].join("\n"));
	};
	const download = () => {
		const url = URL.createObjectURL(new Blob([report ?? ""], { type: "text/plain" }));
		const a = document.createElement("a");
		a.href = url;
		a.download = `${id}.txt`;
		a.click();
		URL.revokeObjectURL(url);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, {
		title: "Investigation Case",
		subtitle: id,
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
			onClick: generate,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "size-4" }), "Generate Report"]
		}),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 md:grid-cols-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-xs text-muted-foreground",
						children: "Case ID"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-1 font-mono font-semibold",
						children: id
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-xs text-muted-foreground",
						children: "Wallet"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-1",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Addr, {
							a: w.address,
							n: 10
						})
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-xs text-muted-foreground",
						children: "Risk"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-1",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RiskBadge, { score: w.score })
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-xs text-muted-foreground",
						children: "Status"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						value: status,
						onChange: (e) => setStatus(e.target.value),
						className: "mt-1 w-full rounded-md border bg-input/40 px-2 py-1 text-sm",
						children: STATUSES.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: s }, s))
					})] })
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-6 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Investigator Notes",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						value: notes,
						onChange: (e) => setNotes(e.target.value),
						rows: 8,
						placeholder: "Add findings, context and next steps…",
						className: "w-full resize-none rounded-md border bg-input/30 p-3 text-sm outline-none focus:ring-2 focus:ring-ring"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Timeline",
					children: timeline.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
						icon: FileText,
						title: "No timeline events yet",
						hint: "Case events will be recorded here as the investigation progresses."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
						className: "relative space-y-5 border-l pl-5",
						children: timeline.map(([e, t]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "relative",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute -left-[26px] top-1.5 size-2.5 rounded-full bg-primary" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-sm",
									children: e
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-mono text-xs text-muted-foreground",
									children: t
								})
							]
						}, e))
					})
				})]
			}),
			report && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Generated Report",
				icon: FileText,
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Btn, {
					variant: "ghost",
					onClick: download,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-4" }), "Download"]
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
					className: "whitespace-pre-wrap font-mono text-xs leading-relaxed text-muted-foreground",
					children: report
				})
			})
		]
	});
}
//#endregion
export { CasePage as component };
