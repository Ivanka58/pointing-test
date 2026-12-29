/* ==========================================================================
   SCROLL-АНИМАЦИИ ОСНОВНОГО САЙТА (GSAP ScrollTrigger)
   ========================================================================== */

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const qs = (s, r = document) => r.querySelector(s);
const qsa = (s, r = document) => [...r.querySelectorAll(s)];

/* ----------------------- заголовки: split-reveal ------------------------- */

function animateHeadings() {
    qsa(".display, .footer__names").forEach((title) => {
        const lines = qsa(".line-inner", title);
        const chars = qsa(".ch__in", title);
        if (!lines.length) return;
        if (chars.length) gsap.set(chars, { yPercent: 60, opacity: 0 });
        const tl = gsap.timeline({
            scrollTrigger: { trigger: title, start: "top 86%", once: true },
        });
        // y: 0 обязателен: CSS-состояние translateY(125%) GSAP читает как y в пикселях
        tl.to(lines, { y: 0, yPercent: 0, duration: 1.25, ease: "expo.out", stagger: 0.1 }, 0);
        if (chars.length) {
            tl.to(chars, { yPercent: 0, opacity: 1, duration: 0.9, ease: "power3.out", stagger: 0.03 }, 0.12);
        }
    });
}

/* ------------------- пословное «проявление» текста ----------------------- */

function splitWords(el) {
    const text = el.textContent.trim().replace(/\s+/g, " ");
    el.textContent = "";
    const frag = document.createDocumentFragment();
    const words = text.split(" ");
    words.forEach((word, i) => {
        const span = document.createElement("span");
        span.className = "word";
        span.textContent = word;
        frag.appendChild(span);
        if (i < words.length - 1) frag.appendChild(document.createTextNode(" "));
    });
    el.appendChild(frag);
    return qsa(".word", el);
}

function revealWords() {
    qsa("[data-words]").forEach((el) => {
        const words = splitWords(el);
        gsap.fromTo(
            words,
            { opacity: 0.16 },
            {
                opacity: 1,
                ease: "none",
                stagger: 0.06,
                scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 55%", scrub: 0.4 },
            }
        );
    });
}

/* ---------------------------- [data-reveal] ------------------------------ */

function revealItems() {
    qsa("[data-reveal]").forEach((el) => {
        gsap.from(el, {
            y: 30,
            autoAlpha: 0,
            duration: 0.95,
            ease: "power3.out",
            clearProps: "opacity,visibility",
            scrollTrigger: { trigger: el, start: "top 90%", once: true },
        });
    });
}

/* ------------------------- коллаж-веер из фото --------------------------- */

function initCollage() {
    const stage = qs(".collage__stage");
    const cards = qsa("[data-collage-card]");
    if (!stage || !cards.length) return;

    let played = false;
    let fanTween = null;

    const getTargets = () => {
        const w = stage.clientWidth || window.innerWidth;
        const wide = w > 700;
        const dx = wide ? Math.min(250, w * 0.29) : Math.min(96, w * 0.27);
        return [
            { x: -dx, y: wide ? 26 : 16, rotation: wide ? -9 : -7 },
            { x: 0, y: wide ? -20 : -22, rotation: wide ? 1.5 : 2 },
            { x: dx, y: wide ? 40 : 28, rotation: wide ? 9 : 7 },
        ];
    };

    const build = () => {
        const targets = getTargets();
        if (fanTween) {
            if (fanTween.scrollTrigger) fanTween.scrollTrigger.kill();
            fanTween.kill();
            fanTween = null;
        }
        if (played) {
            cards.forEach((c, i) => gsap.set(c, { x: targets[i].x, y: targets[i].y, rotation: targets[i].rotation, scale: 1 }));
            return;
        }
        fanTween = gsap.fromTo(
            cards,
            { x: 0, y: 44, rotation: 0, scale: 0.88 },
            {
                x: (i) => targets[i].x,
                y: (i) => targets[i].y,
                rotation: (i) => targets[i].rotation,
                scale: 1,
                duration: 1.4,
                ease: "expo.out",
                stagger: 0.1,
                scrollTrigger: { trigger: stage, start: "top 84%", once: true },
                onComplete: () => {
                    played = true;
                },
            }
        );
    };

    build();

    // лёгкий разноскоростной дрейф карточек при скролле
    gsap.fromTo(
        cards,
        { yPercent: 7 },
        {
            yPercent: (i) => [-6, 5, -7][i % 3],
            ease: "none",
            scrollTrigger: { trigger: stage, start: "top bottom", end: "bottom top", scrub: true },
        }
    );

    let rT = 0;
    window.addEventListener(
        "resize",
        () => {
            clearTimeout(rT);
            rT = setTimeout(() => {
                build();
                ScrollTrigger.refresh();
            }, 200);
        },
        { passive: true }
    );
}

/* --------------------- программа: pin + горизонталь ----------------------- */

function setProgramActive(cards, index) {
    cards.forEach((c, i) => c.classList.toggle("is-active", i === index));
    const cur = document.getElementById("program-current");
    if (cur) cur.textContent = String(index + 1).padStart(2, "0");
}

