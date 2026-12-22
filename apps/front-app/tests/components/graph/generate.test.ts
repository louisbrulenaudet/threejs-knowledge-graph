import { expect, it } from "vitest";
import {
  generateGraph,
  neighbors,
  linkCount,
} from "#/components/graph/generate";

const dataset = {
  seed: 0,
  communities: [
    { name: "A", color: "#ff0000", center: [0, 0, 0] },
    { name: "B", color: "#00ff00", center: [0, 1, 0] },
  ],
} satisfies Parameters<typeof generateGraph>[0]["dataset"];

it("keeps the same nodes and valid links when switching detail levels", () => {
  const small = generateGraph({ dataset, count: 20_000 });
  const full = generateGraph({ dataset, count: 1_000_000 });
  expect(full.positions.length).toBe(3_000_000);
  expect(full.edges.length).toBe(2_499_998);
  expect(full.edges.slice(0, 2 * linkCount(20_000))).toEqual(small.edges);
  expect(full.positions.slice(0, 60_000)).toEqual(small.positions);
  expect(
    full.edges.every((id, i) => i % 2 === 0 || id < (full.edges[i - 1] ?? 0)),
  ).toBe(true);
  expect(neighbors(full.edges, 999_999)).toHaveLength(2);
});

it("follows links in both directions", () => {
  expect(neighbors(new Uint32Array([1, 0, 2, 1, 3, 0]), 1)).toEqual([0, 2]);
});
