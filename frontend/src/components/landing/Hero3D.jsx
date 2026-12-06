import { useEffect, useRef } from "react";
import * as THREE from "three";

/* A slowly rotating "knowledge network": a wireframe core, connected nodes and
   four small orbiting spheres. Reacts to the mouse, pauses when off-screen,
   respects reduced-motion and cleans up after itself. */
const Hero3D = () => {
  const mountRef = useRef(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return undefined; // no WebGL: the page still looks fine without it
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 10);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.1);
    sun.position.set(4, 5, 6);
    scene.add(sun);

    const group = new THREE.Group();
    scene.add(group);
    const disposables = [];
    const track = (o) => { disposables.push(o); return o; };

    // core
    const core = new THREE.Mesh(
      track(new THREE.IcosahedronGeometry(1.15, 0)),
      track(new THREE.MeshStandardMaterial({ color: 0x1d6fe0, flatShading: true, roughness: 0.45, metalness: 0.1 })),
    );
    group.add(core);
    const shell = new THREE.Mesh(
      track(new THREE.IcosahedronGeometry(2.0, 1)),
      track(new THREE.MeshBasicMaterial({ color: 0x2f80ed, wireframe: true, transparent: true, opacity: 0.35 })),
    );
    group.add(shell);

    // network nodes on a sphere + lines between near neighbours
    const R = 3.3;
    const pts = [];
    const N = 46;
    for (let i = 0; i < N; i += 1) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.399963; // golden angle
      pts.push(new THREE.Vector3(Math.cos(a) * r * R, y * R, Math.sin(a) * r * R));
    }
    const nodeGeo = track(new THREE.BufferGeometry().setFromPoints(pts));
    group.add(new THREE.Points(nodeGeo, track(new THREE.PointsMaterial({ color: 0x0b2a5b, size: 0.12, sizeAttenuation: true }))));
    const seg = [];
    for (let i = 0; i < N; i += 1) {
      for (let j = i + 1; j < N; j += 1) {
        if (pts[i].distanceTo(pts[j]) < 1.9) seg.push(pts[i], pts[j]);
      }
    }
    group.add(new THREE.LineSegments(
      track(new THREE.BufferGeometry().setFromPoints(seg)),
      track(new THREE.LineBasicMaterial({ color: 0x4da3ff, transparent: true, opacity: 0.45 })),
    ));

    // orbiting spheres
    const orbit = [];
    [[0x38bdf8, 4.1, 0.5], [0xfbbf24, 4.5, -0.6], [0x22a06b, 3.9, 1.2], [0x1d6fe0, 4.8, -1.1]].forEach(([c, rad, tilt], i) => {
      const holder = new THREE.Group();
      holder.rotation.x = tilt;
      holder.rotation.z = i * 0.8;
      const m = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 20, 20)), track(new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 })));
      m.position.x = rad;
      holder.add(m);
      const ring = new THREE.Mesh(track(new THREE.RingGeometry(rad - 0.012, rad + 0.012, 96)), track(new THREE.MeshBasicMaterial({ color: 0x9cc8f5, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })));
      ring.rotation.x = Math.PI / 2;
      holder.add(ring);
      group.add(holder);
      orbit.push({ holder, speed: 0.35 + i * 0.12 });
    });

    // sizing
    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.position.z = w < 420 ? 13 : 10;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    // mouse parallax
    const target = { x: 0, y: 0 };
    const onMove = (e) => {
      const b = el.getBoundingClientRect();
      target.x = ((e.clientX - b.left) / b.width - 0.5) * 2;
      target.y = ((e.clientY - b.top) / b.height - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove);

    // run only while visible
    let visible = true;
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; });
    io.observe(el);

    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      const t = clock.getElapsedTime();
      if (!reduce) {
        group.rotation.y = t * 0.12 + target.x * 0.5;
        group.rotation.x = Math.sin(t * 0.25) * 0.12 + target.y * 0.3;
        core.rotation.y = -t * 0.5;
        core.rotation.x = t * 0.3;
        shell.rotation.y = t * 0.15;
        orbit.forEach((o) => { o.holder.rotation.y = t * o.speed; });
      }
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      disposables.forEach((d) => d.dispose && d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={mountRef} className="hero3d" aria-hidden="true" />;
};

export default Hero3D;
