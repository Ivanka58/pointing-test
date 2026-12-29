/* ==========================================================================
   СЦЕНА ДРЕСС-КОДА: зеркальный диско-шар (Three.js, InstancedMesh)
   Вращается мышью/драгом, клик — импульс вращения + искры.
   ========================================================================== */

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const PALETTE = [
    0xf3d594, 0xf3d594, 0xfff3da, 0xfff3da, 0xffffff, 0xffffff,
    0xf2c6c0, 0xf2c6c0, 0xb9cdb8, 0xb9cdb8, 0x86d4b3, 0xf7e3b4,
];

function makeGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,244,220,1)");
    grad.addColorStop(0.3, "rgba(255,214,140,0.55)");
    grad.addColorStop(1, "rgba(255,214,140,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

export function createDiscoBall(canvas, { reduced = false, onBurst = null } = {}) {
    const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
    });
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 40);
    camera.position.set(0, 0.1, 5.5);
    camera.lookAt(0, 0.05, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envMap = pmrem.fromScene(room, 0.03).texture;
    scene.environment = envMap;
    if (room.dispose) room.dispose();
    pmrem.dispose();

    const key = new THREE.DirectionalLight(0xfff1d4, 2.2);
    key.position.set(3, 4, 5);
    scene.add(key);

    const lightA = new THREE.PointLight(0xffcf86, 42, 18, 1.6);
    lightA.position.set(-3, 0.5, 3);
    scene.add(lightA);

    const lightB = new THREE.PointLight(0x8fd8b8, 30, 18, 1.6);
    lightB.position.set(3, -1.5, 2.4);
    scene.add(lightB);

    const lightC = new THREE.PointLight(0xf2c0c0, 22, 18, 1.6);
    lightC.position.set(0.5, 3.2, -2);
    scene.add(lightC);

    const root = new THREE.Group();
    root.position.set(0, 0.14, 0);
    scene.add(root);

    const ballG = new THREE.Group();
    root.add(ballG);

    // тёмная основа шара
    const coreGeo = new THREE.SphereGeometry(1.1, 48, 32);
    const coreMat = new THREE.MeshStandardMaterial({
        color: 0x14261f,
        metalness: 0.85,
        roughness: 0.42,
        envMapIntensity: 0.7,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    ballG.add(core);

    // зеркальные плитки
    const isSmall = (canvas.clientWidth || window.innerWidth) < 560;
    const N = isSmall ? 420 : 640;
    const tileGeo = new THREE.BoxGeometry(0.17, 0.17, 0.04);
    const tileMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 1,
        roughness: 0.07,
        envMapIntensity: 2.3,
    });
    const tiles = new THREE.InstancedMesh(tileGeo, tileMat, N);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const golden = Math.PI * (3 - Math.sqrt(5));
    const radius = 1.15;

    for (let i = 0; i < N; i++) {
        const y = 1 - (i / (N - 1)) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = i * golden;
        const dir = new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r);
        dummy.position.copy(dir).multiplyScalar(radius);
        dummy.lookAt(dir.clone().multiplyScalar(3));
        dummy.rotateZ((Math.random() - 0.5) * 0.25);
        const s = 0.82 + Math.random() * 0.26;
        dummy.scale.set(s, s, 1);
        dummy.updateMatrix();
        tiles.setMatrixAt(i, dummy.matrix);
        color.setHex(PALETTE[(Math.random() * PALETTE.length) | 0]);
        color.multiplyScalar(0.82 + Math.random() * 0.3);
        tiles.setColorAt(i, color);
    }
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
    ballG.add(tiles);

    // «шляпка» и подвес
    const capGeo = new THREE.CylinderGeometry(0.2, 0.26, 0.14, 24);
    const cap = new THREE.Mesh(capGeo, new THREE.MeshStandardMaterial({ color: 0xd9b36c, metalness: 1, roughness: 0.25, envMapIntensity: 1.4 }));
    cap.position.set(0, 1.24, 0);
    root.add(cap);
    const rodGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.85, 8);
    const rod = new THREE.Mesh(rodGeo, cap.material);
    rod.position.set(0, 1.72, 0);
    root.add(rod);

    // блёстки вокруг
    const glowTex = makeGlowTexture();
    const glitterCount = isSmall ? 120 : 200;
    const gPos = new Float32Array(glitterCount * 3);
    const gCol = new Float32Array(glitterCount * 3);
    const c1 = new THREE.Color(0xffe2a8);
    const c2 = new THREE.Color(0xffffff);
    const c3 = new THREE.Color(0xa8e0c4);
    for (let i = 0; i < glitterCount; i++) {
        const a = Math.random() * TAU;
        const rr = 1.45 + Math.random() * 1.25;
        const yy = (Math.random() - 0.5) * 3.1;
        gPos[i * 3] = Math.cos(a) * rr;
        gPos[i * 3 + 1] = yy;
        gPos[i * 3 + 2] = Math.sin(a) * rr * 0.7;
        const cc = i % 5 === 0 ? c3 : i % 2 === 0 ? c2 : c1;
        gCol[i * 3] = cc.r;
        gCol[i * 3 + 1] = cc.g;
        gCol[i * 3 + 2] = cc.b;
    }
    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute("position", new THREE.BufferAttribute(gPos, 3));
    gGeo.setAttribute("color", new THREE.BufferAttribute(gCol, 3));
    const gMat = new THREE.PointsMaterial({
        map: glowTex,
        size: 0.09,
        sizeAttenuation: true,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    const glitter = new THREE.Points(gGeo, gMat);
    root.add(glitter);

    /* ------------------------------ состояние ----------------------------- */

    let rotY = -0.5;
    let spinVel = 0.3;
    let tiltX = 0.08;
    let tiltTarget = 0.08;
    let pulse = 0;
    let t = 0;
    let raf = 0;
    let last = 0;
    let visible = false;
    let destroyed = false;
    let dragging = false;
    let dragMoved = 0;
    let lastX = 0;
    let lastY = 0;
    let downAt = 0;
    let dragVel = 0;

    const AUTO = 0.3;

    function resize() {
        const w = canvas.clientWidth || 400;
        const h = canvas.clientHeight || 400;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall ? 1.75 : 2));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }

    function applyMotion() {
        ballG.rotation.y = rotY;
        ballG.rotation.x = tiltX;
        root.position.y = 0.14 + Math.sin(t * 0.85) * 0.06;
        glitter.rotation.y = -t * 0.05;
        lightA.position.set(Math.cos(t * 0.6) * 3.4, 0.6 + Math.sin(t * 0.5) * 1.2, 3 + Math.sin(t * 0.6) * 1.4);
        lightB.position.set(Math.cos(t * 0.45 + 2.2) * 3.2, -1.2 + Math.sin(t * 0.7) * 1.1, 2.4 + Math.sin(t * 0.45 + 2.2) * 1.4);
        const flick = 1 + pulse * 0.9;
        tileMat.envMapIntensity = 2.3 * flick;
        cap.material.envMapIntensity = 1.4 * flick;
    }

    function step(dt) {
        t += dt;
        if (!dragging) {
            spinVel += (AUTO - spinVel) * Math.min(1, dt * 1.4);
            rotY += spinVel * dt;
            tiltTarget += (0.08 - tiltTarget) * Math.min(1, dt * 1.2);
        }
        tiltX += (tiltTarget - tiltX) * Math.min(1, dt * 6);
        pulse *= Math.exp(-dt * 2.4);
        applyMotion();
        renderer.render(scene, camera);
    }

    function tick(now) {
        if (!visible || destroyed || !raf) return;
        const dt = Math.min(0.04, (now - last) / 1000 || 0.016);
        last = now;
        step(dt);
        raf = requestAnimationFrame(tick);
    }

    function start() {
        if (reduced || raf || destroyed) return;
        last = performance.now();
        raf = requestAnimationFrame(tick);
    }

    function stop() {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
    }

    /* --------------------------- взаимодействие --------------------------- */

    function onDown(e) {
        dragging = true;
        dragMoved = 0;
        dragVel = 0;
        lastX = e.clientX;
        lastY = e.clientY;
        downAt = performance.now();
        try {
            canvas.setPointerCapture(e.pointerId);
        } catch (err) {
            /* noop */
        }
    }

    function onMove(e) {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        dragMoved += Math.abs(dx) + Math.abs(dy);
        if (!reduced) {
            rotY += dx * 0.0085;
            tiltTarget = clamp(tiltTarget + dy * 0.0055, -0.75, 0.95);
            dragVel = dx * 0.0085 * 55;
        }
    }

    function onUp(e) {
        if (!dragging) return;
        dragging = false;
        try {
            canvas.releasePointerCapture(e.pointerId);
        } catch (err) {
            /* noop */
        }
        const quick = performance.now() - downAt < 450 && dragMoved < 8;
        if (quick) {
            // клик — импульс вращения и фонтан искр
            if (!reduced) {
                spinVel = Math.max(spinVel + 5.2, 5.2) * (Math.random() < 0.5 ? 1 : -1);
                pulse = 1;
            }
            if (onBurst) {
                const r = canvas.getBoundingClientRect();
                onBurst(r.left + r.width / 2, r.top + r.height * 0.44);
            }
        } else if (!reduced) {
            spinVel = clamp(dragVel, -14, 14);
        }
    }

    function onCancel() {
        dragging = false;
    }

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onCancel);
    canvas.addEventListener("lostpointercapture", onCancel);
    canvas.addEventListener("dragstart", (e) => e.preventDefault());

    // запуск/остановка цикла по видимости
    let io = null;
    if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(
            (entries) => {
                for (const en of entries) {
                    visible = en.isIntersecting;
                    if (visible) start();
                    else stop();
                }
            },
            { rootMargin: "160px 0px" }
        );
        io.observe(canvas);
    } else {
        visible = true;
        start();
    }

    let rraf = 0;
    function onResize() {
        if (rraf) return;
        rraf = requestAnimationFrame(() => {
            rraf = 0;
            resize();
            if (!raf) {
                applyMotion();
                renderer.render(scene, camera);
            }
        });
    }
    window.addEventListener("resize", onResize, { passive: true });

    resize();
    applyMotion();
    renderer.render(scene, camera);

    return {
        pulse() {
            pulse = 1;
        },
        dispose() {
            destroyed = true;
            stop();
            if (io) io.disconnect();
            window.removeEventListener("resize", onResize);
            canvas.removeEventListener("pointerdown", onDown);
            canvas.removeEventListener("pointermove", onMove);
            canvas.removeEventListener("pointerup", onUp);
            canvas.removeEventListener("pointercancel", onCancel);
            canvas.removeEventListener("lostpointercapture", onCancel);
            coreGeo.dispose();
            coreMat.dispose();
            tileGeo.dispose();
            tileMat.dispose();
            tiles.dispose();
            capGeo.dispose();
            rodGeo.dispose();
            cap.material.dispose();
            gGeo.dispose();
            gMat.dispose();
            glowTex.dispose();
            envMap.dispose();
            renderer.dispose();
        },
    };
}

export default createDiscoBall;
