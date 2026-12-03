globalThis.__nitro_main__ = import.meta.url;
import { i as HTTPError, n as defineLazyEventHandler, t as H3Core } from "./_libs/h3+rou3+srvx.mjs";
import { t as HookableCore } from "./_libs/hookable.mjs";
import { t as FastResponse } from "./_libs/srvx.mjs";
//#region #nitro-vite-setup
function lazyService(loader) {
	let promise, mod;
	return { fetch(req) {
		if (mod) return mod.fetch(req);
		if (!promise) promise = loader().then((_mod) => mod = _mod.default || _mod);
		return promise.then((mod) => mod.fetch(req));
	} };
}
var services = { ["ssr"]: lazyService(() => import("./_ssr/ssr.mjs")) };
globalThis.__nitro_vite_envs__ = services;
//#endregion
//#region #nitro/virtual/public-assets-data
var public_assets_data_default = {
	"/favicon.ico": {
		"type": "image/vnd.microsoft.icon",
		"etag": "\"16132-GTQcMJgGHZ1kMzQJ1QwB9bHeCZw\"",
		"mtime": "2026-12-03T16:34:03.210Z",
		"size": 90418,
		"path": "../public/favicon.ico"
	},
	"/assets/analysis-D70Ni6g5.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"a74-FAoagHFrblFi41LmAYB0e8/zy5E\"",
		"mtime": "2026-12-03T18:29:08.144Z",
		"size": 2676,
		"path": "../public/assets/analysis-D70Ni6g5.js"
	},
	"/assets/cg-ZkxM-Z98.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"c525-qCsY7jwXLZSZwQDM6jlbLgiqTPw\"",
		"mtime": "2026-12-03T18:29:08.152Z",
		"size": 50469,
		"path": "../public/assets/cg-ZkxM-Z98.js"
	},
	"/assets/case._address-BcMODz4N.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"1274-xxnjdF8wMgKccgt+sLw5B+0o2w4\"",
		"mtime": "2026-12-03T18:29:08.147Z",
		"size": 4724,
		"path": "../public/assets/case._address-BcMODz4N.js"
	},
	"/assets/case._address-Da9n7xfR.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"34d-6BvI59LfwkRxLU3NGqzEQI82yg0\"",
		"mtime": "2026-12-03T18:29:08.149Z",
		"size": 845,
		"path": "../public/assets/case._address-Da9n7xfR.js"
	},
	"/assets/graph._address-DWAnn3Pg.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"342-hqsnviVlIox/Q36U/zD30lL42Xs\"",
		"mtime": "2026-12-03T18:29:08.155Z",
		"size": 834,
		"path": "../public/assets/graph._address-DWAnn3Pg.js"
	},
	"/robots.txt": {
		"type": "text/plain; charset=utf-8",
		"etag": "\"ae-hLVBrSrDdpIw3Xl0dJPRkupPepQ\"",
		"mtime": "2026-12-03T16:34:03.212Z",
		"size": 174,
		"path": "../public/robots.txt"
	},
	"/assets/graph._address-lKMX4tDR.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"d82-e4VPdrDOXwxITKffKIeeLUmaA+w\"",
		"mtime": "2026-12-03T18:29:08.157Z",
		"size": 3458,
		"path": "../public/assets/graph._address-lKMX4tDR.js"
	},
	"/assets/loader-circle-B1ZKzHvL.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"82-2P/iUrer2W3pwELsWIHs44rlkMk\"",
		"mtime": "2026-12-03T18:29:08.162Z",
		"size": 130,
		"path": "../public/assets/loader-circle-B1ZKzHvL.js"
	},
	"/assets/mutation-CaroNsrx.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"dab-5Khxv/qOYaX0Qxh0txvOOUYwILk\"",
		"mtime": "2026-12-03T18:29:08.164Z",
		"size": 3499,
		"path": "../public/assets/mutation-CaroNsrx.js"
	},
	"/assets/live-8DZXiUEO.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"1bac-2mtBfbQp+mqJUngkjSFzcJq2YCQ\"",
		"mtime": "2026-12-03T18:29:08.160Z",
		"size": 7084,
		"path": "../public/assets/live-8DZXiUEO.js"
	},
	"/assets/preload-helper-BGUvQhOZ.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"1430-XE02pcvuyNPdKHv8HSfobtmxYXI\"",
		"mtime": "2026-12-03T18:29:08.166Z",
		"size": 5168,
		"path": "../public/assets/preload-helper-BGUvQhOZ.js"
	},
	"/assets/results-ZlRUjCMr.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"975-C8thLBoEYTJaTInU6+Zy4U8MM/A\"",
		"mtime": "2026-12-03T18:29:08.173Z",
		"size": 2421,
		"path": "../public/assets/results-ZlRUjCMr.js"
	},
	"/assets/rolldown-runtime-QTnfLwEv.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"2b6-wnqLLSlp3SaE+lbe74bKNe5Rpds\"",
		"mtime": "2026-12-03T18:29:08.175Z",
		"size": 694,
		"path": "../public/assets/rolldown-runtime-QTnfLwEv.js"
	},
	"/assets/query-C-JC2Zdz.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"8a4c-9Uz+tKqdDcsFvXy00SYV/R5QokU\"",
		"mtime": "2026-12-03T18:29:08.169Z",
		"size": 35404,
		"path": "../public/assets/query-C-JC2Zdz.js"
	},
	"/assets/triangle-alert-DzdGJBBW.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"fb-LTLGwHLnC7P53J2aHh54+3bOxeI\"",
		"mtime": "2026-12-03T18:29:08.182Z",
		"size": 251,
		"path": "../public/assets/triangle-alert-DzdGJBBW.js"
	},
	"/assets/styles-1R5FwMgv.css": {
		"type": "text/css; charset=utf-8",
		"etag": "\"12f9e-xy4APQ6pW5jSbpBDci4jQw1xFNQ\"",
		"mtime": "2026-12-03T18:29:08.197Z",
		"size": 77726,
		"path": "../public/assets/styles-1R5FwMgv.css"
	},
	"/assets/tx._hash-BG9Xwlet.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"35c-4EcigLOkiXqYd8+VRsPDawZpMw0\"",
		"mtime": "2026-12-03T18:29:08.184Z",
		"size": 860,
		"path": "../public/assets/tx._hash-BG9Xwlet.js"
	},
	"/assets/wallet._address-B3x2HC9g.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"1530-CH8GVo73sGLVJyyUY3IeZEXZLZ4\"",
		"mtime": "2026-12-03T18:29:08.192Z",
		"size": 5424,
		"path": "../public/assets/wallet._address-B3x2HC9g.js"
	},
	"/assets/tx._hash-DZ6mBlPv.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"da1-SEJtRYqAB5pjtztNVkzKnrwNPX8\"",
		"mtime": "2026-12-03T18:29:08.189Z",
		"size": 3489,
		"path": "../public/assets/tx._hash-DZ6mBlPv.js"
	},
	"/assets/index-GzilmB1e.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"50b0b-meTK8vEmv4JgJGgX4sUpa9v32Uk\"",
		"mtime": "2026-12-03T18:29:08.141Z",
		"size": 330507,
		"path": "../public/assets/index-GzilmB1e.js"
	},
	"/assets/wallet._address-B9gailrz.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"39b-ynMId106RmI3otFg4QX/glWQjEs\"",
		"mtime": "2026-12-03T18:29:08.194Z",
		"size": 923,
		"path": "../public/assets/wallet._address-B9gailrz.js"
	},
	"/assets/routes-BVzfxxGB.js": {
		"type": "text/javascript; charset=utf-8",
		"etag": "\"5c5ae-ggiA1DcXtkYvi3CVLTGJZfk231k\"",
		"mtime": "2026-12-03T18:29:08.179Z",
		"size": 378286,
		"path": "../public/assets/routes-BVzfxxGB.js"
	}
};
//#endregion
//#region #nitro/virtual/public-assets
var publicAssetBases = {};
function isPublicAssetURL(id = "") {
	if (public_assets_data_default[id]) return true;
	for (const base in publicAssetBases) if (id.startsWith(base)) return true;
	return false;
}
//#endregion
//#region node_modules/.pnpm/nitro@3.0.260603-beta_jiti@_8398397d806fd99baad7760c0ac2e047/node_modules/nitro/dist/runtime/internal/route-rules.mjs
var headers = ((m) => function headersRouteRule(event) {
	for (const [key, value] of Object.entries(m.options || {})) event.res.headers.set(key, value);
});
//#endregion
//#region #nitro/virtual/routing
var findRouteRules = /* @__PURE__ */ (() => {
	const $0 = [{
		name: "headers",
		route: "/assets/**",
		handler: headers,
		options: { "cache-control": "public, max-age=31536000, immutable" }
	}];
	return (m, p) => {
		let r = [];
		if (p.charCodeAt(p.length - 1) === 47) p = p.slice(0, -1) || "/";
		let s = p.split("/");
		if (s.length > 1) {
			if (s[1] === "assets") r.unshift({
				data: $0,
				params: { "_": s.slice(2).join("/") }
			});
		}
		return r;
	};
})();
var _lazy_OwnB9i = defineLazyEventHandler(() => import("./_chunks/ssr-renderer.mjs"));
var findRoute = /* @__PURE__ */ (() => {
	const data = {
		route: "/**",
		handler: _lazy_OwnB9i
	};
	return ((_m, p) => {
		return {
			data,
			params: { "_": p.slice(1) }
		};
	});
})();
[].filter(Boolean);
//#endregion
//#region node_modules/.pnpm/nitro@3.0.260603-beta_jiti@_8398397d806fd99baad7760c0ac2e047/node_modules/nitro/dist/runtime/internal/error/prod.mjs
var errorHandler = (error, event) => {
	const res = defaultHandler(error, event);
	return new FastResponse(typeof res.body === "string" ? res.body : JSON.stringify(res.body, null, 2), res);
};
function defaultHandler(error, event) {
	const unhandled = error.unhandled ?? !HTTPError.isError(error);
	const { status = 500, statusText = "" } = unhandled ? {} : error;
	if (status === 404) {
		const url = event.url || new URL(event.req.url);
		const baseURL = "/";
		if (/^\/[^/]/.test(baseURL) && !url.pathname.startsWith(baseURL)) return {
			status: 302,
			headers: new Headers({ location: `${baseURL}${url.pathname.slice(1)}${url.search}` })
		};
	}
	const headers = new Headers(unhandled ? {} : error.headers);
	headers.set("content-type", "application/json; charset=utf-8");
	return {
		status,
		statusText,
		headers,
		body: {
			error: true,
			...unhandled ? {
				status,
				unhandled: true
			} : typeof error.toJSON === "function" ? error.toJSON() : {
				status,
				statusText,
				message: error.message
			}
		}
	};
}
//#endregion
//#region #nitro/virtual/error-handler
var errorHandlers = [errorHandler];
async function error_handler_default(error, event) {
	for (const handler of errorHandlers) try {
		const response = await handler(error, event, { defaultHandler });
		if (response) return response;
	} catch (error) {
		console.error(error);
	}
}
//#endregion
//#region #nitro/virtual/app
function createNitroApp() {
	const captureError = (error, errorCtx) => {
		if (errorCtx?.event) {
			const errors = errorCtx.event.req.context?.nitro?.errors;
			if (errors) errors.push({
				error,
				context: errorCtx
			});
		}
	};
	const h3App = createH3App({ onError(error, event) {
		return error_handler_default(error, event);
	} });
	let appHandler = (req) => {
		req.context ||= {};
		req.context.nitro = req.context.nitro || { errors: [] };
		return h3App.fetch(req);
	};
	return {
		fetch: appHandler,
		h3: h3App,
		hooks: void 0,
		captureError
	};
}
function createH3App(config) {
	const h3App = new H3Core(config);
	h3App["~findRoute"] = (event) => findRoute(event.req.method, event.url.pathname);
	h3App["~getMiddleware"] = (event, route) => {
		const pathname = event.url.pathname;
		const method = event.req.method;
		const middleware = [];
		const routeRules = getRouteRules(method, pathname);
		event.context.routeRules = routeRules?.routeRules;
		if (routeRules?.routeRuleMiddleware.length) middleware.push(...routeRules.routeRuleMiddleware);
		if (route?.data?.middleware?.length) middleware.push(...route.data.middleware);
		return middleware;
	};
	return h3App;
}
//#endregion
//#region node_modules/.pnpm/nitro@3.0.260603-beta_jiti@_8398397d806fd99baad7760c0ac2e047/node_modules/nitro/dist/runtime/internal/app.mjs
var APP_ID = "default";
function useNitroApp() {
	let instance = useNitroApp._instance;
	if (instance) return instance;
	instance = useNitroApp._instance = createNitroApp();
	globalThis.__nitro__ = globalThis.__nitro__ || {};
	globalThis.__nitro__[APP_ID] = instance;
	return instance;
}
function useNitroHooks() {
	const nitroApp = useNitroApp();
	const hooks = nitroApp.hooks;
	if (hooks) return hooks;
	return nitroApp.hooks = new HookableCore();
}
function getRouteRules(method, pathname) {
	const m = findRouteRules(method, pathname);
	if (!m?.length) return { routeRuleMiddleware: [] };
	const routeRules = {};
	for (const layer of m) for (const rule of layer.data) {
		const currentRule = routeRules[rule.name];
		if (currentRule) {
			if (rule.options === false) {
				delete routeRules[rule.name];
				continue;
			}
			if (typeof currentRule.options === "object" && typeof rule.options === "object") currentRule.options = {
				...currentRule.options,
				...rule.options
			};
			else currentRule.options = rule.options;
			currentRule.route = rule.route;
			currentRule.params = {
				...currentRule.params,
				...layer.params
			};
		} else if (rule.options !== false) routeRules[rule.name] = {
			...rule,
			params: layer.params
		};
	}
	const middleware = [];
	const orderedRules = Object.values(routeRules).sort((a, b) => (a.handler?.order || 0) - (b.handler?.order || 0));
	for (const rule of orderedRules) {
		if (rule.options === false || !rule.handler) continue;
		middleware.push(rule.handler(rule));
	}
	return {
		routeRules,
		routeRuleMiddleware: middleware
	};
}
//#endregion
//#region node_modules/.pnpm/nitro@3.0.260603-beta_jiti@_8398397d806fd99baad7760c0ac2e047/node_modules/nitro/dist/presets/cloudflare/runtime/_module-handler.mjs
function createHandler(hooks) {
	const nitroApp = useNitroApp();
	const nitroHooks = useNitroHooks();
	return {
		async fetch(request, env, context) {
			globalThis.__env__ = env;
			augmentReq(request, {
				env,
				context
			});
			const ctxExt = {};
			const url = new URL(request.url);
			if (hooks.fetch) {
				const res = await hooks.fetch(request, env, context, url, ctxExt);
				if (res) return res;
			}
			return await nitroApp.fetch(request);
		},
		scheduled(controller, env, context) {
			globalThis.__env__ = env;
			context.waitUntil(nitroHooks.callHook("cloudflare:scheduled", {
				controller,
				env,
				context
			}) || Promise.resolve());
		},
		email(message, env, context) {
			globalThis.__env__ = env;
			context.waitUntil(nitroHooks.callHook("cloudflare:email", {
				message,
				event: message,
				env,
				context
			}) || Promise.resolve());
		},
		queue(batch, env, context) {
			globalThis.__env__ = env;
			context.waitUntil(nitroHooks.callHook("cloudflare:queue", {
				batch,
				event: batch,
				env,
				context
			}) || Promise.resolve());
		},
		tail(traces, env, context) {
			globalThis.__env__ = env;
			context.waitUntil(nitroHooks.callHook("cloudflare:tail", {
				traces,
				env,
				context
			}) || Promise.resolve());
		},
		trace(traces, env, context) {
			globalThis.__env__ = env;
			context.waitUntil(nitroHooks.callHook("cloudflare:trace", {
				traces,
				env,
				context
			}) || Promise.resolve());
		}
	};
}
function augmentReq(cfReq, ctx) {
	const req = cfReq;
	req.ip = cfReq.headers.get("cf-connecting-ip") || void 0;
	req.runtime ??= { name: "cloudflare" };
	req.runtime.cloudflare = {
		...req.runtime.cloudflare,
		...ctx
	};
	req.waitUntil = ctx.context?.waitUntil.bind(ctx.context);
}
//#endregion
//#region node_modules/.pnpm/nitro@3.0.260603-beta_jiti@_8398397d806fd99baad7760c0ac2e047/node_modules/nitro/dist/presets/cloudflare/runtime/cloudflare-module.mjs
var cloudflare_module_default = createHandler({ fetch(cfRequest, env, context, url) {
	if (env.ASSETS && isPublicAssetURL(url.pathname)) return env.ASSETS.fetch(cfRequest);
} });
//#endregion
export { cloudflare_module_default as default };
