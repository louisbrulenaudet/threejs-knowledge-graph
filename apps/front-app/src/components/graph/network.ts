import {
  CustomBlending,
  OneFactor,
  OneMinusSrcColorFactor,
  BufferAttribute,
  BufferGeometry,
  LineBasicMaterial,
  LineSegments,
  PointsMaterial,
  Points,
  ShaderMaterial,
  Sphere,
} from "three";
import { linkCount, sizeScale, type GraphData } from "./generate";
import { palettes, stops } from "./palette";

export function createHighlight(positions: Float32Array) {
  const lines = new LineSegments(
    new BufferGeometry(),
    new LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
      depthTest: false,
    }),
  );
  const dots = new Points(
    lines.geometry,
    new PointsMaterial({
      color: 0xffffff,
      size: 4,
      sizeAttenuation: false,
      depthTest: false,
      transparent: true,
    }),
  );
  lines.renderOrder = 1;
  dots.renderOrder = 2;
  lines.add(dots);
  lines.visible = false;
  function update(id: number, adjacent: number[]) {
    lines.visible = id >= 0;
    if (!lines.visible) {
      return;
    }
    const vertices = new Float32Array(adjacent.length * 6);
    for (const [index, other] of adjacent.entries()) {
      vertices.set(positions.subarray(id * 3, id * 3 + 3), index * 6);
      vertices.set(positions.subarray(other * 3, other * 3 + 3), index * 6 + 3);
    }
    lines.geometry.dispose();
    lines.geometry = new BufferGeometry();
    lines.geometry.setAttribute("position", new BufferAttribute(vertices, 3));
    dots.geometry = lines.geometry;
  }
  return {
    lines,
    update,
    dispose() {
      lines.geometry.dispose();
      lines.material.dispose();
      dots.material.dispose();
    },
  };
}

export function createNetwork(data: GraphData) {
  const position = new BufferAttribute(data.positions, 3);
  const bounds = new Sphere(undefined, data.radius);
  const palette = { value: stops(palettes[0]) };
  const size = new BufferAttribute(data.sizes, 1);
  const pointGeometry = new BufferGeometry();
  const lineGeometry = new BufferGeometry();
  for (const geometry of [pointGeometry, lineGeometry]) {
    geometry.setAttribute("position", position);
    geometry.boundingSphere = bounds;
    geometry.setAttribute("packedSize", size);
  }
  lineGeometry.setIndex(new BufferAttribute(data.edges, 1));
  const scale = { value: 1 };
  const density = { value: 1 };
  // Screen blending preserves color in dense regions where addition clips to white.
  const shared = {
    transparent: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcColorFactor,
    depthWrite: false,
    depthTest: false,
    uniforms: { scale, density, palette },
    vertexShader: `
    uniform vec3 palette[3];
    attribute float packedSize;
    uniform float scale;
    varying vec3 vColor;
    varying float power;
    void main(){
     float radius=packedSize/${sizeScale}.0;
     vec4 view=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*view;
     float zoom=clamp(280./-view.z,0.3,5.);
     gl_PointSize=max(1.,radius*scale*sqrt(zoom)*1.3);
     float t=clamp(position.x*.01,-1.,1.);
     vColor=mix(palette[1],t<0.?palette[0]:palette[2],abs(t));
     power=clamp(radius*.235,.075,1.)*min(zoom,1.8);
    }`,
  };
  const points = new Points(
    pointGeometry,
    new ShaderMaterial({
      ...shared,
      fragmentShader: `
   varying vec3 vColor;
   varying float power;
   uniform float density;
   void main(){
    float d=length(gl_PointCoord-.5)*2.;
    float core=1.-smoothstep(.15,.55,d);
    float halo=pow(max(0.,1.-d),2.);
    float alpha=min(1.,(core+halo*.65)*power*density);
    gl_FragColor=vec4(mix(vColor,vec3(1.),.32*core*power)*alpha,alpha);
   }`,
    }),
  );
  const links = new LineSegments(
    lineGeometry,
    new ShaderMaterial({
      ...shared,
      fragmentShader: `
   varying vec3 vColor;
   varying float power;
   uniform float density;
   void main(){
    float alpha=min(.22,.12*power*power*power*density);
    gl_FragColor=vec4(vColor*alpha,alpha);
   }
 `,
    }),
  );
  const count = data.sizes.length;
  const visibleCount = adaptiveDetail(count);
  function setDetail(moving: boolean, delta: number) {
    const visible = visibleCount(moving, delta);
    points.geometry.setDrawRange(0, visible);
    links.geometry.setDrawRange(0, 2 * linkCount(visible));
    density.value = (200_000 / visible) ** 0.32;
  }
  return { points, links, scale, setDetail, palette };
}

function adaptiveDetail(count: number) {
  let budget = Math.min(count, 200_000);
  let samples = 0;
  let elapsed = 0;
  let fastWindows = 0;
  return function visibleCount(moving: boolean, delta: number) {
    if (!moving) {
      samples = 0;
      elapsed = 0;
      fastWindows = 0;
    } else if (delta > 0) {
      elapsed += delta;
      samples++;
      if (samples === 8) {
        const average = elapsed / samples;
        fastWindows = average < 0.018 ? fastWindows + 1 : 0;
        if (average > 0.022) {
          budget = Math.max(60_000, Math.floor(budget * 0.6));
        } else if (fastWindows === 12) {
          budget = Math.min(200_000, Math.round(budget * 1.15));
          fastWindows = 0;
        }
        samples = 0;
        elapsed = 0;
      }
    }
    return moving ? Math.min(count, budget) : count;
  };
}