function initProgram() {
    const section = document.getElementById("program");
    const track = document.getElementById("program-track");
    if (!section || !track) return;
    const viewport = qs(".program__viewport", section);
    const cards = qsa("[data-pcard]", section);
    const bar = document.getElementById("program-progress-bar");

    const mm = gsap.matchMedia();

    // Десктоп: секция «прилипает», карточки едут по горизонтали
    mm.add("(min-width: 960px)", () => {
        const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

        gsap.to(track, {
            x: () => -distance(),
            ease: "none",
            scrollTrigger: {
                trigger: section,
                start: "top top",
                end: () => "+=" + Math.max(distance() + window.innerHeight * 0.4, 480),
                pin: true,
                scrub: 0.6,
                anticipatePin: 1,
                invalidateOnRefresh: true,
                onUpdate: (self) => {
                    const p = self.progress;
                    const idx = Math.min(cards.length - 1, Math.floor(p * cards.length * 0.999));
                    setProgramActive(cards, idx);
                    if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
                },
                onRefresh: (self) => {
                    const p = self.progress || 0;
                    const idx = Math.min(cards.length - 1, Math.floor(p * cards.length * 0.999));
                    setProgramActive(cards, idx);
                },
            },
        });
        setProgramActive(cards, 0);
    });

    // Мобильный / планшет: вертикальный таймлайн с мягким появлением карточек
    mm.add("(max-width: 959px)", () => {
        gsap.from(cards, {
            y: 44,
            autoAlpha: 0,
            duration: 0.85,
            ease: "power3.out",
            stagger: 0.12,
            clearProps: "opacity,visibility",
            scrollTrigger: { trigger: track, start: "top 82%", once: true },
        });
    });
}

/* ------------------------------ локация ---------------------------------- */

function initLocation() {
    const section = document.getElementById("location");
    if (!section) return;
    const media = qs(".location__media", section);
    const imgWrap = qs(".location__img-wrap", section);
    const route = qs("#map-route-solid", section);

    if (media) {
        gsap.fromTo(
            media,
            { clipPath: "inset(13% 9% 13% 9%)" },
            {
                clipPath: "inset(0% 0% 0% 0%)",
                ease: "power2.out",
                scrollTrigger: { trigger: media, start: "top 88%", end: "top 38%", scrub: 0.8 },
            }
        );
    }
    if (imgWrap) {
        gsap.fromTo(
            imgWrap,
            { yPercent: -6 },
            {
                yPercent: 6,
                ease: "none",
                scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: true },
            }
        );
    }
    if (route) {
        gsap.to(route, {
            strokeDashoffset: 0,
            duration: 2.2,
            ease: "power2.inOut",
            scrollTrigger: { trigger: qs(".map", section), start: "top 84%", once: true },
        });
    }
}

/* -------------------------------- tilt ----------------------------------- */

function initTilt() {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fine || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    qsa("[data-tilt]").forEach((el) => {
        const rx = gsap.quickTo(el, "rotationX", { duration: 0.6, ease: "power2.out" });
        const ry = gsap.quickTo(el, "rotationY", { duration: 0.6, ease: "power2.out" });
        const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power2.out" });
        let active = false;

        el.addEventListener("pointermove", (e) => {
            if (e.pointerType === "touch") return;
            if (!active) {
                active = true;
                gsap.set(el, { transformPerspective: 1100 });
            }
            const r = el.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width - 0.5;
            const py = (e.clientY - r.top) / r.height - 0.5;
            ry(px * 12);
            rx(-py * 10);
            yTo(-5);
        });
        el.addEventListener("pointerleave", () => {
            if (!active) return;
            ry(0);
            rx(0);
            yTo(0);
        });
    });
}

/* ----------------------- дресс-код: теги и диско-шар ---------------------- */

function initDresscode(fx, reduced) {
    const section = document.getElementById("dresscode");
    if (!section) return;

    qsa("[data-tag]", section).forEach((tag) => {
        tag.addEventListener("click", () => {
            const r = tag.getBoundingClientRect();
            fx.sparkle(r.left + r.width / 2, r.top + r.height / 2, 18, { spread: 1.25 });
            if (!reduced) {
                gsap.fromTo(tag, { scale: 0.92 }, { scale: 1, duration: 0.55, ease: "elastic.out(1, 0.45)", clearProps: "scale" });
            }
        });
    });

    // ленивая загрузка 3D-сцены, когда раздел приближается к экрану
    const wrap = document.getElementById("disco");
    const canvas = document.getElementById("disco-canvas");
    if (!wrap || !canvas) return;
    let loaded = false;

    const load = () => {
        if (loaded) return;
        loaded = true;
        import("../scenes/discoBall.js")
            .then(({ createDiscoBall }) => {
                window.__disco = createDiscoBall(canvas, {
                    reduced,
                    onBurst: (x, y) => fx.sparkle(x, y, 26, { spread: 1.5 }),
                });
            })
            .catch(() => {
                wrap.classList.add("no-webgl");
            });
    };

    if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver(
            (entries) => {
                if (entries.some((en) => en.isIntersecting)) {
                    io.disconnect();
                    load();
                }
            },
            { rootMargin: "600px 0px" }
        );
        io.observe(wrap);
    } else {
        load();
    }
}

/* ------------------------------ запуск ----------------------------------- */

export function buildAnimations({ fx, reduced = false } = {}) {
    const section = document.getElementById("program");
    if (reduced) {
        if (section) section.classList.add("is-static");
    }

    // 3D-шар и теги работают и без скролл-анимаций
    initDresscode(fx, reduced);

    if (reduced) return;

    animateHeadings();
    revealWords();
    revealItems();
    initCollage();
    initProgram();
    initLocation();
    initTilt();
}

export { ScrollTrigger };
