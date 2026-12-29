/* ==========================================================================
   FX — глобальный canvas-слой: лепестки, звёздная пыль, искры, сердечки.
   Работает поверх всего сайта (z-index 650), не мешает кликам.
   ========================================================================== */

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const TAU = Math.PI * 2;

function makeCanvas(size) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    return c;
}

function petalSprite(top, bottom) {
    const c = makeCanvas(96);
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(48, 8, 48, 90);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(48, 6);
    g.bezierCurveTo(82, 16, 92, 54, 48, 90);
    g.bezierCurveTo(4, 54, 14, 16, 48, 6);
    g.closePath();
    g.fill();
    // прожилка и блик
    g.strokeStyle = "rgba(255,255,255,0.28)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(48, 16);
    g.quadraticCurveTo(52, 50, 48, 82);
    g.stroke();
    g.fillStyle = "rgba(255,255,255,0.22)";
    g.beginPath();
    g.ellipse(36, 34, 9, 16, -0.5, 0, TAU);
    g.fill();
    return c;
}

function glowSprite(inner = "rgba(255,240,205,1)", outer = "rgba(255,200,110,0)") {
    const c = makeCanvas(64);
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.32, inner.replace(/[\d.]+\)$/, "0.55)"));
    grad.addColorStop(1, outer);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return c;
}

function starSprite() {
    const c = makeCanvas(96);
    const g = c.getContext("2d");
    g.translate(48, 48);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 46);
    grad.addColorStop(0, "rgba(255,246,222,0.95)");
    grad.addColorStop(0.25, "rgba(246,214,150,0.5)");
    grad.addColorStop(1, "rgba(246,214,150,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, 46, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(255,250,236,0.98)";
    // четырёхлучевая звезда
    g.beginPath();
    for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 44 : 4.5;
        const a = (i / 8) * TAU - Math.PI / 2;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    return c;
}

function heartSprite(color = "#f0b7b0") {
    const c = makeCanvas(64);
    const g = c.getContext("2d");
    g.translate(32, 34);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, 18);
    g.bezierCurveTo(-26, 0, -24, -20, -9, -20);
    g.bezierCurveTo(-3, -20, 0, -15, 0, -11);
    g.bezierCurveTo(0, -15, 3, -20, 9, -20);
    g.bezierCurveTo(24, -20, 26, 0, 0, 18);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.beginPath();
    g.ellipse(-9, -11, 4.5, 6, -0.5, 0, TAU);
    g.fill();
    return c;
}

