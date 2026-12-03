import { l as lazyRouteComponent, u as createFileRoute } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/case._address-CEDgs0kQ.js
var $$splitComponentImporter = () => import("./case._address-DJFLw97N.mjs");
var Route = createFileRoute("/case/$address")({
	head: () => ({ meta: [
		{ title: "Investigation Case — ChainGuard" },
		{
			name: "description",
			content: "Case notes, timeline and report for a flagged wallet."
		},
		{
			property: "og:title",
			content: "Investigation Case — ChainGuard"
		},
		{
			property: "og:description",
			content: "Case notes, timeline and report for a flagged wallet."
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
