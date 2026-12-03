import { a as require_jsx_runtime, n as useQuery } from "../_libs/react+tanstack__react-query.mjs";
import { f as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { E as ArrowLeft, c as ReceiptText, n as TriangleAlert, p as LoaderCircle } from "../_libs/lucide-react.mjs";
import { _ as fetchTx, a as RiskBadge, i as Empty, n as Btn, o as Shell, r as Card, t as Addr } from "./cg-BDDSjzDE.mjs";
import { t as Route } from "./tx._hash-D2BT2z2C.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/tx._hash-CXE1TZUg.js
var import_jsx_runtime = require_jsx_runtime();
function TxPage() {
	const { hash } = Route.useParams();
	const { data, isLoading, isError, error, refetch } = useQuery({
		queryKey: ["tx", hash],
		queryFn: () => fetchTx(hash)
	});
	const t = data?.transaction;
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, {
		title: "Transaction Detail",
		subtitle: hash,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			icon: LoaderCircle,
			title: "Loading transaction…",
			hint: "Querying backend and Ethereum Mainnet."
		}) })
	});
	if (isError || !t) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, {
		title: "Transaction Detail",
		subtitle: hash,
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn, {
			variant: "ghost",
			onClick: () => refetch(),
			children: "Retry"
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
			icon: ReceiptText,
			title: "Transaction unavailable",
			hint: isError && error instanceof Error ? error.message : "This transaction could not be found."
		}) })
	});
	const rows = [
		["Hash", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "break-all font-mono text-xs",
			children: t.hash
		})],
		["Sender", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Addr, {
			a: t.from,
			n: 14
		})],
		["Receiver", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Addr, {
			a: t.to,
			n: 14
		})],
		["Value", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "font-mono",
			children: [t.value, " ETH"]
		})],
		["Gas Used", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "font-mono",
			children: [
				t.gas.toLocaleString(),
				" @ ",
				t.gasPrice,
				" gwei"
			]
		})],
		["Block", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-mono",
			children: t.block.toLocaleString()
		})],
		["Timestamp", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-mono",
			children: new Date(t.timestamp).toUTCString()
		})],
		["Status", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: t.status === "Failed" ? "text-risk-high" : "text-risk-low",
			children: t.status
		})],
		["Risk", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RiskBadge, { score: t.risk })]
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, {
		title: "Transaction Detail",
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/wallet/$address",
			params: { address: t.from },
			className: "inline-flex items-center gap-2 rounded-md border bg-secondary px-4 py-2 text-xs font-semibold uppercase tracking-wide hover:bg-accent",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" }), "Sender wallet"]
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-6 lg:grid-cols-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Details",
				className: "lg:col-span-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dl", {
					className: "divide-y",
					children: rows.map(([k, v]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-3 gap-4 py-3 first:pt-0 last:pb-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-sm text-muted-foreground",
							children: k
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "col-span-2 text-sm",
							children: v
						})]
					}, k))
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Risk Indicators",
				icon: TriangleAlert,
				children: t.indicators.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "No notable indicators."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "space-y-3 text-sm",
					children: t.indicators.map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
						className: "rounded-md border border-risk-medium/30 bg-risk-medium/10 px-3 py-2 text-risk-medium",
						children: i
					}, i))
				})
			})]
		})
	});
}
//#endregion
export { TxPage as component };
