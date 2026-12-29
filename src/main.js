/* ==========================================================================
   ТОЧКА ВХОДА
   Шрифты → стили → рендер из config.js → модули и сцены
   ========================================================================== */

/* ------------------------------- шрифты ---------------------------------- */
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/700.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/caveat/500.css";
import "@fontsource/caveat/600.css";
import "@fontsource/caveat/700.css";

/* -------------------------------- стили ---------------------------------- */
import "./styles/base.css";
import "./styles/invite.css";
import "./styles/layout.css";
import "./styles/program.css";
import "./styles/location.css";
import "./styles/dresscode.css";
import "./styles/gifts.css";
import "./styles/rsvp.css";
import "./styles/footer.css";
import "./styles/motion.css";

import { gsap } from "gsap";
import { config } from "./config.js";
import { renderInvite, renderExperience } from "./render.js";
import { createFx } from "./modules/fx.js";
import { createCursor } from "./modules/cursor.js";
import { createAmbientAudio } from "./modules/audio.js";
import { runPreloader } from "./modules/preloader.js";
import { initInvite } from "./modules/invite.js";
import { initExperience } from "./modules/experience.js";
import { initRsvp } from "./modules/rsvp.js";
import { ScrollTrigger } from "./modules/animations.js";

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Отключаем «сглаживание лагов» GSAP (по умолчанию 500 мс / 33 мс на кадр):
// на медленном железе и в headless-браузере без GPU оно растягивает секундные
// анимации (прелоадер, интро) на десятки секунд. Без него время анимаций
// совпадает с реальным при любой частоте кадров.
gsap.ticker.lagSmoothing(0);

/* --------------------------- мета-данные из конфига ----------------------- */

document.title = config.meta.title;
const setMeta = (selector, value, attr = "content") => {
    const el = document.head.querySelector(selector);
    if (el) el.setAttribute(attr, value);
};
setMeta('meta[name="description"]', config.meta.description);
setMeta('meta[name="theme-color"]', config.meta.themeColor);

/* -------------------------------- рендер --------------------------------- */

const inviteRoot = document.getElementById("invite");
const expRoot = document.getElementById("experience");
inviteRoot.innerHTML = renderInvite(config);
expRoot.innerHTML = renderExperience(config);

if (reduced) document.getElementById("program")?.classList.add("is-static");

/* ------------------------------- тосты ----------------------------------- */

const toastEl = document.getElementById("toast");
let toastTimer = 0;
function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove("is-visible"), 2800);
}

/* ------------------------------ глобальные слои --------------------------- */

const fx = createFx(document.getElementById("fx"), { reduced }) || {
    burst() {},
    sparkle() {},
    hearts() {},
    resize() {},
    destroy() {},
};

if (!reduced) createCursor({ reduced });

/* ------------------------------- музыка ---------------------------------- */

const audioEnabled = config.audio && config.audio.enabled !== false;
const audio = audioEnabled ? createAmbientAudio({ volume: config.audio.volume ?? 0.55 }) : null;
const soundToggle = document.getElementById("sound-toggle");

function syncSound() {
    if (!soundToggle || !audio) return;
    const on = audio.isPlaying();
    soundToggle.setAttribute("aria-pressed", String(on));
    soundToggle.setAttribute("aria-label", on ? "Выключить музыку" : "Включить музыку");
    soundToggle.classList.toggle("is-on", on);
}

if (soundToggle) {
    if (!audio || !audio.supported) {
        soundToggle.style.display = "none";
    } else {
        soundToggle.addEventListener("click", () => {
            if (audio.isPlaying()) audio.pause();
            else audio.start();
            syncSound();
        });
    }
}

/* ------------------------------ основной сайт ------------------------------ */

const experience = initExperience({ config, reduced, fx, showToast });
const rsvp = initRsvp({
    config,
    reduced,
    fx,
    showToast,
    pauseScroll: experience.pauseScroll,
    resumeScroll: experience.resumeScroll,
});

/* --------------------------- состояние переходов -------------------------- */

let phase = "invite"; // "invite" | "transition" | "experience"
let wipeTl = null;

function setExperienceActive(on) {
    expRoot.inert = !on;
    expRoot.setAttribute("aria-hidden", String(!on));
}
setExperienceActive(false);

const wipeEl = document.getElementById("wipe");
const wipePanels = wipeEl ? [...wipeEl.querySelectorAll("span")] : [];

