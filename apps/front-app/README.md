# front-app

React 19 SPA built with Vite, Tailwind CSS v4, and TanStack Router/Query, deployed as static assets with SPA routing on Cloudflare Workers. It talks to [`worker-api`](../worker-api/README.md) over HTTP only - never through service bindings.

## Run it

```sh
pnpm turbo run dev --filter=front-app   # Vite on http://localhost:5174, plus the gateway on :8700
```

Run commands from the repository root, or with `pnpm -w` from this directory: raw package scripts bypass Turbo's dependency graph. Build, preview, deploy, test, and bundle-analysis commands are listed in [AGENTS.md](AGENTS.md).

## Exploring the graph

Open `/` in a WebGL 2 browser. Drag to orbit, right-drag to pan and scroll to zoom. Touch supports one-finger orbit and two-finger pan and pinch. Select a point to inspect its direct neighbors. The top-right **Affichage** button opens camera controls, color palettes, labels, links and density presets. **Légère**, **Moyenne** and **Maximale** generate 200,000, 500,000 and 1,000,000 nodes respectively.

## Data and rendering

TanStack Query loads `GET /api/v1/graph` through `graph-query-options.ts`. The client validates the seed, community names, colors and centers with `GraphResponseSchema`. Change the fixture in `apps/worker-api/src/routes/graph.ts` to reproduce a different network.

In [the graph component](src/components/graph/), `layout-worker.ts` transfers positions, packed sizes and pairs of zero-based node indices to the main thread. The arrays total about 23 MB at one million nodes before GPU copies. The [points](https://threejs.org/docs/pages/Points.html) and [line segments](https://threejs.org/docs/pages/LineSegments.html) share vertex attributes. The renderer draws on demand and adds a separate highlight for selected links.

The vertex shader maps the original X coordinate to three color stops. Switching palettes updates uniforms without rebuilding the network. The gradient stays attached to the nodes when the camera rotates. Community labels sample their center on that gradient. The API still supplies its original community colors for other clients.

During motion the renderer starts with at most 200,000 nodes. The renderer averages frame times over eight frames. An average above 22 ms reduces the budget down to 60,000 nodes. After twelve consecutive averages below 18 ms, the budget grows by 15% up to 200,000. The full graph returns when the camera stops. To verify the transition, inspect WebGL draw calls during rotation and after stopping. At maximum density the final frame draws 1,000,000 points and 2,499,998 line indices.

For real data, replace the generator and its metadata source together. The current generator interleaves communities by node index, puts community centers first and points each edge back to an earlier node. The UI uses that ordering for labels and neighbor details. [Draw ranges](https://threejs.org/docs/pages/BufferGeometry.html#setDrawRange) rely on each prefix containing all endpoints of its links. Adapt `linkCount` and the community lookup if the source has a different ordering.

## Environment

`VITE_API_BASE_URL` is the gateway origin. Left unset in development it defaults to `http://localhost:8700` (`src/config/env.ts`).

| Goal                      | File                                                                           |
| ------------------------- | ------------------------------------------------------------------------------ |
| Local dev overrides       | Copy [`.env.example`](.env.example) to `.env`                                  |
| Production build / deploy | Copy [`.env.production.example`](.env.production.example) to `.env.production` |

The agent sandbox cannot read the `.env*` files here, and the Cloudflare Vite plugin aborts on an env file it cannot read, so the sandbox sets `SKIP_ENV_FILES=1` and `vite.config.ts` skips them: sandboxed dev runs on the `src/config/env.ts` defaults. Vite loads `.env.production` only for a production build (`cf build`), never under `cf dev`, so a deploy origin does not change dev defaults. `VITE_*` values are inlined into the public bundle at build time: changing one means rebuilding and redeploying, and none may hold a secret.

A production build fails without `VITE_API_BASE_URL`, because it also generates `_headers` in the client output (`.cloudflare/output/v1/workers/default/assets/`) - cache and security headers whose CSP `connect-src` names the API origin, plus the Sentry ingest origin when `VITE_SENTRY_DSN` is set. `pnpm run ci` supplies a non-deployed validation origin, so a clean clone runs the full gate without production values.

Agent and contributor detail: [AGENTS.md](AGENTS.md).
