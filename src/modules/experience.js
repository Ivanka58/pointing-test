/* ==========================================================================
   ОСНОВНОЙ ОПЫТ: плавный скролл, шапка, меню, навигация, countdown,
   подарки, копирование адреса и запуск scroll-анимаций
   ========================================================================== */

import { gsap } from "gsap";
import Lenis from "lenis";
import { buildAnimations, ScrollTrigger } from "./animations.js";
import { plural } from "../render.js";

export function initExperience({ config, reduced = false, fx, showToast }) {
    const body = document.body;
    const header = document.getElementById("site-header");
    const progressBar = document.getElementById("scroll-progress-bar");
    const menu = document.getElementById("menu");
    const menuToggle = document.getElementById("menu-toggle");
    const menuLinks = menu ? [...menu.querySelectorAll(".menu__link")] : [];
    const navLinks = [...document.querySelectorAll(".site-nav__link, .menu__link")];
    const dotItems = [...document.querySelectorAll("[data-dot]")];

    let lenis = null;
    let started = false;
    let active = false;
    let menuOpen = false;
    let activeSectionId = "";
    // Закреплённые (pin) секции ищем по их pin-спейсеру: сам элемент во время
    // пина сдвигается трансформом, а спейсер стоит в потоке на своём месте
    const sectionEls = [...document.querySelectorAll("[data-section]")].filter((s) => s.id && s.id !== "footer");

    /* ----------------------- шапка, прогресс, раздел ---------------------- */

    function onScroll() {
        const y = window.scrollY || window.pageYOffset || 0;
        if (header) header.classList.toggle("is-scrolled", y > 24);
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        if (progressBar) progressBar.style.transform = `scaleX(${p.toFixed(4)})`;
        updateActiveSection(y);
    }

    function setActiveSection(id) {
        navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + id));
        dotItems.forEach((a) => {
            const on = a.getAttribute("href") === "#" + id;
            a.classList.toggle("is-active", on);
            if (on) a.setAttribute("aria-current", "true");
            else a.removeAttribute("aria-current");
        });
    }

    // Активный раздел — тот, чей отрезок документа пересекает «линию чтения»
    // чуть выше середины экрана. В отличие от IntersectionObserver это не
    // сбивается на закреплённой программе (её прямоугольник не меняется,
    // пока секция прилипла, и наблюдатель пропускает смену раздела).
    function updateActiveSection(y) {
        const line = y + window.innerHeight * 0.47;
        let current = "";
        for (const s of sectionEls) {
            const host = s.parentElement && s.parentElement.classList.contains("pin-spacer") ? s.parentElement : s;
            const r = host.getBoundingClientRect();
            const top = r.top + y;
            const bottom = top + r.height;
            if (line >= top && line < bottom) {
                current = s.id;
                break;
            }
        }
        // В футере и на стыках оставляем подсвеченным последний раздел
        if (current && current !== activeSectionId) {
            activeSectionId = current;
            setActiveSection(current);
        }
    }

    /* ------------------------------ меню ---------------------------------- */

    menuLinks.forEach((a, i) => a.style.setProperty("--i", String(i)));

    function openMenu() {
        if (!menu || menuOpen || !active) return;
        menuOpen = true;
        menu.classList.add("is-open");
        menu.setAttribute("aria-hidden", "false");
        if (menuToggle) {
            menuToggle.setAttribute("aria-expanded", "true");
            menuToggle.setAttribute("aria-label", "Закрыть меню");
        }
        body.classList.add("menu-open");
        if (lenis) lenis.stop();
        window.setTimeout(() => {
            const first = menu.querySelector(".menu__link");
            if (first && menuOpen) first.focus({ preventScroll: true });
        }, 300);
    }

    function closeMenu(returnFocus = true) {
        if (!menuOpen) return;
        menuOpen = false;
        menu.classList.remove("is-open");
        menu.setAttribute("aria-hidden", "true");
        if (menuToggle) {
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Открыть меню");
        }
        body.classList.remove("menu-open");
        if (lenis && active) lenis.start();
        else if (!lenis && active) window.scrollTo(window.scrollX, window.scrollY);
        if (returnFocus && menuToggle) menuToggle.focus({ preventScroll: true });
    }

    if (menuToggle) {
        menuToggle.addEventListener("click", () => (menuOpen ? closeMenu() : openMenu()));
    }

    document.addEventListener("keydown", (e) => {
        if (!menuOpen) return;
        if (e.key === "Escape") {
            e.preventDefault();
            closeMenu();
            return;
        }
        if (e.key === "Tab") {
            const list = [...menuLinks, menuToggle].filter(Boolean);
            if (!list.length) return;
            const first = list[0];
            const last = list[list.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    });

    /* ------------------------- навигация по якорям ------------------------ */

    function scrollToSection(id) {
        const target = document.getElementById(id);
        if (!target) return;
        // Если секция в pin-спейсере (программа), берём начало спейсера: иначе
        // при клике из нижних разделов мы бы попали в конец горизонтальной ленты
        const host =
            target.parentElement && target.parentElement.classList.contains("pin-spacer")
                ? target.parentElement
                : target;
        const top = Math.max(0, host.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0));
        if (lenis) {
            lenis.scrollTo(top, { duration: 1.5, force: true });
        } else {
            window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
        }
    }

    function scrollToTop() {
        if (lenis) lenis.scrollTo(0, { duration: 1.6 });
        else window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    }

    document.addEventListener("click", (e) => {
        const link = e.target.closest("[data-nav]");
        if (!link) return;
        e.preventDefault();
        if (!active) return;
        const id = (link.getAttribute("data-nav") || "").replace(/^#/, "");
        if (menuOpen) closeMenu(false);
        if (id === "guests" && (window.scrollY || 0) < 8) return;
        scrollToSection(id);
    });

    const backTop = document.getElementById("back-to-top");
    if (backTop) backTop.addEventListener("click", scrollToTop);

    /* ------------------------------ countdown ----------------------------- */

    function initCountdown() {
        const root = document.getElementById("countdown");
        if (!root) return;
        const d = config.date;
        const target = new Date(d.year, (d.month || 1) - 1, d.day || 1, d.hour ?? 12, d.minute ?? 0, 0, 0).getTime();
        const live = root.querySelector(".countdown__live");
        const passed = root.querySelector(".countdown__passed");
        const units = config.intro.countdown.units;
        const names = ["days", "hours", "minutes", "seconds"];
        const num = {};
        const lab = {};
        names.forEach((u) => {
            num[u] = root.querySelector(`[data-unit="${u}"]`);
            lab[u] = root.querySelector(`[data-unit-label="${u}"]`);
        });
        let timer = 0;
        let done = false;

        function tick() {
            const diff = target - Date.now();
            if (!Number.isFinite(diff) || diff <= 0) {
                done = true;
                if (live) live.hidden = true;
                if (passed) passed.hidden = false;
                if (timer) {
                    window.clearInterval(timer);
                    timer = 0;
                }
                return false;
            }
            if (live) live.hidden = false;
            if (passed) passed.hidden = true;
            const vals = {
                days: Math.floor(diff / 86400000),
                hours: Math.floor(diff / 3600000) % 24,
                minutes: Math.floor(diff / 60000) % 60,
                seconds: Math.floor(diff / 1000) % 60,
            };
            names.forEach((u) => {
                if (num[u]) num[u].textContent = String(vals[u]).padStart(2, "0");
                if (lab[u]) {
                    const form = plural(vals[u], units[u]);
                    if (lab[u].textContent !== form) lab[u].textContent = form;
                }
            });
            return true;
        }

        if (tick() && !done) {
            timer = window.setInterval(tick, 1000);
        }
    }
    initCountdown();

    /* ------------------------------ подарки ------------------------------- */

    const giftsMore = document.getElementById("gifts-more");
    const giftsSerious = document.getElementById("gifts-serious");
    if (giftsMore && giftsSerious) {
        giftsMore.addEventListener("click", () => {
            const open = giftsMore.getAttribute("aria-expanded") === "true";
            if (open) {
                giftsMore.setAttribute("aria-expanded", "false");
                if (reduced) {
                    giftsSerious.hidden = true;
                } else {
                    gsap.to(giftsSerious, {
                        height: 0,
                        opacity: 0,
                        duration: 0.4,
                        ease: "power2.inOut",
                        onComplete: () => {
                            giftsSerious.hidden = true;
                            gsap.set(giftsSerious, { clearProps: "height,opacity" });
                            ScrollTrigger.refresh();
                        },
                    });
                }
                return;
            }
            giftsMore.setAttribute("aria-expanded", "true");
            giftsSerious.hidden = false;
            if (!reduced) {
                const full = giftsSerious.scrollHeight;
                gsap.fromTo(
                    giftsSerious,
                    { height: 0, opacity: 0, y: 12 },
                    {
                        height: full,
                        opacity: 1,
                        y: 0,
                        duration: 0.6,
                        ease: "power3.out",
                        onComplete: () => {
                            gsap.set(giftsSerious, { height: "auto", clearProps: "height" });
                            ScrollTrigger.refresh();
                        },
                    }
                );
            } else {
                ScrollTrigger.refresh();
            }
            const r = giftsMore.getBoundingClientRect();
            fx.hearts(r.left + r.width / 2, r.top - 8, 11);
        });
    }

    /* --------------------------- копирование адреса ----------------------- */

    async function copyText(text) {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch (err) {
            /* пробуем запасной способ */
        }
        try {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.setAttribute("readonly", "");
            ta.style.position = "fixed";
            ta.style.top = "-1000px";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand("copy");
            ta.remove();
            return ok;
        } catch (err) {
            return false;
        }
    }

    document.addEventListener("click", async (e) => {
        const btn = e.target.closest("[data-copy]");
        if (!btn) return;
        const text = btn.getAttribute("data-copy") || "";
        const ok = await copyText(text);
        const r = btn.getBoundingClientRect();
        fx.sparkle(r.left + r.width / 2, r.top + r.height / 2, 14, { spread: 1 });
        showToast(ok ? config.location.copiedToast : text);
    });

    /* ------------------------- скролл и активация ------------------------- */

    const raf = (time) => {
        if (lenis) lenis.raf(time * 1000);
    };

    function setupScroll() {
        if (!reduced) {
            lenis = new Lenis({
                duration: 1.15,
                easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
                smoothWheel: true,
                syncTouch: false,
                touchMultiplier: 1.5,
                wheelMultiplier: 1,
                autoRaf: false,
            });
            lenis.on("scroll", () => {
                ScrollTrigger.update();
                onScroll();
            });
            gsap.ticker.add(raf);
            gsap.ticker.lagSmoothing(0);
        } else {
            window.addEventListener("scroll", onScroll, { passive: true });
        }

        buildAnimations({ fx, reduced });

        ScrollTrigger.addEventListener("refresh", onScroll);
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready
                .then(() => {
                    if (active) ScrollTrigger.refresh();
                })
                .catch(() => {});
        }
    }

    function activate({ restoreTo = 0 } = {}) {
        active = true;
        if (!started) {
            started = true;
            window.scrollTo(0, restoreTo);
            setupScroll();
        }
        if (lenis) {
            lenis.resize();
            lenis.start();
            lenis.scrollTo(restoreTo, { immediate: true, force: true });
        } else if (restoreTo) {
            window.scrollTo(0, restoreTo);
        }
        onScroll();
        ScrollTrigger.refresh();
        window.setTimeout(() => ScrollTrigger.refresh(), 80);
    }

    function deactivate() {
        const saved = window.scrollY || 0;
        if (menuOpen) closeMenu(false);
        active = false;
        if (lenis) lenis.stop();
        return saved;
    }

    function pauseScroll() {
        if (lenis) lenis.stop();
        else body.classList.add("scroll-paused");
    }

    function resumeScroll() {
        if (lenis) {
            if (active && !menuOpen) lenis.start();
        } else {
            body.classList.remove("scroll-paused");
        }
    }

    return {
        activate,
        deactivate,
        pauseScroll,
        resumeScroll,
        scrollToSection,
        scrollToTop,
        isActive: () => active,
        getLenis: () => lenis,
    };
}

export default initExperience;
