import { l as lazyRouteComponent, u as createFileRoute } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/graph._address-D6-GpSmr.js
var $$splitComponentImporter = () => import("./graph._address-q1dLuRNy.mjs");
var Route = createFileRoute("/graph/$address")({
	head: () => ({ meta: [
		{ title: "Network Graph — ChainGuard" },
		{
			name: "description",
			content: "Counterparty network centered on a selected wallet."
		},
		{
			property: "og:title",
			content: "Network Graph — ChainGuard"
		},
		{
			property: "og:description",
			content: "Counterparty network centered on a selected wallet."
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
