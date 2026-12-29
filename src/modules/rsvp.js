/* ==========================================================================
   RSVP: выбор напитков, валидация имени, отправка (EmailJS / localStorage),
   модальное окно «Спасибо!» с лепестками
   ========================================================================== */

import { esc } from "../render.js";

export function initRsvp({ config, reduced = false, fx, showToast, pauseScroll, resumeScroll }) {
    const r = config.rsvp;
    const form = document.getElementById("rsvp-form");
    const modal = document.getElementById("rsvp-modal");
    if (!form || !modal) return { closeModal() {} };

    const nameInput = document.getElementById("guest-name");
    const field = nameInput.closest(".field");
    const nameError = document.getElementById("name-error");
    const rsvpError = document.getElementById("rsvp-error");
    const answered = document.getElementById("rsvp-answered");
    const btnYes = document.getElementById("btn-attend-yes");
    const btnNo = document.getElementById("btn-attend-no");
    const modalCloseEls = [...modal.querySelectorAll("[data-modal-close]")];
    const modalOk = modal.querySelector(".modal__ok");
    const modalSub = document.getElementById("modal-sub");
    const modalSummary = document.getElementById("modal-summary");
    const submitBtns = [btnYes, btnNo].filter(Boolean);

    let busy = false;
    let modalOpen = false;
    let lastFocus = null;

    /* --------------------------- localStorage ----------------------------- */

    function readSaved() {
        try {
            const raw = window.localStorage.getItem(r.storageKey);
            return raw ? JSON.parse(raw) : null;
        } catch (err) {
            return null;
        }
    }

    function save(data) {
        try {
            window.localStorage.setItem(r.storageKey, JSON.stringify(data));
        } catch (err) {
            /* приватный режим — просто не сохраняем */
        }
    }

    const saved = readSaved();
    if (saved) {
        answered.hidden = false;
        if (typeof saved.name === "string") nameInput.value = saved.name;
        if (Array.isArray(saved.drinks)) {
            form.querySelectorAll('input[name="alcohol"]').forEach((input) => {
                if (saved.drinks.includes(input.value)) input.checked = true;
            });
        }
    }

    /* ----------------------------- валидация ------------------------------ */

    function showFieldError() {
        nameError.hidden = false;
        nameInput.setAttribute("aria-invalid", "true");
        field.classList.remove("is-invalid");
        void field.offsetWidth; // перезапуск анимации «тряски»
        field.classList.add("is-invalid");
        nameInput.focus({ preventScroll: true });
    }

    function hideFieldError() {
        nameError.hidden = true;
        nameInput.removeAttribute("aria-invalid");
        field.classList.remove("is-invalid");
    }

    nameInput.addEventListener("input", () => {
        if (!nameError.hidden) hideFieldError();
    });

    /* ------------------------------ отправка ------------------------------ */

    async function submit(attend, btn) {
        if (busy || modalOpen) return;
        hideFieldError();
        rsvpError.hidden = true;

        const name = nameInput.value.replace(/\s+/g, " ").trim();
        if (name.length < 2) {
            showFieldError();
            return;
        }

        const drinks = [...form.querySelectorAll('input[name="alcohol"]:checked')].map((i) => i.value);
        const payload = {
            guest_name: name,
            attendance: attend === "no" ? r.attendNo : r.attendYes,
            alcohol: drinks.length ? drinks.join(", ") : r.successDrinksNone,
            date: new Date().toLocaleString("ru-RU"),
        };

        busy = true;
        submitBtns.forEach((b) => {
            b.disabled = true;
        });
        if (btn) {
            btn.classList.add("is-loading");
            btn.setAttribute("aria-busy", "true");
        }

        let ok = true;
        const cfg = config.emailjs || {};
        try {
            if (cfg.publicKey && cfg.serviceId && cfg.templateId) {
                const mod = await import("@emailjs/browser");
                const emailjs = mod.default || mod;
                const send = emailjs.send || mod.send;
                await send(cfg.serviceId, cfg.templateId, payload, { publicKey: cfg.publicKey });
            } else {
                // ключи не заданы — мягкая имитация отправки
                await new Promise((res) => setTimeout(res, reduced ? 150 : 750));
            }
        } catch (err) {
            ok = false;
        }

        busy = false;
        submitBtns.forEach((b) => {
            b.disabled = false;
        });
        if (btn) {
            btn.classList.remove("is-loading");
            btn.removeAttribute("aria-busy");
        }

        if (!ok) {
            rsvpError.textContent = r.sendError;
            rsvpError.hidden = false;
            showToast(r.sendError);
            return;
        }

        save({ name, attendance: payload.attendance, alcohol: payload.alcohol, date: payload.date, drinks });
        answered.hidden = false;
        openModal({ name, attend, payload });
    }

    submitBtns.forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            submit(btn.dataset.attend === "no" ? "no" : "yes", btn);
        });
    });

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        submit("yes", btnYes);
    });

    /* ------------------------------- модалка ------------------------------ */

    function focusables() {
        return [...modal.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter(
            (el) => !el.disabled && el.offsetParent !== null
        );
    }

    function openModal({ name, attend, payload }) {
        if (modalOpen) return;
        modalSub.textContent = attend === "no" ? r.successSubNo : r.successSubYes;
        modalSummary.innerHTML =
            `<div class="modal__summary-row"><span>${esc(r.successGuestLabel)}</span><span>${esc(name)}</span></div>` +
            `<div class="modal__summary-row"><span>${esc(r.successDrinksLabel)}</span><span>${esc(payload.alcohol)}</span></div>`;

        lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : btnYes;
        modalOpen = true;
        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
        pauseScroll();

        window.setTimeout(() => {
            if (modalOpen && modalOk) modalOk.focus({ preventScroll: true });
        }, reduced ? 30 : 100);

        window.setTimeout(
            () => {
                if (!modalOpen) return;
                const card = modal.querySelector(".modal__card");
                const rect = card.getBoundingClientRect();
                fx.burst(rect.left + rect.width / 2, rect.top + Math.min(rect.height * 0.28, 150), {
                    petals: 18,
                    sparks: 28,
                    spread: 1.15,
                });
            },
            reduced ? 80 : 340
        );
    }

    function closeModal() {
        if (!modalOpen) return;
        modalOpen = false;
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
        resumeScroll();
        if (lastFocus && document.contains(lastFocus)) {
            lastFocus.focus({ preventScroll: true });
        }
        lastFocus = null;
    }

    modalCloseEls.forEach((el) => el.addEventListener("click", closeModal));

    document.addEventListener("keydown", (e) => {
        if (!modalOpen) return;
        if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            closeModal();
            return;
        }
        if (e.key === "Tab") {
            const list = focusables();
            if (!list.length) return;
            const first = list[0];
            const last = list[list.length - 1];
            const current = document.activeElement;
            if (e.shiftKey && (current === first || !modal.contains(current))) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && (current === last || !modal.contains(current))) {
                e.preventDefault();
                first.focus();
            }
        }
    });

    return { closeModal, openModal };
}

export default initRsvp;
