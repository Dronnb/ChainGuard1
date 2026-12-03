import { l as lazyRouteComponent, u as createFileRoute } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/wallet._address-x1wj6D12.js
var $$splitComponentImporter = () => import("./wallet._address-CJFn0d2Y.mjs");
var Route = createFileRoute("/wallet/$address")({
	head: ({ params }) => ({ meta: [
		{ title: `Wallet ${params.address.slice(0, 10)}… — ChainGuard` },
		{
			name: "description",
			content: "Wallet risk profile, AI signals and transaction history."
		},
		{
			property: "og:title",
			content: "Wallet Investigation — ChainGuard"
		},
		{
			property: "og:description",
			content: "Wallet risk profile, AI signals and transaction history."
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
