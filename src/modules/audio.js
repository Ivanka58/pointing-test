/* ==========================================================================
   Фоновая музыка — мягкий генеративный эмбиент на Web Audio API.
   Никаких файлов: тёплые пэды (Dmaj9 → Bm9 → Gmaj9 → A6/9) и редкие колокольчики.
   ========================================================================== */

const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

/* Аккорды (MIDI-ноты) */
const CHORDS = [
    [50, 57, 61, 64, 66, 73], // Dmaj9
    [47, 54, 57, 61, 62, 69], // Bm9
    [43, 50, 54, 57, 59, 66], // Gmaj9
    [45, 52, 54, 59, 61, 68], // A6/9
];

/* Колокольчики (высокие ноты пентатоники D maj) */
const BELLS = [587.33, 659.25, 739.99, 880.0, 987.77, 1108.73, 1174.66, 1318.51, 1479.98];

export function createAmbientAudio({ volume = 0.55 } = {}) {
    const AC = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
    let ctx = null;
    let master = null;
    let padBus = null;
    let enabled = false;
    let playing = false;
    let chordTimer = 0;
    let bellTimer = 0;
    let chordIndex = 0;
    let bellSeed = 0;

    const baseVol = Math.max(0.05, Math.min(1, volume)) * 1.6;

    function init() {
        if (ctx || !AC) return !!ctx;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.0001;

        // мягкая «дымка»: лёгкий lowpass на всю шину пэдов
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 1900;
        lp.Q.value = 0.4;

        padBus = ctx.createGain();
        padBus.gain.value = 0.9;

        padBus.connect(lp);
        lp.connect(master);
        master.connect(ctx.destination);
        return true;
    }

    function voice(note, startAt, dur, level = 0.055, type = "sine", pan = 0) {
        const freq = midiToHz(note);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, startAt);
        g.gain.linearRampToValueAtTime(level, startAt + 3.2);
        g.gain.setValueAtTime(level, startAt + dur - 4);
        g.gain.linearRampToValueAtTime(0.0001, startAt + dur);

        if (typeof ctx.createStereoPanner === "function") {
            const p = ctx.createStereoPanner();
            p.pan.value = pan;
            g.connect(p);
            p.connect(padBus);
        } else {
            g.connect(padBus);
        }

        // два слегка расстроенных осциллятора на ноту — тёплый хор
        [-5, 6].forEach((cents, i) => {
            const osc = ctx.createOscillator();
            osc.type = i === 0 ? type : "triangle";
            osc.frequency.value = freq;
            osc.detune.value = cents;
            const og = ctx.createGain();
            og.gain.value = i === 0 ? 0.62 : 0.24;
            osc.connect(og);
            og.connect(g);
            osc.start(startAt);
            osc.stop(startAt + dur + 0.1);
            osc.onended = () => {
                try {
                    og.disconnect();
                } catch (e) {
                    /* noop */
                }
            };
        });
    }

    function playChord(index, at) {
        const chord = CHORDS[index % CHORDS.length];
        const dur = 13;
        chord.forEach((note, i) => {
            const pan = (i / (chord.length - 1) - 0.5) * 0.7;
            // нижние ноты — тише, верхние — прозрачнее
            const lvl = i === 0 ? 0.075 : 0.045 - i * 0.002;
            voice(note, at, dur, lvl, "sine", pan);
        });
    }

    function bell(at) {
        // детерминированная «случайность» — красивые созвучия без резких скачков
        bellSeed = (bellSeed * 9301 + 49297) % 233280;
        const r1 = bellSeed / 233280;
        bellSeed = (bellSeed * 9301 + 49297) % 233280;
        const r2 = bellSeed / 233280;
        const freq = BELLS[(r1 * BELLS.length) | 0];
        const pan = (r2 - 0.5) * 1.1;
        const peak = 0.035 + r2 * 0.02;

        const g = ctx.createGain();
        if (typeof ctx.createStereoPanner === "function") {
            const p = ctx.createStereoPanner();
            p.pan.value = pan;
            g.connect(p);
            p.connect(master);
        } else {
            g.connect(master);
        }

        [
            { mul: 1, lvl: 1, dec: 2.6 },
            { mul: 2.76, lvl: 0.28, dec: 1.4 },
            { mul: 5.4, lvl: 0.1, dec: 0.7 },
        ].forEach((part) => {
            const osc = ctx.createOscillator();
            osc.type = "sine";
            osc.frequency.value = freq * part.mul;
            const og = ctx.createGain();
            og.gain.setValueAtTime(0.0001, at);
            og.gain.linearRampToValueAtTime(peak * part.lvl, at + 0.02);
            og.gain.exponentialRampToValueAtTime(0.0001, at + part.dec);
            osc.connect(og);
            og.connect(g);
            osc.start(at);
            osc.stop(at + part.dec + 0.05);
            osc.onended = () => {
                try {
                    og.disconnect();
                } catch (e) {
                    /* noop */
                }
            };
        });

        // если совсем тихо — вторая нота через терцию для «перезвона»
        if (r2 > 0.45) {
            const osc2 = ctx.createOscillator();
            osc2.type = "sine";
            osc2.frequency.value = freq * 1.5;
            const g2 = ctx.createGain();
            g2.gain.setValueAtTime(0.0001, at + 0.22);
            g2.gain.linearRampToValueAtTime(peak * 0.5, at + 0.26);
            g2.gain.exponentialRampToValueAtTime(0.0001, at + 2.2);
            osc2.connect(g2);
            g2.connect(g);
            osc2.start(at + 0.22);
            osc2.stop(at + 2.3);
        }
    }

    function schedule() {
        if (!ctx || !playing) return;
        const now = ctx.currentTime;
        playChord(chordIndex, now + 0.05);
        chordIndex += 1;
        chordTimer = window.setTimeout(schedule, 9500);
    }

    function scheduleBells() {
        if (!ctx || !playing) return;
        const next = 1400 + Math.random() * 3200;
        bellTimer = window.setTimeout(() => {
            if (playing && ctx && ctx.state === "running") bell(ctx.currentTime + 0.05);
            scheduleBells();
        }, next);
    }

    function clearTimers() {
        if (chordTimer) window.clearTimeout(chordTimer);
        if (bellTimer) window.clearTimeout(bellTimer);
        chordTimer = 0;
        bellTimer = 0;
    }

    function start() {
        if (!AC) return false;
        if (!init()) return false;
        // Сначала включаем флаг: schedule() и scheduleBells() не планируют звук, пока playing === false
        playing = true;
        enabled = true;
        if (ctx.state === "suspended") ctx.resume();
        if (!chordTimer) schedule();
        if (!bellTimer) scheduleBells();
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.linearRampToValueAtTime(baseVol, now + 3.5);
        return true;
    }

    function pause(instant = false) {
        if (!ctx) return;
        playing = false;
        clearTimers();
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.linearRampToValueAtTime(0.0001, now + (instant ? 0.25 : 1.2));
        if (instant) {
            window.setTimeout(() => {
                if (!playing && ctx && ctx.state === "running") ctx.suspend();
            }, 350);
        }
    }

    function toggle() {
        if (playing) {
            pause();
            return false;
        }
        return start();
    }

    function onVisibility() {
        if (!ctx || !enabled) return;
        if (document.hidden) {
            if (ctx.state === "running") ctx.suspend();
        } else if (playing && ctx.state === "suspended") {
            ctx.resume();
        }
    }

    document.addEventListener("visibilitychange", onVisibility);

    return {
        supported: !!AC,
        start,
        pause,
        toggle,
        isPlaying: () => playing,
        destroy() {
            clearTimers();
            document.removeEventListener("visibilitychange", onVisibility);
            if (ctx) ctx.close();
        },
    };
}

export default createAmbientAudio;
