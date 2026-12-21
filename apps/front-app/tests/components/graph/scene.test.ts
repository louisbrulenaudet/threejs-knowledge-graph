import { Matrix4, PerspectiveCamera } from "three";
import { expect, it } from "vitest";
import { sizeScale } from "#/components/graph/generate";
import { createNetwork } from "#/components/graph/network";
import { pickNode } from "#/components/graph/scene";

it("picks the nearest visible node under the pointer after panning", () => {
  const camera = new PerspectiveCamera(90, 2, 1, 100);
  camera.position.set(1, 2, 5);
  camera.updateMatrixWorld();
  const projection = new Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  const data = {
    positions: new Float32Array([
      1, 2, 6, 1, 2, 4.5, 1, 2, -200, 1, 2, 0, 3.5, 4.5, 0,
    ]),
    sizes: new Uint8Array(5).fill(sizeScale),
    edges: new Uint32Array(0),
    radius: 201,
  };
  expect(pickNode(data, projection, 5, 800, 400, 400, 200)).toBe(3);
  expect(pickNode(data, projection, 5, 800, 400, 500, 100)).toBe(4);
  expect(pickNode(data, projection, 4, 800, 400, 500, 100)).toBe(-1);
  expect(pickNode(data, projection, 3, 800, 400, 400, 200)).toBe(-1);
});

it("recovers detail after a slowdown and renders the whole network once idle", () => {
  const { points, links, setDetail } = createNetwork({
    positions: new Float32Array(900_000),
    sizes: new Uint8Array(300_000),
    edges: new Uint32Array(749_998),
    radius: 1,
  });
  for (let i = 0; i < 8; i++) {
    setDetail(true, i % 2 === 0 ? 0.016 : 0.034);
  }
  const reduced = points.geometry.drawRange.count;
  expect(reduced).toBeLessThan(200_000);
  for (let i = 0; i < 96; i++) {
    setDetail(true, 0.016);
  }
  expect(points.geometry.drawRange.count).toBeGreaterThan(reduced);
  setDetail(false, 0.05);
  expect(points.geometry.drawRange.count).toBe(300_000);
  expect(links.geometry.drawRange.count).toBe(749_998);
});
