import {
  Focus,
  Maximize,
  Minus,
  Orbit,
  Plus,
  SlidersHorizontal,
} from "lucide-react";

import { palettes, type Palette } from "./palette";
export type View = {
  palette: Palette;
  links: boolean;
  names: boolean;
  rotate: boolean;
};

export function Controls({
  count,
  resize,
  view,
  change,
  reset,
  zoom,
}: {
  count: number;
  resize: (n: number) => void;
  view: View;
  change: (view: View) => void;
  reset: () => void;
  zoom: (factor: number) => void;
}) {
  return (
    <>
      <button
        type="button"
        className="absolute top-5 right-5 tool glass text-muted-foreground hover:text-foreground"
        aria-label="Affichage"
        title="Affichage"
        popoverTarget="display"
      >
        <SlidersHorizontal />
      </button>
      <aside
        id="display"
        popover="auto"
        aria-label="Affichage"
        className="fixed inset-auto top-18 right-5 m-0 max-h-[75dvh] w-70 max-w-[90vw] overflow-auto glass bg-card p-4 text-sm text-foreground"
      >
        <div className="mb-4 flex gap-2">
          {palettes.map((option) => (
            <button
              type="button"
              className="flex-1 cursor-pointer rounded-md p-1 text-micro text-muted-foreground hover:text-foreground aria-pressed:bg-secondary aria-pressed:text-foreground"
              key={option.name}
              aria-pressed={option.name === view.palette.name}
              onClick={() => change({ ...view, palette: option })}
            >
              <span
                className="mb-1 block h-2 rounded-full"
                style={{
                  background: `linear-gradient(to right,${option.colors.map((color) => "#" + color.toString(16).padStart(6, "0")).join(",")})`,
                }}
              />
              {option.name}
            </button>
          ))}
        </div>
        <label className="flex items-center justify-between gap-2">
          Densité
          <select
            className="rounded-md border border-border bg-card p-1.5"
            value={count}
            onChange={(event) => resize(Number(event.target.value))}
          >
            <option value={200000}>Légère</option>
            <option value={500000}>Moyenne</option>
            <option value={1000000}>Maximale</option>
          </select>
        </label>
        <label className="flex justify-between py-2">
          Liens
          <input
            type="checkbox"
            checked={view.links}
            onChange={() => change({ ...view, links: !view.links })}
          />
        </label>
        <label className="flex justify-between py-2">
          Étiquettes
          <input
            type="checkbox"
            checked={view.names}
            onChange={() => change({ ...view, names: !view.names })}
          />
        </label>

        <CameraControls
          zoom={zoom}
          reset={reset}
          rotate={view.rotate}
          toggle={() => change({ ...view, rotate: !view.rotate })}
        />
      </aside>
    </>
  );
}
function CameraControls({
  zoom,
  reset,
  rotate,
  toggle,
}: {
  zoom: (factor: number) => void;
  reset: () => void;
  rotate: boolean;
  toggle: () => void;
}) {
  return (
    <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
      <button
        type="button"
        className="tool"
        title="Zoom arrière"
        aria-label="Zoom arrière"
        onClick={() => zoom(1.3)}
      >
        <Minus />
      </button>
      <button
        type="button"
        className="tool"
        title="Zoom avant"
        aria-label="Zoom avant"
        onClick={() => zoom(1 / 1.3)}
      >
        <Plus />
      </button>
      <span className="h-5 w-px bg-border" />
      <button
        type="button"
        className="tool"
        title="Recentrer"
        aria-label="Recentrer"
        onClick={reset}
      >
        <Focus />
      </button>
      <button
        type="button"
        className="tool"
        title="Rotation automatique"
        aria-label="Rotation automatique"
        aria-pressed={rotate}
        onClick={toggle}
      >
        <Orbit />
      </button>
      {document.fullscreenEnabled && (
        <button
          type="button"
          className="tool"
          title="Plein écran"
          aria-label="Plein écran"
          onClick={() =>
            void (document.fullscreenElement
              ? document.exitFullscreen()
              : document.documentElement.requestFullscreen())
          }
        >
          <Maximize />
        </button>
      )}
    </div>
  );
}
