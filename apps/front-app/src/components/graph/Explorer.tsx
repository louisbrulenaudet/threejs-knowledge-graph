import type { GraphResponse } from "@repo/dtos-common/api";
import { X } from "lucide-react";
import { useEffect, useState, type Ref } from "react";
import { Controls, type View } from "./Controls";
import { accent, palettes } from "./palette";
import { useGraph } from "./use-graph";

function Labels({
  communities,
  ref,
  visible,
  select,
}: {
  communities: GraphResponse["communities"];
  ref: Ref<HTMLDivElement>;
  visible: boolean;
  select: (id: number) => void;
}) {
  return (
    <div
      ref={ref}
      className="pointer-events-none absolute inset-0"
      hidden={!visible}
    >
      {communities.map(({ name, color }, id) => (
        <button
          type="button"
          key={name}
          onClick={() => select(id)}
          className="pointer-events-auto absolute top-0 left-0 -translate-x-1/2 translate-y-[-155%] cursor-pointer rounded-lg border border-border bg-background/80 px-2.5 py-1 text-caption font-medium shadow-md backdrop-blur-sm hover:border-primary"
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <span
              style={{
                backgroundColor: color,
                boxShadow: `0 0 9px ${color}`,
              }}
              className="size-2 rounded-full"
            />
            {name}
          </span>
        </button>
      ))}
    </div>
  );
}

function Details({
  selected,
  adjacent,
  communities,
  select,
}: {
  selected: number;
  adjacent: number[];
  communities: GraphResponse["communities"];
  select: (id: number) => void;
}) {
  const group = communities[selected % communities.length];
  return (
    <aside className="absolute top-5 left-5 w-60 glass p-4">
      <div className="flex items-center justify-between">
        <strong className="flex items-center gap-2">
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: group?.color }}
          />
          {group?.name}
        </strong>
        <button
          className="tool"
          aria-label="Fermer"
          type="button"
          onClick={() => select(-1)}
        >
          <X />
        </button>
      </div>
      <p className="text-sm">Nœud #{selected + 1}</p>
      <div className="mt-3 max-h-[20dvh] overflow-auto border-t border-border pt-2">
        {adjacent.map((id) => (
          <button
            type="button"
            key={id}
            onClick={() => select(id)}
            className="flex w-full cursor-pointer items-center justify-between rounded-md p-1.5 text-caption hover:bg-secondary"
          >
            <span>#{id + 1}</span>
            <span className="text-muted-foreground">
              {communities[id % communities.length]?.name}
            </span>
          </button>
        ))}
      </div>
    </aside>
  );
}

export function Explorer({ dataset }: { dataset: GraphResponse }) {
  const [count, setCount] = useState(200_000);
  const [view, setView] = useState<View>({
    palette: palettes[0],
    links: true,
    names: false,
    rotate: false,
  });
  const communities = dataset.communities.map((group) => ({
    ...group,
    color: accent(view.palette, group.center[0]),
  }));
  const { names } = view;
  const graph = useGraph({ dataset, count }, view);
  const { edges, error, selected, setSelected } = graph;
  const { canvas, marker, labels } = graph;
  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelected(-1);
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [setSelected]);
  function reset() {
    setSelected(-1);
    setView({ ...view, rotate: false });
    graph.scene.current?.focus(-1);
  }
  return (
    <>
      <canvas
        className="absolute inset-0 size-full cursor-grab mask-y-from-75% mask-y-to-100% active:cursor-grabbing"
        tabIndex={0}
        ref={canvas}
        aria-label="Graphe de connaissances en trois dimensions"
      />
      <Labels
        ref={labels}
        visible={names && !!edges}
        communities={communities}
        select={setSelected}
      />
      <div
        ref={marker}
        hidden
        className="pointer-events-none absolute top-0 left-0 size-8 -translate-1/2 rounded-full border border-foreground"
      />
      {!edges && (
        <p
          className="absolute inset-0 grid place-items-center text-sm"
          role="status"
        >
          {error || "Construction du graphe…"}
        </p>
      )}

      <Controls
        reset={reset}
        zoom={(factor) => graph.scene.current?.zoom(factor)}
        count={count}
        view={view}
        change={setView}
        resize={(n) => {
          if (n !== count) {
            graph.clear();
            setCount(n);
          }
        }}
      />
      {edges && selected >= 0 && (
        <Details
          key={selected}
          selected={selected}
          adjacent={graph.adjacent}
          communities={communities}
          select={setSelected}
        />
      )}
    </>
  );
}
