import type { GraphResponse } from "@repo/dtos-common/api";

export const sizeScale = 15;

export type GraphRequest = { dataset: GraphResponse; count: number };

export function linkCount(count: number) {
  return count - 1 + Math.floor(count / 4);
}

const tiers = [
  { limit: 1, spread: 34, size: 8 },
  { limit: 38, spread: 13, size: 3.8 },
  { limit: 900, spread: 6, size: 1.9 },
  { limit: 6000, spread: 3, size: 1 },
] as const;

export function generateGraph({ dataset, count }: GraphRequest) {
  let state = dataset.seed;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const noise = () => random() + random() + random() + random() - 2;
  const positions = new Float32Array(count * 3);
  const sizes = new Uint8Array(count);
  let maxRadiusSquared = 0;
  const edges = new Uint32Array(2 * linkCount(count));
  const groups = dataset.communities.length;
  let cursor = 0;
  function link(from: number, to: number) {
    edges[cursor++] = from;
    edges[cursor++] = to;
  }
  // Interleave communities so every prefix represents the entire network.
  for (let id = 0; id < count; id++) {
    const group = id % groups;
    const rank = Math.floor(id / groups);
    const offset = id * 3;
    if (rank === 0) {
      const community = dataset.communities[group];
      if (!community) {
        throw new Error("Missing community");
      }
      positions.set(community.center, offset);
      sizes[id] = 16 * sizeScale;
      if (id > 0) {
        link(id, id - 1);
      }
    } else {
      const tier = tiers[rank < 38 ? 0 : rank < 900 ? 1 : rank < 6000 ? 2 : 3];
      const parent = group + groups * Math.floor(random() * tier.limit);
      const spread = tier.spread * (0.45 + random() ** 2 * 1.45);
      for (let axis = 0; axis < 3; axis++) {
        positions[offset + axis] =
          (positions[parent * 3 + axis] ?? 0) + spread * noise();
      }
      sizes[id] = Math.round(sizeScale * tier.size * (0.5 + random()));
      link(id, parent);
    }
    const x = positions[offset] ?? 0;
    const y = positions[offset + 1] ?? 0;
    const z = positions[offset + 2] ?? 0;
    maxRadiusSquared = Math.max(maxRadiusSquared, x * x + y * y + z * z);
    if (id % 4 === 3) {
      // Sparse cross-community bridges sit over the local tree.
      const target =
        rank > 1 && random() > 0.025
          ? group + groups * Math.floor(random() * rank)
          : Math.floor(random() * Math.min(id - 1, groups * 38));
      link(id, target === edges[cursor - 1] ? id - 1 : target);
    }
  }
  return { positions, sizes, edges, radius: Math.sqrt(maxRadiusSquared) };
}
// ceiling: one scan per selection. Index neighbors when the dataset grows beyond one million nodes.
export function neighbors(edges: Uint32Array, id: number) {
  const result: number[] = [];
  for (let i = 0; i < edges.length; i++) {
    if (edges[i] === id) {
      const other = edges[i ^ 1];
      if (other !== undefined) {
        result.push(other);
      }
    }
  }
  return result;
}

export type GraphData = ReturnType<typeof generateGraph>;
