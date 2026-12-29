/* Набор авторских SVG-иконок (тонкая линия, 24×24) */

const STROKE = {
    arrowUpRight: '<path d="M7 17 17 7"/><path d="M8.5 7H17v8.5"/>',
    arrowDown: '<path d="M12 4v16"/><path d="m6 14 6 6 6-6"/>',
    arrowUp: '<path d="M12 20V4"/><path d="m6 10 6-6 6 6"/>',
    arrowRight: '<path d="M4 12h16"/><path d="m14 6 6 6-6 6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    pin: '<path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.6"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    heart:
        '<path d="M12 20.2S4 15.4 4 9.4A4.4 4.4 0 0 1 12 6.9a4.4 4.4 0 0 1 8 2.5c0 6-8 10.8-8 10.8Z"/>',
    rotate:
        '<path d="M12 4.5a7.5 7.5 0 1 1-7.2 5.4"/><path d="M3.5 5v5h5"/>',

    /* Напитки */
    champagne:
        '<path d="M9 3h6l-.9 8.2a2.1 2.1 0 0 1-4.2 0L9 3Z"/><path d="M12 13.3V20"/><path d="M8.5 20h7"/><circle cx="11.2" cy="6.4" r=".55"/><circle cx="13" cy="8.3" r=".55"/>',
    redWine:
        '<path d="M7.5 3.5h9c0 5.2-1.8 8.5-4.5 8.5s-4.5-3.3-4.5-8.5Z"/><path d="M12 12v7.5"/><path d="M8.5 19.5h7"/><path d="M8.2 7.2h7.6"/>',
    whiteWine:
        '<path d="M8.5 3.5h7L16 9a4 4 0 0 1-8 0l.5-5.5Z"/><path d="M12 13v6.5"/><path d="M8.5 19.5h7"/><path d="M9.3 7.2h5.4"/>',
    strong:
        '<path d="M10 3h4v3.2l2.2 3.1V19a1.5 1.5 0 0 1-1.5 1.5h-5.4A1.5 1.5 0 0 1 7.8 19v-9.7L10 6.2V3Z"/><path d="M7.8 12.6h8.4"/><path d="M10 16h4"/>',
    soft:
        '<path d="M7 8h10l-1.2 10.4a1.6 1.6 0 0 1-1.6 1.4H9.8a1.6 1.6 0 0 1-1.6-1.4L7 8Z"/><path d="M13.5 8 16 3"/><path d="M9.2 12.6h5.6"/>',

    /* Программа дня */
    welcome:
        '<g transform="rotate(20 8 12)"><path d="M5 3.5h6l-.8 6.8a2.2 2.2 0 0 1-4.4 0L5 3.5Z"/><path d="M8 12.8v5.7"/><path d="M5.5 18.5h5"/></g>' +
        '<g transform="rotate(-20 16 12)"><path d="M13 3.5h6l-.8 6.8a2.2 2.2 0 0 1-4.4 0L13 3.5Z"/><path d="M16 12.8v5.7"/><path d="M13.5 18.5h5"/></g>',
    ceremony:
        '<circle cx="9" cy="13.6" r="5"/><circle cx="15" cy="13.6" r="5"/><path d="M12 2.6 14 5.4 12 8.2 10 5.4 12 2.6Z" fill="currentColor" stroke="none"/>',
    banquet:
        '<path d="M4.5 17.5h15"/><path d="M6.5 17.5a5.5 5.5 0 0 1 11 0"/><path d="M12 12v-1.4"/><circle cx="12" cy="9.2" r="1.3"/><path d="M9.5 5.2c0 .8 1 .8 1 1.6M13.5 5.2c0 .8 1 .8 1 1.6"/>',
    dance:
        '<path d="M12 2.5v3"/><circle cx="12" cy="13" r="7"/><path d="M5 13h14"/><path d="M12 6v14"/><path d="M7.4 8.6c2.8 1.4 6.4 1.4 9.2 0"/><path d="M7.4 17.4c2.8-1.4 6.4-1.4 9.2 0"/>',

    /* Подарки */
    money:
        '<rect x="3" y="6.5" width="18" height="11" rx="2.2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.6 9.8h.01M17.4 14.2h.01"/>',
    car:
        '<path d="M4 15.5V12l2-4.3A2 2 0 0 1 7.8 6.5h8.4a2 2 0 0 1 1.8 1.2L20 12v3.5"/><path d="M4 12h16"/><circle cx="7.5" cy="16.2" r="1.9"/><circle cx="16.5" cy="16.2" r="1.9"/><path d="M9.4 16.2h5.2"/>',
    house:
        '<path d="M3.5 11.2 12 4l8.5 7.2"/><path d="M5.8 9.8V19a1 1 0 0 0 1 1h10.4a1 1 0 0 0 1-1V9.8"/><circle cx="15.6" cy="12.6" r="1.3"/><path d="M7.4 17c1.1-.7 2.3-.7 3.4 0s2.3.7 3.4 0 2.3-.7 3.4 0"/>',
};

const FILLED = {
    sparkle:
        '<path d="M12 1.8c.7 6 4.2 9.5 10.2 10.2-6 .7-9.5 4.2-10.2 10.2C11.3 16.2 7.8 12.7 1.8 12 7.8 11.3 11.3 7.8 12 1.8Z"/>',
};

export function icon(name, className = "") {
    const filled = FILLED[name];
    const body = filled || STROKE[name] || "";
    const cls = `icon${className ? " " + className : ""}${filled ? " icon--fill" : ""}`;
    if (filled) {
        return `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">${body}</svg>`;
    }
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

/* Декоративная веточка (ботаническая линия) */
export function sprigSVG(className = "") {
    const leaves = [];
    const ys = [78, 128, 176, 226, 276, 326, 368];
    ys.forEach((y, i) => {
        const side = i % 2 === 0 ? 1 : -1;
        const x = 100 + Math.sin(i * 0.85) * 9;
        const rot = side * (36 + (i % 3) * 9);
        const len = 0.82 + (i % 2) * 0.18;
        leaves.push(
            `<path d="M0 0 C 18 -15, 44 -17, 66 -5 C 47 12, 20 13, 0 0Z" transform="translate(${x} ${y}) rotate(${rot}) scale(${len})"/>`
        );
    });
    return `<svg class="sprig ${className}" viewBox="0 0 200 430" fill="currentColor" aria-hidden="true" focusable="false">
        <path d="M100 424 C 88 340, 112 250, 100 160 S 106 60, 100 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        ${leaves.join("")}
    </svg>`;
}

/* Декоративная четырёхлучевая звёздочка */
export function starSVG(className = "") {
    return `<svg class="star ${className}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 0c.8 6.7 4.5 10.4 12 12-7.5 1.6-11.2 5.3-12 12-.8-6.7-4.5-10.4-12-12C7.5 10.4 11.2 6.7 12 0Z"/></svg>`;
}
