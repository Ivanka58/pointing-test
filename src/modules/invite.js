/* ==========================================================================
   ПЕРВЫЙ ЭКРАН: интро, 3D-кольца, кнопки «Да» / «Нет»
   ========================================================================== */

import { gsap } from "gsap";

export function initInvite({ config, fx, reduced = false, onYes } = {}) {
    const root = document.getElementById("invite");
    const canvas = document.getElementById("hero-canvas");
    const btnYes = document.getElementById("btn-yes");
    const btnNo = document.getElementById("btn-no");
    const yesLabel = btnYes.querySelector(".btn__label");
    const noLabel = btnNo.querySelector(".btn__label");
    const inv = config.invite;

    let hero = null;
    let visible = true;
    let introTl = null;
    let noClicks = 0;
    let noBase = null;

    /* --------------------------- 3D-сцена колец --------------------------- */

    import("../scenes/heroRings.js")
        .then(({ createHeroRings }) => {
            hero = createHeroRings(canvas, { reduced });
            hero.setActive(visible);
            if (visible) root.classList.add("is-ready");
            if (canvas._pendingZoom) {
                hero.zoomIn();
                canvas._pendingZoom = false;
            }
        })
        .catch(() => {
            root.classList.add("no-webgl");
        });

    /* ------------------------------ интро -------------------------------- */

    function resetNo() {
        noClicks = 0;
        noBase = null;
        noLabel.textContent = inv.noLabel;
        yesLabel.textContent = inv.yesLabel;
        btnNo.classList.remove("is-gone");
        gsap.killTweensOf([btnNo, btnYes]);
        gsap.set(btnNo, { clearProps: "all" });
        gsap.set(btnYes, { clearProps: "transform" });
    }

    function playIntro(quick = false) {
        const fadeItems = root.querySelectorAll(".intro-fade");
        const chars = root.querySelectorAll(".invite__name .ch__in");
        const amp = root.querySelector(".invite__amp-in");
        if (introTl) introTl.kill();
        resetNo();

        if (reduced) {
            gsap.set(fadeItems, { opacity: 1, y: 0 });
            gsap.set([...chars, amp], { clearProps: "transform" });
            return;
        }

        // CSS прячет буквы через translateY(%), GSAP читает это как y в пикселях —
        // поэтому обнуляем и y, и yPercent, а поднимаем только через yPercent
        gsap.set(fadeItems, { opacity: 0, y: 22 });
        gsap.set(chars, { y: 0, yPercent: 118 });
        gsap.set(amp, { y: 0, yPercent: 110, rotate: 12 });

        introTl = gsap.timeline({ defaults: { ease: "power3.out" } });
        introTl
            .to(fadeItems, { opacity: 1, y: 0, duration: quick ? 0.65 : 0.95, stagger: quick ? 0.035 : 0.06 }, 0.08)
            .to(chars, { y: 0, yPercent: 0, duration: quick ? 0.95 : 1.35, ease: "expo.out", stagger: 0.05 }, 0.1)
            .to(amp, { y: 0, yPercent: 0, rotate: 0, duration: 1.05, ease: "expo.out" }, 0.5 + (quick ? 0.05 : 0.1));
    }

    /* --------------------------- кнопка «Нет» ----------------------------- */

    const centerOf = (el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };

    function currentScale() {
        const v = gsap.getProperty(btnYes, "scale");
        return typeof v === "number" ? v : 1;
    }

    function growYes(clicks) {
        const small = window.innerWidth < 600;
        const target = small ? Math.min(1 + clicks * 0.05, 1.26) : Math.min(1 + clicks * 0.15, 1.8);
        if (reduced) {
            gsap.set(btnYes, { scale: target });
            return;
        }
        gsap.to(btnYes, {
            scale: target,
            duration: 0.7,
            ease: "back.out(2)",
            overwrite: "auto",
            onComplete: () => {
                // компенсируем масштаб для расчёта «убегания» не нужно — бежит «Нет»
            },
        });
    }

    function runAway() {
        if (noClicks <= inv.noRunAfter || window.innerWidth <= 480) return;
        if (btnNo.classList.contains("is-gone")) return;

        const prev = { x: Number(gsap.getProperty(btnNo, "x")) || 0, y: Number(gsap.getProperty(btnNo, "y")) || 0 };
        if (prev.x === 0 && prev.y === 0) {
            noBase = btnNo.getBoundingClientRect();
        }
        if (!noBase) {
            // базовый прямоугольник без текущего смещения
            const r = btnNo.getBoundingClientRect();
            noBase = { left: r.left - prev.x, right: r.right - prev.x, top: r.top - prev.y, bottom: r.bottom - prev.y, width: r.width, height: r.height };
        }

        const margin = 14;
        const minX = margin - noBase.left;
        const maxX = window.innerWidth - margin - noBase.right;
        const minY = margin - noBase.top;
        const maxY = window.innerHeight - margin - noBase.bottom;

        let best = null;
        for (let i = 0; i < 12; i++) {
            const a = Math.random() * Math.PI * 2;
            const dist = 70 + Math.random() * 120;
            const cand = {
                x: Math.min(maxX, Math.max(minX, prev.x + Math.cos(a) * dist)),
                y: Math.min(maxY, Math.max(minY, prev.y + Math.sin(a) * dist * 0.8)),
            };
            const moved = Math.hypot(cand.x - prev.x, cand.y - prev.y);
            if (!best || moved > best.moved) best = { ...cand, moved };
            if (moved > 60) break;
        }

        if (reduced) {
            gsap.set(btnNo, { x: best.x, y: best.y });
        } else {
            gsap.to(btnNo, { x: best.x, y: best.y, duration: 0.55, ease: "power3.out", overwrite: "auto" });
        }
    }

    function vanishNo() {
        const small = window.innerWidth < 600;
        yesLabel.textContent = inv.yesFinalLabel;
        gsap.killTweensOf(btnNo);
        gsap.set(btnNo, { pointerEvents: "none" });
        if (!reduced) {
            gsap.to(btnNo, {
                opacity: 0,
                scale: 0.5,
                rotation: -12,
                duration: 0.45,
                ease: "power2.in",
                onComplete: () => btnNo.classList.add("is-gone"),
            });
        } else {
            gsap.set(btnNo, { opacity: 0 });
            btnNo.classList.add("is-gone");
        }
        if (!reduced) {
            gsap.to(btnYes, {
                scale: small ? 1.04 : 1.08,
                duration: 1.0,
                ease: "elastic.out(1, 0.45)",
                overwrite: "auto",
            });
        } else {
            gsap.set(btnYes, { scale: 1 });
        }
        const c = centerOf(btnYes);
        fx.burst(c.x, c.y, { petals: 22, sparks: 28, spread: 1.15 });
    }

    btnNo.addEventListener("click", () => {
        noClicks += 1;
        const idx = Math.min(noClicks, inv.noTexts.length - 1);
        noLabel.textContent = inv.noTexts[idx];
        growYes(noClicks);

        if (noClicks >= inv.noHideAfter) {
            vanishNo();
        } else if (noClicks > inv.noRunAfter && window.innerWidth > 480) {
            runAway();
        }

        if (noClicks % 2 === 1) {
            const c = centerOf(btnNo);
            fx.sparkle(c.x, c.y, 7, { hue: "#e7c07a", spread: 0.6 });
        }
    });

    btnNo.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "touch") return;
        if (noClicks > inv.noRunAfter && !btnNo.classList.contains("is-gone")) runAway();
    });

    btnYes.addEventListener("click", () => {
        const c = centerOf(btnYes);
        fx.burst(c.x, c.y, { petals: 26, sparks: 26, spread: 1.25 });
        if (typeof onYes === "function") onYes();
    });

    return {
        el: root,
        playIntro,
        setVisible(next) {
            visible = !!next;
            root.classList.toggle("is-hidden", !visible);
            root.setAttribute("aria-hidden", String(!visible));
            root.inert = !visible;
            if (visible) root.classList.add("is-ready");
            if (hero) hero.setActive(visible);
        },
        zoomIn() {
            if (hero) hero.zoomIn();
            else if (canvas) canvas._pendingZoom = true;
        },
        resetZoom() {
            if (hero) hero.reset();
        },
        currentScale,
    };
}

export default initInvite;
