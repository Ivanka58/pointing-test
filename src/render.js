/* Шаблоны разметки. Вся информация берётся из config.js */

import { icon, sprigSVG, starSVG } from "./icons.js";

/* ------------------------------ утилиты ------------------------------- */

export const esc = (value = "") =>
    String(value).replace(/[&<>"']/g, (ch) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    }[ch]));

export const pad2 = (n) => String(n).padStart(2, "0");

export function dateParts(c) {
    const d = c.date;
    return {
        day: pad2(d.day),
        month: pad2(d.month),
        monthName: d.monthName,
        monthUpper: d.monthNameUpper,
        year: String(d.year),
        yearShort: String(d.year).slice(-2),
        long: `${d.day} ${d.monthName} ${d.year}`,
        dots: `${pad2(d.day)} · ${pad2(d.month)} · ${d.year}`,
        dashes: `${pad2(d.day)} — ${pad2(d.month)} — ${String(d.year).slice(-2)}`,
        slashes: `${pad2(d.day)} / ${pad2(d.month)} / ${d.year}`,
    };
}

/* Склонение: plural(3, ["день", "дня", "дней"]) → "дня" */
export function plural(n, forms) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return forms[0];
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
    return forms[2];
}

/* Разбивка на буквы для анимации (маска на строку + подъём букв) */
export function chars(text, start = 0) {
    return [...String(text)]
        .map((ch, i) => {
            const display = ch === " " ? "&nbsp;" : esc(ch);
            return `<span class="ch" style="--i:${start + i}"><span class="ch__in">${display}</span></span>`;
        })
        .join("");
}

// Акцентную строку (золотой градиент через background-clip: text) нельзя дробить
// на анимируемые по одной буквы: трансформированные слои .ch__in не участвуют в
// отсечении фона по тексту, и буквы становятся прозрачными (видны только при
// выделении). Поэтому акцентная строка — обычный текст, а «выезжает» целиком.
const headingLine = (text, accent = false) =>
    accent
        ? `<span class="mask"><span class="line-inner is-accent">${esc(text)}</span></span>`
        : `<span class="mask"><span class="line-inner">${chars(text)}</span></span>`;

/* ======================================================================
   ПЕРВЫЙ ЭКРАН — ПРИГЛАШЕНИЕ
   ====================================================================== */

export function renderInvite(c) {
    const d = dateParts(c);
    const inv = c.invite;

    return `
    <div class="invite__bg" aria-hidden="true">
        <span class="invite__orb invite__orb--1"></span>
        <span class="invite__orb invite__orb--2"></span>
        <span class="invite__beam invite__beam--1"></span>
        <span class="invite__beam invite__beam--2"></span>
        <span class="invite__vignette"></span>
    </div>

    <canvas id="hero-canvas" class="invite__canvas" aria-hidden="true"></canvas>

    <div class="invite__fallback" aria-hidden="true">
        <span class="invite__fallback-halo"></span>
        <span class="invite__fallback-ring invite__fallback-ring--1"></span>
        <span class="invite__fallback-ring invite__fallback-ring--2"></span>
        <span class="invite__fallback-gem"></span>
        ${starSVG("invite__fallback-star invite__fallback-star--1")}
        ${starSVG("invite__fallback-star invite__fallback-star--2")}
        ${starSVG("invite__fallback-star invite__fallback-star--3")}
    </div>

    <header class="invite__top">
        <span class="invite__top-left intro-fade">${esc(inv.topLeft)}</span>
        <span class="invite__top-right intro-fade">${d.day} / ${d.month} / ${d.year}</span>
    </header>

    <aside class="invite__side invite__side--left intro-fade" aria-hidden="true">
        ${inv.sideLeft.map((l) => `<span>${esc(l)}</span>`).join("")}
    </aside>
    <aside class="invite__side invite__side--right intro-fade" aria-hidden="true">
        ${inv.sideRight.map((l) => `<span>${esc(l)}</span>`).join("")}
    </aside>

    <div class="invite__content">
        <p class="invite__eyebrow intro-fade">
            <span class="invite__eyebrow-line" aria-hidden="true"></span>
            <span>${esc(inv.eyebrow)}</span>
        </p>

        <h1 class="invite__names" aria-label="${esc(c.couple.bride)} и ${esc(c.couple.groom)}">
            <span class="invite__name invite__name--bride" aria-hidden="true">${chars(c.couple.bride, 0)}</span>
            <span class="invite__amp" aria-hidden="true"><span class="invite__amp-in">&amp;</span></span>
            <span class="invite__name invite__name--groom" aria-hidden="true">${chars(c.couple.groom, 12)}</span>
        </h1>

        <div class="invite__date intro-fade" aria-label="${esc(d.long)}">
            <span class="invite__date-rule" aria-hidden="true"></span>
            <span class="invite__date-item invite__date-day">${d.day}</span>
            <span class="invite__date-dot" aria-hidden="true"></span>
            <span class="invite__date-item invite__date-month">${esc(d.monthUpper)}</span>
            <span class="invite__date-dot" aria-hidden="true"></span>
            <span class="invite__date-item invite__date-year">${d.year}</span>
            <span class="invite__date-rule" aria-hidden="true"></span>
        </div>

        <p class="invite__question intro-fade">${esc(inv.question)}</p>

        <div class="invite__actions">
            <button type="button" id="btn-yes" class="btn btn--gold btn--lg invite__yes intro-fade" data-magnetic data-cursor="hover">
                <span class="btn__shine" aria-hidden="true"></span>
                <span class="btn__label">${esc(inv.yesLabel)}</span>
                <span class="btn__icon">${icon("arrowUpRight")}</span>
            </button>
            <button type="button" id="btn-no" class="btn btn--ghost invite__no intro-fade" data-cursor="hover">
                <span class="btn__label">${esc(inv.noLabel)}</span>
            </button>
        </div>
    </div>

    <div class="invite__bottom intro-fade">
        <div class="invite__bottom-main">${esc(inv.bottomMain)} <strong>${esc(c.couple.monogram)}</strong> ${d.dashes}</div>
        <small>${esc(inv.bottomSmall)}</small>
    </div>

    <div class="invite__badge intro-fade" aria-hidden="true">
        <svg class="invite__badge-svg" viewBox="0 0 140 140">
            <defs>
                <path id="invite-badge-circle" d="M70,70 m-53,0 a53,53 0 1,1 106,0 a53,53 0 1,1 -106,0"/>
            </defs>
            <text><textPath href="#invite-badge-circle" startOffset="0">${esc(inv.badgeText)}</textPath></text>
        </svg>
        <span class="invite__badge-icon">${icon("arrowDown")}</span>
    </div>
    `;
}

/* ======================================================================
   ОСНОВНОЙ САЙТ
   ====================================================================== */

function introTemplate(c) {
    const d = dateParts(c);
    const s = c.intro;
    const cd = s.countdown;

    const cards = s.collage
        .map(
            (img, i) => `
        <figure class="collage__card collage__card--${i + 1}" data-collage-card>
            <span class="collage__tape" aria-hidden="true"></span>
            <div class="collage__frame">
                <img src="${esc(img.src)}" alt="${esc(img.alt)}" draggable="false" decoding="async">
            </div>
            <figcaption>${esc(img.caption)}</figcaption>
        </figure>`
        )
        .join("");

    const units = ["days", "hours", "minutes", "seconds"];
    const cell = (u, i) => `
        <div class="countdown__cell">
            <span class="countdown__num" data-unit="${u}">00</span>
            <span class="countdown__label" data-unit-label="${u}">${esc(cd.units[u][2])}</span>
        </div>${i < units.length - 1 ? '<span class="countdown__sep" aria-hidden="true">:</span>' : ""}`;

    return `
    <section id="guests" class="section intro" data-section data-nav-theme="light">
        <div class="intro__deco" aria-hidden="true">
            <span class="intro__amp">&amp;</span>
            ${sprigSVG("intro__sprig intro__sprig--left")}
            ${sprigSVG("intro__sprig intro__sprig--right")}
            ${starSVG("intro__star intro__star--1")}
            ${starSVG("intro__star intro__star--2")}
        </div>

        <div class="container intro__inner">
            <div class="intro__head">
                <p class="label" data-reveal>
                    <span class="label__num">${esc(s.number)}</span>
                    <span class="label__line" aria-hidden="true"></span>
                    <span>${esc(s.labelText)}</span>
                </p>
                <h2 class="display intro__title" aria-label="${esc(s.titleLines.join(" "))}">
                    ${s.titleLines
                        .map((line, i) => headingLine(line, i === 1) .replace('class="mask"', `class="mask intro__title-line intro__title-line--${i + 1}"`))
                        .join("")}
                </h2>
            </div>

            <div class="intro__lead">
                <p class="intro__text" data-words>${esc(s.text)}</p>
                <span class="intro__hand" aria-hidden="true">с любовью, ${esc(c.couple.bride)} и ${esc(c.couple.groom)}</span>
            </div>

            <div class="collage" aria-label="Детали свадьбы">
                <div class="collage__stage">
                    ${cards}
                    ${starSVG("collage__star collage__star--1")}
                    ${starSVG("collage__star collage__star--2")}
                    ${starSVG("collage__star collage__star--3")}
                </div>
            </div>

            <div class="countdown" id="countdown">
                <div class="countdown__live">
                    <p class="countdown__title" data-reveal>${esc(cd.title)}</p>
                    <div class="countdown__grid" role="timer" aria-live="off">
                        ${units.map(cell).join("")}
                    </div>
                </div>
                <div class="countdown__passed" hidden>
                    <p class="countdown__passed-title">${esc(cd.passedTitle)}</p>
                    <p class="countdown__passed-text">${esc(cd.passedText)}</p>
                    <p class="countdown__passed-date">${esc(d.dots)}</p>
                </div>
            </div>
        </div>
    </section>

    ${marqueeTemplate(s.marquee)}`;
}

function marqueeTemplate(items) {
    const group = items
        .map((item, i) => {
            if (item === "&" || item === "✦") {
                return `<span class="marquee__sep" aria-hidden="true">${esc(item)}</span>`;
            }
            const outline = i % 4 === 2 || i % 4 === 6;
            return `<span class="marquee__item${outline ? " marquee__item--outline" : ""}">${esc(item)}</span>`;
        })
        .join("");
    return `
    <div class="marquee" aria-hidden="true">
        <div class="marquee__track" data-marquee-track>
            <div class="marquee__group" data-marquee-group>${group.repeat(4)}</div>
            <div class="marquee__group" data-marquee-group>${group.repeat(4)}</div>
        </div>
    </div>`;
}

function programTemplate(c) {
    const p = c.program;
    const d = dateParts(c);

    const cards = p.items
        .map(
            (it, i) => `
        <article class="pcard pcard--${i + 1}" data-pcard>
            <span class="pcard__glow" aria-hidden="true"></span>
            <div class="pcard__top">
                <span class="pcard__icon">${icon(it.icon)}</span>
                <span class="pcard__num" aria-hidden="true">0${i + 1}</span>
            </div>
            <div class="pcard__body">
                <p class="pcard__time">${esc(it.time)}</p>
                <h3 class="pcard__title">${esc(it.title)}</h3>
                <p class="pcard__text">${esc(it.text)}</p>
            </div>
            <div class="pcard__foot" aria-hidden="true">
                <span class="pcard__line"></span>
                <span>${esc(c.couple.monogram)} · ${d.dots}</span>
            </div>
        </article>`
        )
        .join("");

    return `
    <section id="program" class="section program" data-section data-nav-theme="dark">
        <div class="program__bg" aria-hidden="true"></div>
        <div class="program__pin">
            <span class="program__ghost" aria-hidden="true">PROGRAM</span>

            <div class="program__layout">
                <div class="program__aside">
                    <p class="label label--on-dark" data-reveal>
                        <span class="label__num">${esc(p.number)}</span>
                        <span class="label__line" aria-hidden="true"></span>
                        <span>${esc(p.labelText)}</span>
                    </p>
                    <h2 class="display program__title" aria-label="${esc(p.titleLines.join(" "))}">
                        ${p.titleLines.map((line, i) => headingLine(line, i === 1)).join("")}
                    </h2>

                    <div class="program__meta">
                        <div class="program__badge" aria-hidden="true">
                            <svg class="program__badge-svg" viewBox="0 0 140 140">
                                <defs>
                                    <path id="program-badge-circle" d="M70,70 m-54,0 a54,54 0 1,1 108,0 a54,54 0 1,1 -108,0"/>
                                </defs>
                                <text><textPath href="#program-badge-circle" startOffset="0">${esc(p.circleText)}</textPath></text>
                            </svg>
                            <span class="program__badge-center">${starSVG("")}</span>
                        </div>
                        <div class="program__status">
                            <p class="program__count" aria-hidden="true"><b id="program-current">01</b><span>/ 0${p.items.length}</span></p>
                            <p class="program__hint program__hint--desktop">${esc(p.hintDesktop)}</p>
                            <p class="program__hint program__hint--mobile">${esc(p.hintMobile)}</p>
                        </div>
                    </div>

                    <div class="program__progress program__progress--desktop" aria-hidden="true">
                        <span id="program-progress-bar"></span>
                    </div>
                </div>

                <div class="program__viewport">
                    <div class="program__track" id="program-track">
                        ${cards}
                    </div>
                </div>
            </div>
        </div>
    </section>`;
}

function locationTemplate(c) {
    const l = c.location;

    return `
    <section id="location" class="section location" data-section data-nav-theme="light">
        <div class="container location__grid">
            <div class="location__visual">
                <span class="location__frame" aria-hidden="true"></span>
                <div class="location__media" data-tilt>
                    <div class="location__img-wrap">
                        <img class="location__img" src="${esc(l.image)}" alt="${esc(l.imageAlt)}" loading="lazy" decoding="async" draggable="false">
                    </div>
                    <span class="location__shade" aria-hidden="true"></span>
                    <span class="location__badge">${esc(l.imageBadge)}</span>
                    <span class="location__chip">${icon("clock")}<span>${esc(l.chip)}</span></span>
                    <span class="location__shine" aria-hidden="true"></span>
                </div>
                <div class="location__seal" aria-hidden="true">
                    <svg viewBox="0 0 120 120" class="location__seal-svg">
                        <defs>
                            <path id="location-seal-circle" d="M60,60 m-45,0 a45,45 0 1,1 90,0 a45,45 0 1,1 -90,0"/>
                        </defs>
                        <text><textPath href="#location-seal-circle" startOffset="0">· OUR PLACE · ${esc(c.couple.monogram)} · ${dateParts(c).dots} </textPath></text>
                    </svg>
                    <span class="location__seal-center">${icon("heart")}</span>
                </div>
                ${starSVG("location__star location__star--1")}
                ${starSVG("location__star location__star--2")}
            </div>

            <div class="location__content">
                <p class="label" data-reveal>
                    <span class="label__num">${esc(l.number)}</span>
                    <span class="label__line" aria-hidden="true"></span>
                    <span>${esc(l.labelText)}</span>
                </p>
                <h2 class="display location__title" aria-label="${esc(l.titleLines.join(" "))}">
                    ${l.titleLines.map((line, i) => headingLine(line, i === 1)).join("")}
                </h2>

                <p class="location__small" data-reveal>${esc(l.small)}</p>
                <h3 class="location__name" data-reveal>${esc(l.name)}</h3>
                <p class="location__address" data-reveal>
                    <span class="location__address-icon">${icon("pin")}</span>
                    <span>${l.addressLines.map(esc).join("<br>")}</span>
                </p>
                <p class="location__note" data-reveal>${esc(l.note)}</p>

                <div class="location__actions" data-reveal>
                    <a class="btn btn--gold" href="${esc(l.mapUrl)}" target="_blank" rel="noopener noreferrer" data-magnetic data-cursor="hover">
                        <span class="btn__shine" aria-hidden="true"></span>
                        <span class="btn__label">${esc(l.routeLabel)}</span>
                        <span class="btn__icon">${icon("arrowUpRight")}</span>
                    </a>
                    <button type="button" class="btn btn--ghost-dark" id="copy-address" data-copy="${esc(l.addressFull)}" data-cursor="hover">
                        <span class="btn__label">${esc(l.copyLabel)}</span>
                        <span class="btn__icon">${icon("copy")}</span>
                    </button>
                </div>

                <div class="map" aria-hidden="true">
                    <svg class="map__svg" viewBox="0 0 560 250" fill="none">
                        <defs>
                            <pattern id="map-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                                <path d="M28 0H0V28" stroke="currentColor" stroke-opacity=".16" stroke-width=".6"/>
                            </pattern>
                            <linearGradient id="map-pin-grad" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0" stop-color="#f6e6c4"/>
                                <stop offset="1" stop-color="#c99a4e"/>
                            </linearGradient>
                        </defs>
                        <rect width="560" height="250" fill="url(#map-grid)" opacity=".55"/>
                        <g class="map__streets" stroke="currentColor" stroke-opacity=".22" stroke-width="1.2" stroke-linecap="round">
                            <path d="M-20 70 C 90 62, 170 92, 260 82 S 430 50, 580 74"/>
                            <path d="M-20 160 C 100 148, 190 178, 300 166 S 470 132, 580 156"/>
                            <path d="M60 -10 C 74 60, 56 150, 86 260"/>
                            <path d="M250 -10 C 238 70, 260 160, 236 260"/>
                            <path d="M410 -10 C 426 70, 400 170, 436 260"/>
                            <path d="M120 250 C 190 170, 280 100, 360 40"/>
                        </g>
                        <path class="map__river" d="M-20 214 C 120 196, 220 236, 340 218 S 500 200, 580 216" stroke="#8e9a7e" stroke-opacity=".22" stroke-width="16" stroke-linecap="round"/>
                        <path class="map__river" d="M-20 214 C 120 196, 220 236, 340 218 S 500 200, 580 216" stroke="#ecd3a0" stroke-opacity=".25" stroke-width="1" stroke-linecap="round"/>

                        <path id="map-route-solid" class="map__route" d="M86 176 C 140 150, 150 104, 214 120 S 318 156, 360 118 S 396 96, 418 92" stroke="url(#map-pin-grad)" stroke-width="2.6" stroke-linecap="round"/>
                        <path id="map-route-dots" class="map__route-dots" d="M86 176 C 140 150, 150 104, 214 120 S 318 156, 360 118 S 396 96, 418 92" stroke="#fff3d6" stroke-width="2.4" stroke-linecap="round"/>

                        <g class="map__origin" transform="translate(86 176)">
                            <circle class="map__origin-pulse" r="6"/>
                            <circle class="map__origin-dot" r="4.2"/>
                        </g>
                        <text class="map__label" x="86" y="203" text-anchor="middle">${esc(l.mapStart)}</text>

                        <g class="map__dest" transform="translate(418 92)">
                            <circle class="map__dest-pulse" r="14"/>
                            <circle class="map__dest-pulse map__dest-pulse--2" r="14"/>
                            <path class="map__pin" d="M0 10 C -3 3, -13 -5, -13 -15 A13 13 0 1 1 13 -15 C 13 -5, 3 3, 0 10Z" fill="url(#map-pin-grad)"/>
                            <path class="map__pin-heart" d="M0 -11.2 C -1.8 -14.4, -6.6 -13.4, -6.6 -9.8 C -6.6 -6.4, 0 -2.2, 0 -2.2 C 0 -2.2, 6.6 -6.4, 6.6 -9.8 C 6.6 -13.4, 1.8 -14.4, 0 -11.2Z" fill="#0b1a16"/>
                        </g>
                        <text class="map__label map__label--dest" x="418" y="128" text-anchor="middle">${esc(l.mapEnd)}</text>

                        <g class="map__compass" transform="translate(40 40)" stroke="currentColor" stroke-opacity=".55" stroke-width="1.1">
                            <circle r="15" stroke-opacity=".25"/>
                            <path d="M0 -9 L3.4 4 L0 1.8 L-3.4 4 Z" fill="currentColor" stroke="none"/>
                            <text x="0" y="-20" text-anchor="middle" font-size="7" fill="currentColor" stroke="none" letter-spacing="1">N</text>
                        </g>
                    </svg>
                    <div class="map__legend">
                        <span class="map__legend-dot" aria-hidden="true"></span>
                        <span>${esc(l.mapLabel)}</span>
                        <span class="map__legend-time">${icon("clock")}<span>${esc(l.chip)}</span></span>
                    </div>
                </div>
            </div>
        </div>
    </section>`;
}

function dresscodeTemplate(c) {
    const s = c.dresscode;
    return `
    <section id="dresscode" class="section dresscode" data-section data-nav-theme="dark">
        <div class="dresscode__bg" aria-hidden="true"></div>
        <div class="container dresscode__inner">
            <div class="dresscode__content">
                <p class="label label--on-dark" data-reveal>
                    <span class="label__num">${esc(s.number)}</span>
                    <span class="label__line" aria-hidden="true"></span>
                    <span>${esc(s.labelText)}</span>
                </p>
                <h2 class="display dresscode__title" aria-label="${esc(s.titleLines.join(" "))}">
                    ${s.titleLines
                        .map((line, i) =>
                            i === 1
                                ? `<span class="mask"><span class="line-inner is-accent shine-text">${esc(line)}</span></span>`
                                : headingLine(line, false)
                        )
                        .join("")}
                </h2>
                <p class="dresscode__text" data-words>${esc(s.text)}</p>

                <div class="dresscode__tags" role="list">
                    ${s.tags
                        .map(
                            (t, i) => `
                    <span class="tag" role="listitem" data-tag style="--i:${i}">
                        <span class="tag__dot" aria-hidden="true"></span>
                        <span class="tag__label">${esc(t)}</span>
                        <span class="tag__shine" aria-hidden="true"></span>
                    </span>`
                        )
                        .join("")}
                </div>

                <p class="dresscode__note">
                    <span class="dresscode__note-text">${esc(s.note)}</span>
                    <svg class="dresscode__scribble" viewBox="0 0 260 16" preserveAspectRatio="none" aria-hidden="true">
                        <path d="M4 10 C 44 3, 76 14, 116 8 S 196 3, 256 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                </p>
            </div>

            <div class="dresscode__disco">
                <div class="disco" id="disco">
                    <span class="disco__halo" aria-hidden="true"></span>
                    <canvas id="disco-canvas" class="disco__canvas" data-cursor="grab" aria-hidden="true"></canvas>
                    <div class="disco__fallback" aria-hidden="true">
                        <span class="disco__fallback-ball"></span>
                        <span class="disco__fallback-beam"></span>
                    </div>
                    <div class="disco__hint">
                        ${icon("rotate")}
                        <span>${esc(s.hint)}</span>
                    </div>
                </div>
            </div>
        </div>
    </section>`;
}

function giftsTemplate(c) {
    const s = c.gifts;
    return `
    <section id="gifts" class="section gifts" data-section data-nav-theme="light">
        <div class="gifts__bg" aria-hidden="true">
            ${starSVG("gifts__star gifts__star--1")}
            ${starSVG("gifts__star gifts__star--2")}
        </div>
        <div class="container">
            <div class="gifts__head">
                <div class="gifts__head-left">
                    <p class="label" data-reveal>
                        <span class="label__num">${esc(s.number)}</span>
                        <span class="label__line" aria-hidden="true"></span>
                        <span>${esc(s.labelText)}</span>
                    </p>
                    <h2 class="display gifts__title" aria-label="${esc(s.titleLines.join(" "))}">
                        ${s.titleLines.map((line, i) => headingLine(line, i === 1)).join("")}
                    </h2>
                </div>
                <div class="gifts__head-right">
                    <p class="gifts__intro" data-reveal>${esc(s.intro)}</p>
                    <p class="gifts__desc" data-reveal>${esc(s.description)}</p>
                </div>
            </div>

            <div class="gifts__grid">
                ${s.items
                    .map(
                        (g, i) => `
                <article class="gift gift--${i + 1}" data-tilt data-reveal style="--i:${i}">
                    <span class="gift__glare" aria-hidden="true"></span>
                    <div class="gift__top">
                        <span class="gift__icon">${icon(g.icon)}</span>
                        <span class="gift__num" aria-hidden="true">${esc(g.num)}</span>
                    </div>
                    <div class="gift__bottom">
                        <h3 class="gift__title">${esc(g.title)}</h3>
                        <p class="gift__note">${esc(g.note)}</p>
                    </div>
                    <span class="gift__ring" aria-hidden="true"></span>
                </article>`
                    )
                    .join("")}
            </div>

            <div class="gifts__joke">
                <p class="gifts__joke-text" data-reveal>${esc(s.joke)}</p>
                <button type="button" class="gifts__more" id="gifts-more" aria-expanded="false" aria-controls="gifts-serious" data-cursor="hover">
                    <span>${esc(s.seriousLabel)}</span>
                    ${icon("arrowDown")}
                </button>
                <div class="gifts__serious" id="gifts-serious" hidden>
                    <p>${esc(s.seriousText)}</p>
                </div>
            </div>
        </div>
    </section>`;
}

function rsvpTemplate(c) {
    const r = c.rsvp;
    return `
    <section id="rsvp" class="section rsvp" data-section data-nav-theme="dark">
        <div class="rsvp__bg" aria-hidden="true">
            <span class="rsvp__ring rsvp__ring--1"></span>
            <span class="rsvp__ring rsvp__ring--2"></span>
            <span class="rsvp__ring rsvp__ring--3"></span>
        </div>

        <div class="container rsvp__inner">
            <div class="rsvp__head">
                <p class="label label--on-dark" data-reveal>
                    <span class="label__num">${esc(r.number)}</span>
                    <span class="label__line" aria-hidden="true"></span>
                    <span>${esc(r.labelText)}</span>
                </p>
                <h2 class="display rsvp__title" aria-label="${esc(r.titleLines.join(" "))}">
                    ${r.titleLines.map((line, i) => headingLine(line, i === 1)).join("")}
                </h2>
                <p class="rsvp__lead" data-reveal>${esc(r.text)}</p>
            </div>

            <form id="rsvp-form" class="rsvp__card" novalidate>
                <div class="rsvp__col rsvp__col--drinks">
                    <div class="rsvp__block-head">
                        <h3>${esc(r.drinksTitle)}</h3>
                        <p>${esc(r.drinksSubtitle)}</p>
                    </div>
                    <div class="drinks" role="group" aria-label="${esc(r.drinksTitle)}">
                        ${r.drinks
                            .map(
                                (d) => `
                        <label class="drink${d.wide ? " drink--wide" : ""}" data-cursor="hover">
                            <input type="checkbox" name="alcohol" value="${esc(d.label)}" data-drink-id="${esc(d.id)}">
                            <span class="drink__box">
                                <span class="drink__icon">${icon(d.icon)}</span>
                                <span class="drink__name">${esc(d.label)}</span>
                                <span class="drink__check" aria-hidden="true">${icon("check")}</span>
                            </span>
                        </label>`
                            )
                            .join("")}
                    </div>
                </div>

                <div class="rsvp__col rsvp__col--guest">
                    <div class="field">
                        <label for="guest-name" class="field__label">${esc(r.nameLabel)}</label>
                        <div class="field__control">
                            <input type="text" id="guest-name" name="guest-name" class="field__input" placeholder="${esc(r.namePlaceholder)}" autocomplete="name" maxlength="80" aria-describedby="name-error">
                            <span class="field__line" aria-hidden="true"></span>
                        </div>
                        <p class="field__error" id="name-error" role="alert" hidden>${esc(r.nameError)}</p>
                    </div>

                    <p class="rsvp__answered" id="rsvp-answered" hidden>${icon("check")}<span>${esc(r.alreadyAnswered)}</span></p>

                    <div class="rsvp__actions">
                        <button type="submit" class="btn btn--gold btn--block" id="btn-attend-yes" data-attend="yes" data-cursor="hover">
                            <span class="btn__shine" aria-hidden="true"></span>
                            <span class="btn__label">${esc(r.attendYes)}</span>
                            <span class="btn__icon">${icon("arrowUpRight")}</span>
                            <span class="btn__spinner" aria-hidden="true"></span>
                        </button>
                        <button type="submit" class="btn btn--ghost btn--block" id="btn-attend-no" data-attend="no" data-cursor="hover">
                            <span class="btn__label">${esc(r.attendNo)}</span>
                            <span class="btn__spinner" aria-hidden="true"></span>
                        </button>
                    </div>

                    <p class="rsvp__note">${esc(r.note)}</p>
                </div>

                <p class="rsvp__error" id="rsvp-error" role="alert" hidden></p>
            </form>
        </div>
    </section>`;
}

function footerTemplate(c) {
    const f = c.footer;
    const d = dateParts(c);
    return `
    <footer class="footer" id="footer" data-section data-nav-theme="dark">
        <div class="footer__watermark" aria-hidden="true">${esc(c.couple.monogramBig)}</div>
        <div class="container footer__inner">
            <span class="footer__amp" data-reveal aria-hidden="true">&amp;</span>
            <h2 class="footer__names" aria-label="${esc(c.couple.bride)} и ${esc(c.couple.groom)}">
                <span class="mask"><span class="line-inner" data-footer-line>${esc(c.couple.bride)}</span></span>
                <span class="mask"><span class="line-inner is-accent" data-footer-line>&amp; ${esc(c.couple.groom)}</span></span>
            </h2>
            <p class="footer__date" data-reveal>${d.dots}</p>
            <span class="footer__love" data-reveal>${esc(f.withLove)}</span>

            <div class="footer__actions" data-reveal>
                <button type="button" class="btn btn--ghost footer__reopen" id="reopen-invite" data-cursor="hover">
                    ${icon("heart")}
                    <span class="btn__label">${esc(f.reopenLabel)}</span>
                </button>
                <button type="button" class="footer__top" id="back-to-top" aria-label="${esc(f.backToTopLabel)}" data-cursor="hover">
                    ${icon("arrowUp")}
                </button>
            </div>
        </div>
        <div class="footer__bottom">
            <span>© ${c.date.year} ${esc(c.couple.bride)} &amp; ${esc(c.couple.groom)}</span>
            <span>${esc(f.bottomNote)}</span>
        </div>
    </footer>`;
}

function headerTemplate(c) {
    const d = dateParts(c);
    return `
    <div class="scroll-progress" aria-hidden="true"><span id="scroll-progress-bar"></span></div>

    <header class="site-header" id="site-header">
        <div class="site-header__inner">
            <a href="#guests" class="site-header__logo" data-nav="#guests" aria-label="${esc(c.couple.bride)} и ${esc(c.couple.groom)} — к началу">
                <span>${esc(c.couple.bride[0])}</span><i>&amp;</i><span>${esc(c.couple.groom[0])}</span>
            </a>

            <nav class="site-nav" aria-label="Разделы сайта">
                ${c.nav
                    .map(
                        (n) => `<a href="#${esc(n.id)}" class="site-nav__link" data-nav="#${esc(n.id)}"><span>${esc(n.label)}</span></a>`
                    )
                    .join("")}
            </nav>

            <div class="site-header__actions">
                <button type="button" id="sound-toggle" class="sound-btn" aria-pressed="false" aria-label="Включить музыку" data-cursor="hover">
                    <span class="sound-btn__bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
                    <span class="sound-btn__text">Звук</span>
                </button>
                <button type="button" id="menu-toggle" class="menu-btn" aria-label="Открыть меню" aria-expanded="false" aria-controls="menu" data-cursor="hover">
                    <span></span><span></span>
                </button>
            </div>
        </div>
    </header>

    <div id="menu" class="menu" aria-hidden="true">
        <div class="menu__bg" aria-hidden="true"></div>
        <nav class="menu__nav" aria-label="Мобильное меню">
            ${c.nav
                .map(
                    (n, i) => `
            <a href="#${esc(n.id)}" class="menu__link" data-nav="#${esc(n.id)}">
                <span class="menu__num" aria-hidden="true">0${i + 1}</span>
                <span class="menu__label">${esc(n.label)}</span>
                <span class="menu__arrow" aria-hidden="true">${icon("arrowUpRight")}</span>
            </a>`
                )
                .join("")}
        </nav>
        <div class="menu__foot">
            <span>${d.dots}</span>
            <span>${esc(c.couple.bride)} &amp; ${esc(c.couple.groom)}</span>
        </div>
    </div>`;
}

function dotsTemplate(c) {
    return `
    <nav class="section-dots" aria-label="Навигация по разделам">
        ${c.nav
            .map(
                (n, i) => `
        <a class="section-dots__item" href="#${esc(n.id)}" data-nav="#${esc(n.id)}" data-dot="${esc(n.id)}" aria-label="${esc(n.label)}">
            <span class="section-dots__label">${esc(n.label)}</span>
            <span class="section-dots__dot" aria-hidden="true"></span>
        </a>`
            )
            .join("")}
    </nav>`;
}

function modalTemplate(c) {
    const r = c.rsvp;
    return `
    <div id="rsvp-modal" class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-text" aria-hidden="true">
        <div class="modal__backdrop" data-modal-close></div>
        <div class="modal__card" role="document">
            <button type="button" class="modal__close" data-modal-close aria-label="Закрыть окно">
                ${icon("close")}
            </button>

            <div class="modal__art" aria-hidden="true">
                <svg class="modal__seal" viewBox="0 0 120 120" fill="none">
                    <circle class="modal__seal-glow" cx="60" cy="60" r="50"/>
                    <circle class="modal__seal-ring" cx="60" cy="60" r="52"/>
                    <circle class="modal__seal-ring modal__seal-ring--2" cx="60" cy="60" r="43"/>
                    <path class="modal__seal-check" d="M38 61 L53 76 L83 45"/>
                </svg>
                ${starSVG("modal__spark modal__spark--1")}
                ${starSVG("modal__spark modal__spark--2")}
                ${starSVG("modal__spark modal__spark--3")}
                ${starSVG("modal__spark modal__spark--4")}
            </div>

            <p class="modal__eyebrow">RSVP</p>
            <h3 class="modal__title" id="modal-title">${esc(r.successTitle)}</h3>
            <p class="modal__text" id="modal-text">${esc(r.successText)}</p>
            <p class="modal__sub" id="modal-sub"></p>
            <div class="modal__summary" id="modal-summary"></div>

            <button type="button" class="btn btn--gold modal__ok" data-modal-close data-cursor="hover">
                <span class="btn__label">${esc(r.successClose)}</span>
                <span class="btn__icon">${icon("arrowUpRight")}</span>
            </button>
        </div>
    </div>`;
}

export function renderExperience(c) {
    return `
    ${headerTemplate(c)}

    <main id="main" class="main">
        ${introTemplate(c)}
        ${programTemplate(c)}
        ${locationTemplate(c)}
        ${dresscodeTemplate(c)}
        ${giftsTemplate(c)}
        ${rsvpTemplate(c)}
        ${footerTemplate(c)}
    </main>

    ${dotsTemplate(c)}
    ${modalTemplate(c)}`;
}
