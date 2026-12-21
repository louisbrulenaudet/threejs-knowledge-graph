import { useMemo, useEffect, useState, useRef } from "react";
import type { View } from "./Controls";
import { neighbors, type GraphData, type GraphRequest } from "./generate";
import { createScene } from "./scene";

export function useGraph(
  { dataset, count }: GraphRequest,
  { links, rotate, palette, names }: View,
) {
  const [edges, setEdges] = useState<Uint32Array | null>(null);
  const [error, setError] = useState("");
  const [selection, select] = useState({ id: -1 });
  const adjacent = useMemo(
    () => (edges && selection.id >= 0 ? neighbors(edges, selection.id) : []),
    [edges, selection.id],
  );
  function setSelected(id: number) {
    select({ id });
  }
  const canvas = useRef<HTMLCanvasElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof createScene> | null>(null);
  useEffect(() => {
    const worker = new Worker(new URL("./layout-worker.ts", import.meta.url), {
      type: "module",
    });
    function ready({ data }: MessageEvent<GraphData>) {
      worker.terminate();
      if (!canvas.current || !labels.current || !marker.current) {
        return;
      }
      try {
        scene.current = createScene(
          canvas.current,
          data,
          [...labels.current.querySelectorAll("button")],
          marker.current,
          setSelected,
        );
        setEdges(data.edges);
      } catch {
        setError("Rendu indisponible. Vérifiez que WebGL 2 est activé.");
      }
    }
    function failed() {
      setError("La génération du graphe a échoué.");
    }
    worker.addEventListener("message", ready);
    worker.addEventListener("error", failed);
    worker.postMessage({ dataset, count } satisfies GraphRequest, []);
    return () => {
      worker.removeEventListener("message", ready);
      worker.removeEventListener("error", failed);
      worker.terminate();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [dataset, count]);
  useEffect(() => {
    scene.current?.configure(links, rotate, palette);
  }, [links, rotate, palette, names, edges]);
  useEffect(() => {
    if (selection.id < 0) {
      scene.current?.clear();
    } else {
      scene.current?.focus(selection.id, adjacent);
    }
  }, [selection, adjacent]);

  function clear() {
    setEdges(null);
    setError("");
    setSelected(-1);
  }
  return {
    canvas,
    marker,
    labels,
    scene,
    error,
    edges,
    selected: selection.id,
    adjacent,
    setSelected,
    clear,
  };
}
