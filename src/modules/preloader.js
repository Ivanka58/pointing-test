/* Прелоадер: монограмма A&K, счётчик 0–100%, штора вверх */

import { gsap } from "gsap";

export function runPreloader({ reduced = false, onReveal } = {}) {
    return new Promise((resolve) => {
        const el = document.getElementById("preloader");
        if (!el) {
            if (onReveal) onReveal();
            resolve();
            return;
        }
        const inner = el.querySelector(".preloader__inner");
        const bar = document.getElementById("preloader-bar");
        const count = document.getElementById("preloader-count");
        const circle = el.querySelector(".preloader__circle--inner");
        const C = 2 * Math.PI * 77; // длина окружности r=77

        const state = { v: 0 };
        function paint() {
            const v = Math.max(0, Math.min(100, state.v));
            count.textContent = Math.round(v) + "%";
            bar.style.transform = `scaleX(${v / 100})`;
            if (circle) {
                circle.style.strokeDasharray = String(C);
                circle.style.strokeDashoffset = String(C * (1 - v / 100));
            }
        }
        paint();

        const fonts = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
        const loaded =
            document.readyState === "complete"
                ? Promise.resolve()
                : new Promise((res) => window.addEventListener("load", res, { once: true }));
        const maxWait = new Promise((res) => setTimeout(res, 2400));
        const minWait = new Promise((res) => setTimeout(res, reduced ? 200 : 850));

        Promise.all([fonts, Promise.race([loaded, maxWait]), minWait]).then(() => {
            gsap.to(state, {
                v: 100,
                duration: reduced ? 0.2 : 1.0,
                ease: "power2.inOut",
                onUpdate: paint,
                // setTimeout выводит создание новой шкалы из тика GSAP: иначе, если в этот
                // же кадр срабатывает авто-сон тикера (нет активных твинов), шкала зависает
                onComplete: () => window.setTimeout(reveal, 0),
            });
        });

        function reveal() {
            const tl = gsap.timeline({
                onComplete() {
                    el.classList.add("is-done");
                    gsap.set(el, { display: "none" });
                    resolve();
                },
            });
            tl.to(inner, { opacity: 0, y: -26, duration: reduced ? 0.1 : 0.45, ease: "power2.in" }, 0);
            tl.to(
                el,
                {
                    yPercent: -100,
                    duration: reduced ? 0.2 : 0.95,
                    ease: "expo.inOut",
                    onStart() {
                        if (onReveal) onReveal();
                    },
                },
                reduced ? 0.05 : 0.22
            );
        }
    });
}

export default runPreloader;