function runWipe({ onCover, onDone } = {}) {
    if (!wipeEl || !wipePanels.length) {
        if (onCover) onCover();
        if (onDone) onDone();
        return null;
    }
    if (wipeTl) wipeTl.kill();
    wipeEl.classList.add("is-active");
    wipeEl.setAttribute("aria-hidden", "false");
    gsap.set(wipePanels, { transformOrigin: "50% 100%", scaleY: 0 });

    let covered = false;
    const cover = () => {
        if (covered) return;
        covered = true;
        if (onCover) onCover();
    };

    wipeTl = gsap.timeline({
        defaults: { ease: "expo.inOut" },
        onComplete() {
            wipeEl.classList.remove("is-active");
            wipeEl.setAttribute("aria-hidden", "true");
            gsap.set(wipePanels, { scaleY: 0, transformOrigin: "50% 100%" });
            wipeTl = null;
            if (onDone) onDone();
        },
    });

    if (reduced) {
        wipeTl
            .to(wipePanels, { scaleY: 1, duration: 0.22, stagger: 0.02 })
            .call(cover)
            .set(wipePanels, { transformOrigin: "50% 0%" })
            .to(wipePanels, { scaleY: 0, duration: 0.26, stagger: 0.02 });
    } else {
        wipeTl
            .to(wipePanels, { scaleY: 1, duration: 0.78, stagger: { each: 0.055, from: "start" } })
            .call(cover)
            .set(wipePanels, { transformOrigin: "50% 0%" })
            .to(wipePanels, { scaleY: 0, duration: 0.82, stagger: { each: 0.055, from: "end" } }, "+=0.08");
    }
    return wipeTl;
}

/* ------------------------------ приглашение ------------------------------- */

const invite = initInvite({
    config,
    fx,
    reduced,
    onYes() {
        if (phase !== "invite") return;
        if (audio) {
            audio.start();
            syncSound();
        }
        enterExperience();
    },
});

/* ----------------------- переход: приглашение → сайт ----------------------- */

function enterExperience() {
    if (phase !== "invite") return;
    phase = "transition";
    invite.zoomIn();

    runWipe({
        onCover() {
            phase = "experience";
            invite.setVisible(false);
            document.body.classList.remove("is-locked");
            setExperienceActive(true);
            document.body.classList.add("is-entered");
            experience.activate({ restoreTo: 0 });
        },
        onDone() {
            if (!reduced) ScrollTrigger.refresh();
        },
    });
}

/* ----------------------- переход: сайт → приглашение ----------------------- */

function openInviteAgain() {
    if (phase !== "experience") return;
    phase = "transition";
    rsvp.closeModal();
    experience.deactivate();

    runWipe({
        onCover() {
            phase = "invite";
            document.body.classList.remove("is-entered");
            setExperienceActive(false);
            document.body.classList.add("is-locked");
            window.scrollTo(0, 0);
            invite.setVisible(true);
            invite.resetZoom();
            invite.playIntro(true);
        },
    });
}

const reopenBtn = document.getElementById("reopen-invite");
if (reopenBtn) reopenBtn.addEventListener("click", openInviteAgain);

/* ------------------------------ skip-link --------------------------------- */

const skipLink = document.querySelector(".skip-link");
if (skipLink) {
    skipLink.addEventListener("click", (e) => {
        e.preventDefault();
        if (phase === "invite") {
            enterExperience();
            return;
        }
        if (phase !== "experience") return;
        const main = document.getElementById("main");
        if (main) {
            main.setAttribute("tabindex", "-1");
            main.focus({ preventScroll: true });
        }
        experience.scrollToSection("guests");
    });
}

/* ------------------------------- прелоадер -------------------------------- */

runPreloader({
    reduced,
    onReveal() {
        invite.playIntro();
    },
}).then(() => {
    // Небольшая страховка: если 3D-сцена не успела загрузиться к этому моменту,
    // всё равно показываем интро (её появление мягко перекроет CSS-переход).
    if (!inviteRoot.classList.contains("is-ready") && inviteRoot.classList.contains("no-webgl")) {
        invite.playIntro();
    }
});

/* Для отладки в консоли (не является частью публичного API) */
window.__wedding = { invite, experience, rsvp, audio, fx, config, gsap, ScrollTrigger, enterExperience, openInviteAgain };
Object.defineProperty(window.__wedding, "lenis", { get: () => experience.getLenis() });
