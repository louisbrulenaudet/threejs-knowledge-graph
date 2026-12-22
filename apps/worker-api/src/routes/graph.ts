import type { GraphResponse } from "@repo/dtos-common/api";
import { Hono } from "hono";
import type { AppEnv } from "../app-env";

const graph = new Hono<AppEnv>();

const dataset: GraphResponse = {
  seed: 94231,
  communities: [
    { name: "Informatique", color: "#549dff", center: [-87, 30, -14] },
    { name: "Mathématiques", color: "#a682ff", center: [-23, 58, 12] },
    { name: "Physique", color: "#fa85cb", center: [55, 39, -25] },
    { name: "Astronomie", color: "#ff7759", center: [99, -4, 9] },
    { name: "Chimie", color: "#ffb84c", center: [42, -53, 4] },
    { name: "Biologie", color: "#54e4ac", center: [-54, -44, -10] },
    { name: "Neurosciences", color: "#4bd9ff", center: [-6, -6, 30] },
  ],
};

graph.get("/", (c) => c.json(dataset));
export default graph;
