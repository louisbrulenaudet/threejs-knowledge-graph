import { GraphResponseSchema } from "@repo/dtos-common/api";
import { apiBaseUrl } from "#/config/env";
import { fetchJsonWithSchema } from "#/utils/fetch-api";

export async function getGraph(signal: AbortSignal) {
  const { data } = await fetchJsonWithSchema(
    `${apiBaseUrl}/api/v1/graph`,
    GraphResponseSchema,
    { signal },
  );
  return data;
}