export function createFx(canvas, { reduced = false } = {}) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const dprCap = 1.5;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let time = 0;
    let running = false;

    const sprites = [
        petalSprite("#fbf3e6", "#e9c9c0"),
        petalSprite("#f7e7c9", "#d9b36c"),
        petalSprite("#f6d9d3", "#dba39c"),
        petalSprite("#fdf8ef", "#e6d9c2"),
    ];
    const glow = glowSprite();
    const star = starSprite();
    const heart = heartSprite("#f2b8b1");

    const ambient = [];
    const twinkles = [];
    const parts = [];

    function setupAmbient() {
        ambient.length = 0;
        twinkles.length = 0;
        if (reduced) return;
        const count = Math.max(7, Math.min(24, Math.round(w / 56)));
        for (let i = 0; i < count; i++) {
            ambient.push({
                x: rand(-40, w + 40),
                y: rand(-h, h),
                z: rand(0.45, 1.15),
                rot: rand(0, TAU),
                rotSpeed: rand(-0.7, 0.7),
                vy: rand(22, 48),
                vx: rand(-14, 14),
                sway: rand(0.25, 0.6),
                phase: rand(0, TAU),
                alpha: rand(0.3, 0.62),
                sprite: pick(sprites),
            });
        }
        const stars = Math.max(6, Math.min(18, Math.round(w / 90)));
        for (let i = 0; i < stars; i++) {
            twinkles.push({
                x: rand(0, w),
                y: rand(0, h),
                size: rand(7, 18),
                phase: rand(0, TAU),
                speed: rand(0.5, 1.4),
            });
        }
    }

    function resize() {
        w = window.innerWidth;
        h = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, dprCap);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.style.width = w + "px";
        canvas.style.height = h + "px";
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        setupAmbient();
        if (!running) renderFrame(0);
    }

    /* ------------------------------ частицы ------------------------------- */

    function burst(x, y, opts = {}) {
        if (!ctx) return;
        const petals = opts.petals ?? (reduced ? 5 : 22);
        const sparks = opts.sparks ?? (reduced ? 4 : 20);
        const spread = opts.spread ?? 1;
        for (let i = 0; i < petals; i++) {
            const a = rand(0, TAU);
            const sp = rand(120, 430) * spread;
            parts.push({
                type: "petal",
                x,
                y,
                vx: Math.cos(a) * sp + rand(-40, 40),
                vy: Math.sin(a) * sp - rand(60, 200),
                g: rand(520, 760),
                drag: 1.9,
                rot: rand(0, TAU),
                rotSpeed: rand(-7, 7),
                size: rand(16, 34),
                life: 0,
                max: rand(1.4, 2.4),
                sprite: pick(sprites),
                wobble: rand(0, TAU),
            });
        }
        for (let i = 0; i < sparks; i++) {
            const a = rand(0, TAU);
            const sp = rand(90, 520) * spread;
            parts.push({
                type: "spark",
                x,
                y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp - 40,
                g: 220,
                drag: 2.6,
                size: rand(5, 14),
                life: 0,
                max: rand(0.55, 1.15),
                hue: Math.random() < 0.35 ? "#fff8ea" : "#f3d391",
            });
        }
        ensureLoop();
    }

    function sparkle(x, y, count = 14, opts = {}) {
        if (!ctx) return;
        const n = reduced ? Math.min(5, count) : count;
        for (let i = 0; i < n; i++) {
            const a = rand(0, TAU);
            const sp = rand(60, 300) * (opts.spread ?? 1);
            parts.push({
                type: "spark",
                x,
                y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp - 30,
                g: 160,
                drag: 3,
                size: rand(6, 16),
                life: 0,
                max: rand(0.45, 1),
                hue: opts.hue || (Math.random() < 0.5 ? "#f8ecd2" : "#e7c07a"),
            });
        }
        ensureLoop();
    }

    function hearts(x, y, count = 9) {
        if (!ctx) return;
        const n = reduced ? Math.min(3, count) : count;
        for (let i = 0; i < n; i++) {
            parts.push({
                type: "heart",
                x: x + rand(-24, 24),
                y: y + rand(-10, 10),
                vx: rand(-70, 70),
                vy: rand(-230, -120),
                g: -40,
                drag: 0.9,
                rot: rand(-0.4, 0.4),
                rotSpeed: rand(-1.2, 1.2),
                size: rand(16, 30),
                life: 0,
                max: rand(1.2, 2),
                wobble: rand(0, TAU),
            });
        }
        ensureLoop();
    }

    /* ------------------------------ отрисовка ----------------------------- */

    function renderFrame(dt) {
        ctx.clearRect(0, 0, w, h);
        if (!reduced) {
            // звёздная пыль
            ctx.globalCompositeOperation = "lighter";
            for (const s of twinkles) {
                const k = 0.5 + 0.5 * Math.sin(time * s.speed + s.phase);
                if (k < 0.12) continue;
                ctx.globalAlpha = k * 0.75;
                const size = s.size * (0.6 + k * 0.6);
                ctx.drawImage(star, s.x - size / 2, s.y - size / 2, size, size);
            }
            // парящие лепестки
            ctx.globalCompositeOperation = "source-over";
            for (const p of ambient) {
                if (dt > 0) {
                    p.y += p.vy * p.z * dt;
                    p.x += (p.vx * p.z + Math.sin(time * p.sway * TAU + p.phase) * 26) * dt;
                    p.rot += p.rotSpeed * dt;
                    if (p.y > h + 50) {
                        p.y = -50;
                        p.x = rand(-30, w + 30);
                    }
                    if (p.x < -70) p.x = w + 60;
                    if (p.x > w + 70) p.x = -60;
                }
                const s = 29 * p.z;
                ctx.save();
                ctx.globalAlpha = p.alpha;
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.drawImage(p.sprite, -s / 2, -s / 2, s, s);
                ctx.restore();
            }
        }

        // частицы (burst / sparkle / hearts)
        for (let i = parts.length - 1; i >= 0; i--) {
            const p = parts[i];
            p.life += dt;
            if (p.life >= p.max) {
                parts.splice(i, 1);
                continue;
            }
            if (dt > 0) {
                const damp = Math.exp(-p.drag * dt);
                p.vx *= damp;
                p.vy = p.vy * damp + p.g * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.rotSpeed) p.rot += p.rotSpeed * dt;
            }
            const t = p.life / p.max;
            const fade = t < 0.1 ? t / 0.1 : 1 - Math.pow((t - 0.1) / 0.9, 2);

            if (p.type === "petal") {
                const wob = Math.sin(time * 5 + p.wobble) * 0.5;
                const s = p.size * (1 - t * 0.18);
                ctx.save();
                ctx.globalAlpha = Math.max(0, fade) * 0.95;
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot + wob * 0.3);
                ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(time * 3 + p.wobble)));
                ctx.drawImage(p.sprite, -s / 2, -s / 2, s, s);
                ctx.restore();
            } else if (p.type === "spark") {
                const s = p.size * (0.5 + fade * 0.9);
                ctx.save();
                ctx.globalCompositeOperation = "lighter";
                ctx.globalAlpha = Math.max(0, fade);
                ctx.drawImage(glow, p.x - s, p.y - s, s * 2, s * 2);
                if (p.size > 9) {
                    const ss = s * 2.2;
                    ctx.drawImage(star, p.x - ss / 2, p.y - ss / 2, ss, ss);
                }
                ctx.restore();
            } else if (p.type === "heart") {
                const s = p.size * (0.7 + Math.min(1, t * 4) * 0.45);
                ctx.save();
                ctx.globalCompositeOperation = "source-over";
                ctx.globalAlpha = Math.max(0, fade);
                ctx.translate(p.x + Math.sin(time * 4 + p.wobble) * 14, p.y);
                ctx.rotate(p.rot);
                ctx.drawImage(heart, -s / 2, -s / 2, s, s);
                ctx.restore();
            }
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
    }

    function tick(now) {
        if (!running) return;
        const dt = Math.min(0.034, (now - last) / 1000 || 0.016);
        last = now;
        time += dt;
        renderFrame(dt);
        if (parts.length === 0 && (reduced || document.hidden)) {
            running = false;
            raf = 0;
            return;
        }
        raf = requestAnimationFrame(tick);
    }

    function ensureLoop() {
        if (running) return;
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(tick);
    }

    function onVisibility() {
        if (document.hidden) {
            if (raf) cancelAnimationFrame(raf);
            raf = 0;
            running = false;
        } else {
            ensureLoop();
        }
    }

    function onResize() {
        resize();
    }

    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    resize();
    ensureLoop();

    return {
        burst,
        sparkle,
        hearts,
        resize,
        destroy() {
            running = false;
            if (raf) cancelAnimationFrame(raf);
            window.removeEventListener("resize", onResize);
            document.removeEventListener("visibilitychange", onVisibility);
        },
    };
}

export default createFx;
