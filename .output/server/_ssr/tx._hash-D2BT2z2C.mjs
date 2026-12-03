import { l as lazyRouteComponent, u as createFileRoute } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/tx._hash-D2BT2z2C.js
var $$splitComponentImporter = () => import("./tx._hash-CXE1TZUg.mjs");
var Route = createFileRoute("/tx/$hash")({
	head: () => ({ meta: [
		{ title: "Transaction Detail — ChainGuard" },
		{
			name: "description",
			content: "Ethereum transaction details and risk indicators."
		},
		{
			property: "og:title",
			content: "Transaction Detail — ChainGuard"
		},
		{
			property: "og:description",
			content: "Ethereum transaction details and risk indicators."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
//#endregion
export { Route as t };
