import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

function ViewerCanvas({ modelUrl, onLoadMeasured }) {
  const containerRef = useRef(null);
  const [status, setStatus] = useState("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [loadMs, setLoadMs] = useState(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !modelUrl) return;

    let disposed = false;
    let animId = 0;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1120);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.01, 1000);
    camera.position.set(2.5, 1.8, 2.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x1e293b, 1.0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.8);
    fillLight.position.set(-5, 3, -4);
    scene.add(fillLight);

    const grid = new THREE.GridHelper(10, 10, 0x334155, 0x1e293b);
    scene.add(grid);

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");

    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);
    loader.setMeshoptDecoder(MeshoptDecoder);

    const startTime = performance.now();

    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        scene.add(root);

        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());

        root.position.sub(center);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const dist = maxDim * 1.65;
        camera.position.set(dist, dist * 0.7, dist);
        camera.near = Math.max(maxDim / 1000, 0.001);
        camera.far = Math.max(maxDim * 100, 100);
        camera.updateProjectionMatrix();

        controls.target.set(0, 0, 0);
        controls.update();

        const elapsed = Math.round(performance.now() - startTime);
        setLoadMs(elapsed);
        setStatus("ready");
        onLoadMeasured?.(elapsed);
      },
      undefined,
      (err) => {
        if (disposed) return;
        setErrorMsg(err?.message || "Failed to load GLB/GLTF model.");
        setStatus("error");
      }
    );

    const resizeObserver = new ResizeObserver(() => {
      if (!container || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const animate = () => {
      if (disposed) return;
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.dispose();
      dracoLoader.dispose();
      renderer.dispose();
      container.innerHTML = "";
    };
  }, [modelUrl, onLoadMeasured]);

  return (
    <div className="viewer-wrapper">
      <div ref={containerRef} className="viewer-canvas" />
      <div className="viewer-footer">
        {status === "loading" && <span className="muted">Loading 3D geometry...</span>}
        {status === "ready" && (
          <span className="status-ok">Rendered in {loadMs} ms • Drag to orbit, scroll to zoom</span>
        )}
        {status === "error" && <span className="status-err">{errorMsg}</span>}
      </div>
    </div>
  );
}

export default function ModelViewer({ modelUrl, label, onLoadMeasured }) {
  return (
    <section className="card">
      <div className="viewer-header">
        <h2>2. 3D Model Viewer</h2>
        {label && <span className="badge">{label}</span>}
      </div>

      {modelUrl ? (
        <ViewerCanvas key={modelUrl} modelUrl={modelUrl} onLoadMeasured={onLoadMeasured} />
      ) : (
        <div className="viewer-empty">
          Upload a .glb or .gltf file on the left to inspect it interactively in Three.js.
        </div>
      )}
    </section>
  );
}
