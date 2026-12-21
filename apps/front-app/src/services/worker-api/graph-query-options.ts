import { queryOptions } from "@tanstack/react-query";
import { getGraph } from "./graph";

export const graphQueryOptions = queryOptions({
  queryKey: ["worker-api", "graph"],
  queryFn: ({ signal }) => getGraph(signal),
  staleTime: "static",
});
