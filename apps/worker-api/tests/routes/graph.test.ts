import { GraphResponseSchema } from "@repo/dtos-common/api";
import { env, exports } from "cloudflare:workers";
import { expect, it } from "vitest";
import app from "../../src/index";

it("serves a reproducible graph with distinct community names", async () => {
  const response = await exports.default.fetch(
    new Request("http://example.com/api/v1/graph"),
  );
  expect(response.status).toBe(200);
  const dataset = GraphResponseSchema.parse(await response.json());
  expect(new Set(dataset.communities.map((group) => group.name)).size).toBe(
    dataset.communities.length,
  );
  expect(await (await app.request("/api/v1/graph", {}, env)).json()).toEqual(
    dataset,
  );
});
