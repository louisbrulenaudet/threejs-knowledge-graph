import {
  type BufferGeometry,
  Matrix4,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { sizeScale, type GraphData } from "./generate";
import { createHighlight, createNetwork } from "./network";
import { stops, type Palette } from "./palette";

export function pickNode(
  data: GraphData,
  projection: Matrix4,
  count: number,
  width: number,
  height: number,
  x: number,
  y: number,
) {
  const m = projection.elements;
  const { positions, sizes } = data;
  const dx = width / 2 - x;
  const dy = height / 2 - y;
  let best = 100;
  let hit = -1;
  // Compare in clip space so distant candidates need neither depth nor perspective division.
  for (let id = 0; id < count; id++) {
    const offset = id * 3;
    const a = positions[offset] ?? 0;
    const b = positions[offset + 1] ?? 0;
    const c = positions[offset + 2] ?? 0;
    const w = m[3] * a + m[7] * b + m[11] * c + m[15];
    if (w <= 0) {
      continue;
    }
    const px = (m[0] * a + m[4] * b + m[8] * c + m[12]) * width * 0.5 + dx * w;
    const weight = Math.max(1, (sizes[id] ?? 0) / sizeScale) * w * w;
    if (px * px >= best * weight) {
      continue;
    }
    const py = dy * w - (m[1] * a + m[5] * b + m[9] * c + m[13]) * height * 0.5;
    const score = (px * px + py * py) / weight;
    if (score >= best) {
      continue;
    }
    const depth = m[2] * a + m[6] * b + m[10] * c + m[14];
    if (Math.abs(depth) <= w) {
      best = score;
      hit = id;
    }
  }
  return hit;
}

function bindPicking(
  canvas: HTMLCanvasElement,
  camera: PerspectiveCamera,
  data: GraphData,
  geometry: BufferGeometry,
  onPick: (id: number) => void,
) {
  const projection = new Matrix4();
  let startX = 0;
  let startY = 0;
  function down(event: PointerEvent) {
    startX = event.clientX;
    startY = event.clientY;
  }
  function pick(event: MouseEvent) {
    if (Math.hypot(event.clientX - startX, event.clientY - startY) > 4) {
      return;
    }
    const { width, height, left, top } = canvas.getBoundingClientRect();
    projection.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    const count = Math.min(data.sizes.length, geometry.drawRange.count);
    onPick(
      pickNode(
        data,
        projection,
        count,
        width,
        height,
        event.clientX - left,
        event.clientY - top,
      ),
    );
  }
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("click", pick);

  return () => {
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("click", pick);
  };
}

function fitCanvas(
  renderer: WebGLRenderer,
  controls: OrbitControls,
  camera: PerspectiveCamera,
  view: { home: number; scale: { value: number } },
  requestFrame: () => void,
) {
  const canvas = renderer.domElement;
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const previous = view.home;
    view.home =
      camera.up.x === 0
        ? Math.max(302, 405 / camera.aspect)
        : Math.max(480, 270 / camera.aspect);
    if (!previous) {
      camera.position.set(0, 0, view.home);
    } else if (Math.abs(controls.getDistance() - previous) < 1) {
      camera.position
        .sub(controls.target)
        .setLength(view.home)
        .add(controls.target);
    }
    view.scale.value = Math.min(devicePixelRatio, 1.75);
    renderer.setPixelRatio(view.scale.value);
    renderer.setSize(w, h, false);
    requestFrame();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return observer;
}

function placeLabels(
  camera: PerspectiveCamera,
  canvas: HTMLCanvasElement,
  data: GraphData,
  labels: HTMLElement[],
  marker: HTMLElement,
  selected: number,
) {
  const vector = new Vector3();
  const showLabels = !labels[0]?.parentElement?.hidden;
  marker.hidden = selected < 0;
  if (!showLabels && selected < 0) {
    return;
  }
  const { clientWidth: width, clientHeight: height } = canvas;
  const placed: { x: number; y: number }[] = [];
  function project(label: HTMLElement, id: number) {
    vector.fromArray(data.positions, id * 3).project(camera);
    const x = ((vector.x + 1) * width) / 2;
    const y = ((1 - vector.y) * height) / 2;
    const hidden =
      vector.z > 1 ||
      vector.z < -1 ||
      Math.abs(vector.x) > 1 ||
      Math.abs(vector.y) > 1;
    label.hidden =
      hidden ||
      (label !== marker &&
        (x < 54 ||
          x > width - 54 ||
          y < 115 ||
          y > height - 36 ||
          placed.some(
            (point) =>
              Math.abs(point.x - x) < 125 && Math.abs(point.y - y) < 36,
          )));
    if (!label.hidden) {
      placed.push({ x, y });
      label.style.transform = `translate3d(${x}px,${y}px,0)`;
    }
  }

  if (showLabels) {
    for (const [id, label] of labels.entries()) {
      project(label, id);
    }
  }
  if (selected >= 0) {
    project(marker, selected);
  }
}

function cameraFlight(controls: OrbitControls, camera: PerspectiveCamera) {
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  controls.minDistance = 2;
  controls.maxDistance = 2000;
  controls.zoomToCursor = true;
  controls.autoRotateSpeed = 0.45;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const destination = new Vector3();
  const eye = new Vector3();
  let flying = false;
  function stop() {
    flying = false;
  }
  controls.addEventListener("start", stop);
  return {
    zoom(factor: number) {
      stop();
      camera.position
        .sub(controls.target)
        .multiplyScalar(factor)
        .add(controls.target);
    },
    reset(home: number) {
      destination.set(0, 0, 0);
      eye.set(0, 0, home);
      flying = true;
    },
    move(positions: Float32Array, id: number, distance: number) {
      destination.fromArray(positions, id * 3);
      eye
        .subVectors(camera.position, controls.target)
        .setLength(distance)
        .add(destination);
      flying = true;
    },
    update(delta: number) {
      if (!flying) {
        return false;
      }
      const t = reduced.matches ? 1 : 1 - Math.exp(-delta * 9);
      controls.target.lerp(destination, t);
      camera.position.lerp(eye, t);
      flying =
        camera.position.distanceToSquared(eye) > 0.001 ||
        controls.target.distanceToSquared(destination) > 0.001;
      return flying;
    },
  };
}

export function createScene(
  canvas: HTMLCanvasElement,
  data: GraphData,
  labels: HTMLElement[],
  marker: HTMLElement,
  onPick: (id: number) => void,
) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(43, 1, 0.1, 3000);
  if (canvas.clientWidth < canvas.clientHeight) {
    camera.up.set(1, 0, 0);
  }
  const controls = new OrbitControls(camera, canvas);
  controls.listenToKeyEvents(canvas);
  const { points, links, scale, setDetail, palette } = createNetwork(data);
  const highlight = createHighlight(data.positions);
  links.add(highlight.lines);
  scene.add(links, points);
  const flight = cameraFlight(controls, camera);
  let rotate = false;
  let selected = -1;
  let frame = 0;
  let last = 0;
  let changedExternally = false;
  const view = { home: 0, scale };
  function requestFrame() {
    if (!frame) {
      frame = requestAnimationFrame(draw);
    }
  }
  function draw(time: number) {
    const delta = last ? Math.min((time - last) / 1000, 0.05) : 0;
    last = time;
    const flying = flight.update(delta);
    controls.autoRotate = rotate && !flying;
    const changed = controls.update(delta);
    const moving =
      flying || changed || controls.autoRotate || changedExternally;
    changedExternally = false;
    setDetail(moving, delta);
    renderer.render(scene, camera);
    placeLabels(camera, canvas, data, labels, marker, selected);
    frame = 0;
    if (moving) {
      requestFrame();
    } else {
      last = 0;
    }
  }
  const observer = fitCanvas(renderer, controls, camera, view, requestFrame);
  canvas.addEventListener("webglcontextrestored", requestFrame);
  controls.addEventListener("change", () => {
    changedExternally = true;
    requestFrame();
  });

  const unbind = bindPicking(canvas, camera, data, points.geometry, onPick);
  return {
    configure(showLinks: boolean, autoRotate: boolean, colors: Palette) {
      palette.value = stops(colors);
      links.visible = showLinks;
      rotate = autoRotate;
      requestFrame();
    },
    zoom(factor: number) {
      flight.zoom(factor);
      requestFrame();
    },
    focus(id: number, adjacent: number[] = []) {
      highlight.update(id, adjacent);
      selected = id;
      if (id < 0) {
        flight.reset(view.home);
      } else {
        flight.move(data.positions, id, id < labels.length ? 105 : 36);
      }
      requestFrame();
    },
    clear() {
      highlight.update(-1, []);
      selected = -1;
      requestFrame();
    },
    dispose() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextrestored", requestFrame);
      observer.disconnect();
      controls.dispose();
      unbind();
      for (const mesh of [points, links]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      highlight.dispose();
      renderer.dispose();
    },
  };
}
