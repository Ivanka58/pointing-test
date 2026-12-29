/* ==========================================================================
   HERO-СЦЕНА: два переплетённых золотых кольца с бриллиантом (Three.js)
   ========================================================================== */

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TAU = Math.PI * 2;

function makeStarTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");
    g.translate(64, 64);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 60);
    grad.addColorStop(0, "rgba(255,244,220,0.9)");
    grad.addColorStop(0.28, "rgba(250,220,160,0.38)");
    grad.addColorStop(1, "rgba(250,220,160,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, 60, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(255,252,244,1)";
    g.beginPath();
    for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 58 : 5;
        const a = (i / 8) * TAU - Math.PI / 2;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        i === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function makeGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,240,210,1)");
    grad.addColorStop(0.3, "rgba(255,214,140,0.6)");
    grad.addColorStop(1, "rgba(255,214,140,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

export function createHeroRings(canvas, { reduced = false } = {}) {
    const parent = canvas.parentElement;
    const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
    });
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    camera.position.set(0, 0, 9.2);

    // окружение для металлических отражений
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envMap = pmrem.fromScene(room, 0.035).texture;
    scene.environment = envMap;
    if (room.dispose) room.dispose();
    pmrem.dispose();

    // свет
    const key = new THREE.DirectionalLight(0xfff2d6, 2.4);
    key.position.set(4, 6, 6);
    scene.add(key);
    const warm = new THREE.PointLight(0xffcf86, 34, 24, 1.6);
    warm.position.set(-4.5, 2.5, 4.5);
    scene.add(warm);
    const cool = new THREE.PointLight(0x7fd3b0, 24, 24, 1.6);
    cool.position.set(4.5, -3.5, 3.5);
    scene.add(cool);

    // иерархия: root (раскладка) → tilt (параллакс) → floatG (покачивание)
    const root = new THREE.Group();
    const tilt = new THREE.Group();
    const floatG = new THREE.Group();
    scene.add(root);
    root.add(tilt);
    tilt.add(floatG);

    const goldMat = new THREE.MeshPhysicalMaterial({
        color: 0xdca94f,
        metalness: 1,
        roughness: 0.15,
        envMapIntensity: 1.55,
        clearcoat: 0.45,
        clearcoatRoughness: 0.18,
    });

    const ringGeo = new THREE.TorusGeometry(1.38, 0.21, 48, 200);
    const ringA = new THREE.Mesh(ringGeo, goldMat);
    const ringB = new THREE.Mesh(ringGeo, goldMat);

    const baseA = { x: 0.92, y: 0.58, z: 0.4 };
    const baseB = { x: 1.02, y: -0.56, z: -0.42 };
    ringA.position.set(-0.74, 0.24, 0.14);
    ringB.position.set(0.74, -0.16, -0.1);
    ringA.rotation.set(baseA.x, baseA.y, baseA.z);
    ringB.rotation.set(baseB.x, baseB.y, baseB.z);
    floatG.add(ringA, ringB);

    // бриллиант на кольце A (ребёнок кольца — «обегает» его по кругу)
    const gemMat = new THREE.MeshPhysicalMaterial({
        color: 0xeef7ff,
        metalness: 0.25,
        roughness: 0.02,
        envMapIntensity: 2.8,
        clearcoat: 1,
        clearcoatRoughness: 0,
        iridescence: 1,
        iridescenceIOR: 1.9,
        iridescenceThicknessMinimum: 120,
        iridescenceThicknessMaximum: 420,
        flatShading: true,
    });
    const gemG = new THREE.Group();
    gemG.position.set(0, 1.72, 0);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), gemMat);
    gem.scale.set(0.92, 1.28, 0.92);
    gemG.add(gem);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.05, 16, 44), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -0.16;
    gemG.add(collar);
    ringA.add(gemG);

    // звёздная пыль и искры
    const starTex = makeStarTexture();
    const glowTex = makeGlowTexture();

    const sparkles = [];
    const sparkDefs = [
        [-3.6, 1.9, 1.2, 0.5], [-2.4, -1.9, 0.6, 0.34], [-0.2, 2.5, 0.2, 0.42],
        [1.3, -2.3, 1.0, 0.4], [3.9, 1.5, 0.4, 0.56], [4.5, -1.2, 0.8, 0.32],
        [2.4, 2.6, -0.4, 0.36], [-1.4, 0.6, 2.0, 0.3], [5.3, 0.2, 0.0, 0.28],
        [-4.3, -0.8, 0.9, 0.3], [0.6, 3.1, -0.6, 0.3], [3.0, -0.6, 1.8, 0.26],
    ];
    sparkDefs.forEach(([x, y, z, scale], i) => {
        const mat = new THREE.SpriteMaterial({
            map: starTex,
            color: i % 3 === 0 ? 0xffffff : 0xffe1a6,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });
        const sp = new THREE.Sprite(mat);
        sp.position.set(x, y, z);
        sp.scale.setScalar(scale);
        tilt.add(sp);
        sparkles.push({
            sp,
            mat,
            x,
            y,
            z,
            baseScale: scale,
            phase: i * 1.37,
            speed: 0.5 + (i % 5) * 0.16,
        });
    });

    // облако мелкой пыли
    const dustCount = 240;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
        dustPos[i * 3] = (Math.random() - 0.5) * 10;
        dustPos[i * 3 + 1] = (Math.random() - 0.5) * 6;
        dustPos[i * 3 + 2] = (Math.random() - 0.5) * 4 - 0.5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
        map: glowTex,
        color: 0xffdd9e,
        size: 0.07,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    tilt.add(dust);

    /* ------------------------------ состояние ----------------------------- */

    const BASE_Z = 9.2;
    const ZOOM_Z = 3.2;
    let active = false;
    let raf = 0;
    let last = 0;
    let t = 0;
    let zoom = 0;
    let zoomTarget = 0;
    const pointer = { x: 0, y: 0 };
    const smooth = { x: 0, y: 0 };
    let width = 1;
    let height = 1;

    function layout() {
        const w = parent.clientWidth || window.innerWidth;
        const h = parent.clientHeight || window.innerHeight;
        width = Math.max(1, w);
        height = Math.max(1, h);
        const aspect = width / height;
        const tanHalf = Math.tan((camera.fov * Math.PI) / 360);
        const visH = 2 * tanHalf * BASE_Z;
        const visW = visH * aspect;

        camera.aspect = aspect;
        camera.updateProjectionMatrix();

        if (width < 1100) {
            // компактный портрет/планшет: кольца сверху по центру
            const scale = clamp(visW * 0.155, 0.4, 0.74);
            root.scale.setScalar(scale);
            const centerY = visH / 2 - 0.32 - 2.05 * scale;
            root.position.set(0, centerY, 0);
        } else {
            const scale = clamp(visH / 5.5, 0.76, 1.04);
            root.scale.setScalar(scale);
            root.position.set(visW * 0.235, 0.1, 0);
        }
        renderer.setSize(width, height, false);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 700 ? 1.75 : 2));
    }

    function applyCamera() {
        const e = zoom * zoom * (3 - 2 * zoom);
        camera.position.z = BASE_Z + (ZOOM_Z - BASE_Z) * e;
        camera.position.x = smooth.x * (0.55 - e * 0.45);
        camera.position.y = -smooth.y * 0.32 * (1 - e);
        camera.lookAt(0, 0, 0);
    }

    function renderOnce() {
        applyCamera();
        renderer.render(scene, camera);
    }

    function step(dt) {
        t += dt;
        const ease = Math.min(1, dt * 3.2);
        smooth.x += (pointer.x - smooth.x) * ease;
        smooth.y += (pointer.y - smooth.y) * ease;
        const zk = zoomTarget > zoom ? 3.4 : 4.2;
        zoom += (zoomTarget - zoom) * Math.min(1, dt * zk);

        tilt.rotation.y = smooth.x * 0.22;
        tilt.rotation.x = smooth.y * 0.14;
        floatG.position.y = Math.sin(t * 0.72) * 0.09;

        ringA.rotation.x = baseA.x + Math.sin(t * 0.42) * 0.13;
        ringA.rotation.y = baseA.y + Math.sin(t * 0.31 + 0.6) * 0.1;
        ringA.rotation.z = baseA.z + t * 0.14;
        ringB.rotation.x = baseB.x + Math.sin(t * 0.36 + 1.4) * 0.13;
        ringB.rotation.y = baseB.y + Math.sin(t * 0.27 + 2.1) * 0.12;
        ringB.rotation.z = baseB.z - t * 0.06;

        gem.rotation.y = t * 0.55;

        for (const s of sparkles) {
            const tw = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
            const k = 0.55 + tw * 0.65;
            s.mat.opacity = 0.3 + tw * 0.7;
            s.mat.rotation = t * 0.25 + s.phase;
            s.sp.scale.setScalar(s.baseScale * k);
            s.sp.position.y = s.y + Math.sin(t * s.speed * 0.8 + s.phase) * 0.14;
        }
        dust.rotation.y = t * 0.03;
        dust.rotation.x = Math.sin(t * 0.2) * 0.05;

        warm.position.x = Math.cos(t * 0.5) * 4.5;
        warm.position.z = 3.5 + Math.sin(t * 0.5) * 1.5;

        renderOnce();
    }

    function tick(now) {
        if (!active) return;
        const dt = Math.min(0.04, (now - last) / 1000 || 0.016);
        last = now;
        step(dt);
        raf = requestAnimationFrame(tick);
    }

    function startLoop() {
        if (raf) return;
        last = performance.now();
        raf = requestAnimationFrame(tick);
    }

    function stopLoop() {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
    }

    function setActive(on) {
        active = !!on;
        if (active) {
            if (reduced) {
                zoom = zoomTarget;
                step(0);
            } else {
                startLoop();
            }
        } else {
            stopLoop();
        }
    }

    function onPointer(e) {
        if (e.pointerType === "touch") return;
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    }

    let resizeRaf = 0;
    function onResize() {
        if (resizeRaf) return;
        resizeRaf = requestAnimationFrame(() => {
            resizeRaf = 0;
            layout();
            if (!raf) {
                zoom = zoomTarget;
                step(0);
            }
        });
    }

    window.addEventListener("resize", onResize, { passive: true });
    if (!reduced) window.addEventListener("pointermove", onPointer, { passive: true });

    layout();
    renderOnce();

    return {
        setActive,
        zoomIn() {
            zoomTarget = 1;
            if (reduced) {
                zoom = 1;
                step(0);
            } else if (active) startLoop();
        },
        reset() {
            zoomTarget = 0;
            pointer.x = 0;
            pointer.y = 0;
            if (reduced) {
                zoom = 0;
                smooth.x = 0;
                smooth.y = 0;
                step(0);
            }
        },
        resize: onResize,
        dispose() {
            active = false;
            stopLoop();
            window.removeEventListener("resize", onResize);
            window.removeEventListener("pointermove", onPointer);
            ringGeo.dispose();
            goldMat.dispose();
            gemMat.dispose();
            gem.geometry.dispose();
            collar.geometry.dispose();
            dustGeo.dispose();
            dustMat.dispose();
            starTex.dispose();
            glowTex.dispose();
            sparkles.forEach((s) => s.mat.dispose());
            envMap.dispose();
            renderer.dispose();
        },
    };
}

export default createHeroRings;
