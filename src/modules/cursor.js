/* Кастомный курсор: точка + догоняющее кольцо (только для мыши/трекпада) */

import { gsap } from "gsap";

const HOVER_SELECTOR = 'a, button, [data-cursor], label.drink, .tag, .gift, .pcard, .invite__badge';
const LABELS = { grab: "крути" };

export function createCursor({ reduced = false } = {}) {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const el = document.getElementById("cursor");
    if (!fine || !el) return { destroy() {} };

    const dot = el.querySelector(".cursor__dot");
    const ring = el.querySelector(".cursor__ring");
    const label = el.querySelector(".cursor__label");

    document.documentElement.classList.add("has-cursor");
    gsap.set([dot, ring], { xPercent: -50, yPercent: -50 });

    const durDot = reduced ? 0 : 0.08;
    const durRing = reduced ? 0 : 0.42;
    const dotX = gsap.quickTo(dot, "x", { duration: durDot, ease: "power3" });
    const dotY = gsap.quickTo(dot, "y", { duration: durDot, ease: "power3" });
    const ringX = gsap.quickTo(ring, "x", { duration: durRing, ease: "power3" });
    const ringY = gsap.quickTo(ring, "y", { duration: durRing, ease: "power3" });

    let scale = 1;
    let mode = "";
    let shown = false;

    function setScale(value) {
        if (value === scale) return;
        scale = value;
        if (reduced) gsap.set(ring, { scale: value });
        else gsap.to(ring, { scale: value, duration: 0.35, ease: "power3.out", overwrite: "auto" });
    }

    function setMode(next) {
        if (next === mode) return;
        mode = next;
        el.classList.toggle("is-label", next === "grab");
        el.classList.toggle("is-hover", next !== "" && next !== "grab");
        if (next === "grab") {
            label.textContent = LABELS.grab;
            setScale(2.25);
        } else if (next === "hover") {
            setScale(1.75);
        } else {
            setScale(1);
        }
    }

    function move(e) {
        if (!shown) {
            shown = true;
            gsap.set([dot, ring], { x: e.clientX, y: e.clientY, xPercent: -50, yPercent: -50 });
            el.classList.remove("is-hidden");
        }
        dotX(e.clientX);
        dotY(e.clientY);
        ringX(e.clientX);
        ringY(e.clientY);
    }

    function over(e) {
        const t = e.target instanceof Element ? e.target.closest(HOVER_SELECTOR) : null;
        if (!t) {
            setMode("");
            return;
        }
        const cursorAttr = t.getAttribute("data-cursor");
        if (cursorAttr === "grab") setMode("grab");
        else setMode("hover");
    }

    function down() {
        el.classList.add("is-down");
        if (!reduced) gsap.to(ring, { scale: scale * 0.82, duration: 0.2, overwrite: "auto" });
    }

    function up() {
        el.classList.remove("is-down");
        if (!reduced) gsap.to(ring, { scale, duration: 0.35, ease: "back.out(2)", overwrite: "auto" });
    }

    function leaveDoc(e) {
        if (e.relatedTarget === null) {
            shown = false;
            el.classList.add("is-hidden");
        }
    }

    function enterDoc() {
        el.classList.remove("is-hidden");
    }

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    document.addEventListener("mouseout", leaveDoc);
    document.addEventListener("mouseover", enterDoc);

    el.classList.add("is-hidden");

    return {
        destroy() {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerover", over);
            window.removeEventListener("pointerdown", down);
            window.removeEventListener("pointerup", up);
            document.removeEventListener("mouseout", leaveDoc);
            document.removeEventListener("mouseover", enterDoc);
            document.documentElement.classList.remove("has-cursor");
        },
    };
}

export default createCursor;
