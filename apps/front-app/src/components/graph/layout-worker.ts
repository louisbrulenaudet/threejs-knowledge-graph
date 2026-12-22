import { generateGraph, type GraphRequest } from "./generate";

self.addEventListener("message", ({ data }: MessageEvent<GraphRequest>) => {
  const graph = generateGraph(data);
  self.postMessage(graph, {
    transfer: [graph.positions.buffer, graph.sizes.buffer, graph.edges.buffer],
  });
});
