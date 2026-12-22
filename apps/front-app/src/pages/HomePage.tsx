import { useQuery } from "@tanstack/react-query";
import { Explorer } from "#/components/graph/Explorer";
import { graphQueryOptions } from "#/services/worker-api/graph-query-options";

export function HomePage() {
  const query = useQuery(graphQueryOptions);
  return (
    <div className="relative h-dvh overflow-hidden bg-background atlas text-foreground">
      {query.data ? (
        <Explorer dataset={query.data} />
      ) : (
        <div className="grid h-full place-items-center text-sm">
          {query.isError ? (
            <div role="alert">
              Chargement impossible.{" "}
              <button
                className="cursor-pointer underline"
                type="button"
                onClick={() => void query.refetch()}
              >
                Réessayer
              </button>
            </div>
          ) : (
            <p role="status">Chargement du graphe…</p>
          )}
        </div>
      )}
    </div>
  );
}
