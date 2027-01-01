import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { MAP_W } from "./level";

function studio() {
  const scene = new T.Scene();
  const key = new T.DirectionalLight(0xffe6c9, 2);
  key.position.set(-3, 5, 4);
  scene.add(key, new T.HemisphereLight(0xfffaff, 0xe9d6bd, 1.7));
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
  const canvas = renderer.domElement;
  const camera = new T.PerspectiveCamera(38, 1, 0.01, 30);
  let disposed = false;
  function dispose() {
    disposed = true;
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        for (const m of [o.material].flat()) {
          for (const v of Object.values(m))
            if (v instanceof T.Texture) v.dispose();
          m.dispose();
        }
      }
    });
    renderer.dispose();
    canvas.remove();
  }
  async function load() {
    const { scene: model } = await new GLTFLoader().loadAsync(
      "/Airsoft-Avatar-v5.glb",
    );
    scene.add(model);
    if (disposed) {
      dispose();
      return;
    }
    return model;
  }
  return { scene, renderer, canvas, camera, dispose, load };
}

export function viewAvatar(
  host: HTMLElement,
  ready: () => void,
  fail: () => void,
) {
  const { scene, renderer, canvas, camera, dispose, load } = studio();
  host.append(canvas);
  canvas.setAttribute("aria-hidden", "true");
  camera.position.set(0, 1, 3.2);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0.89, 0);
  controls.enablePan = false;
  controls.minDistance = 1.1;
  controls.maxDistance = 5;
  controls.update();
  const render = () => renderer.render(scene, camera);
  controls.addEventListener("change", render);
  const observer = new ResizeObserver(() => {
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(host.clientWidth, host.clientHeight);
    render();
  });
  observer.observe(host);
  void load()
    .then((model) => {
      if (model) {
        render();
        ready();
      }
    })
    .catch(fail);
  return {
    move: (angle: number, zoom: number) => {
      camera.position
        .sub(controls.target)
        .applyAxisAngle(new T.Vector3(0, 1, 0), angle)
        .multiplyScalar(zoom)
        .add(controls.target);
      controls.update();
    },
    destroy: () => {
      observer.disconnect();
      controls.dispose();
      dispose();
    },
  };
}

export function exhibit(
  surface: HTMLCanvasElement,
  map: Uint8Array,
  visible: (x: number, y: number) => void,
) {
  const { scene, renderer, canvas, camera, dispose, load } = studio();
  canvas.className = "absolute inset-0 pointer-events-none";
  canvas.setAttribute("aria-hidden", "true");
  const x = 12.78,
    z = 12.65;
  const stand = new T.Group();
  stand.position.set(x, 0, z);
  stand.rotation.y = -0.26;
  scene.add(stand);
  function disc(radius: number, height: number, y: number, color: number) {
    const mesh = new T.Mesh(
      new T.CylinderGeometry(radius, radius, height, 48),
      new T.MeshStandardMaterial({ color }),
    );
    mesh.position.y = y;
    stand.add(mesh);
  }
  disc(0.34, 0.105, 0.0525, 0x333330);
  disc(0.345, 0.01, 0.11, 0xd38b52);
  const label = document.createElement("canvas");
  label.width = 768;
  label.height = 112;
  const ctx = label.getContext("2d")!;
  ctx.fillStyle = "#252524";
  ctx.fillRect(0, 0, 768, 112);
  ctx.fillStyle = "#fff4da";
  ctx.font = "bold 76px monospace";
  ctx.textAlign = "center";
  ctx.fillText("AIRSOFT  /  05", 384, 83);
  const texture = new T.CanvasTexture(label);
  texture.colorSpace = T.SRGBColorSpace;
  const plaque = new T.Mesh(
    new T.PlaneGeometry(0.56, 0.082),
    new T.MeshBasicMaterial({ map: texture }),
  );
  plaque.position.set(0, 0.057, 0.345);
  stand.add(plaque);
  // Invisible walls write depth before the exhibit so corners hide it.
  const walls = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ colorWrite: false }),
    map.length,
  );
  walls.count = 0;
  map.forEach((cell, i) => {
    if (cell)
      walls.setMatrixAt(
        walls.count++,
        new T.Matrix4().makeTranslation(
          (i % MAP_W) + 0.5,
          0.5,
          Math.floor(i / MAP_W) + 0.5,
        ),
      );
  });
  walls.layers.set(1);
  scene.add(walls);
  let loaded = false;
  void load()
    .then((model) => {
      if (!model) return;
      model.scale.setScalar(0.43);
      model.position.y = 0.115;
      stand.add(model);
      surface.after(canvas);
      loaded = true;
      visible(x, z);
    })
    .catch(dispose);
  // Match the raycaster's horizontal plane and one-screen-high unit wall.
  camera.fov = (2 * Math.atan(0.5) * 180) / Math.PI;
  camera.aspect = 1.32;
  let last = "";
  return {
    destroy: () => {
      walls.dispose();
      dispose();
    },
    draw(px: number, pz: number, angle: number, pitch: number) {
      if (!loaded) return;
      const w = surface.clientWidth,
        h = surface.clientHeight;
      const frame = [px, pz, angle, pitch, w, h].join();
      if (frame === last) return;
      last = frame;
      const depth = (x - px) * Math.cos(angle) + (z - pz) * Math.sin(angle);
      canvas.hidden = depth < -0.4;
      if (canvas.hidden) return;
      if (canvas.clientWidth !== w || canvas.clientHeight !== h)
        renderer.setSize(w, h);
      camera.position.set(px, 0.5, pz);
      camera.rotation.y = -angle - Math.PI / 2;
      camera.updateProjectionMatrix();
      camera.projectionMatrix.elements[9] = pitch * 2;
      renderer.autoClear = true;
      renderer.setClearColor(0, 0);
      camera.layers.set(1);
      renderer.render(scene, camera);
      // Preserve the figure's proportions even on tall touch screens.
      // Shift the optical center to keep its feet at the map projection.
      camera.layers.set(0);
      renderer.autoClear = false;
      const lateral = (z - pz) * Math.cos(angle) - (x - px) * Math.sin(angle);
      const projection = camera.projectionMatrix.elements;
      const focal = (2 * h) / w;
      projection[8] =
        ((focal - projection[0]) * lateral) / Math.max(0.4, depth);
      projection[0] = focal;
      renderer.render(scene, camera);
    },
  };
}
