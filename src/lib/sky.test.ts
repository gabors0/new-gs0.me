import assert from "node:assert/strict";
import { test } from "node:test";
import {
    budapestSun, encodeGamma, horizonInk, legibility, overcast, phaseMinute, PHASES, phaseSky, skyAt, STOPS, sunHeight, toLinearRgb, toOklch,
    type Sky,
} from "./sky.ts";

type Rgb = number[];

const luminance = (rgb: Rgb) => {
    const [r, g, b] = rgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const over = (bg: Rgb, value: number, alpha: number) =>
    bg.map((v) => v * (1 - alpha) + value * alpha);
const whiteContrast = (bg: Rgb, alpha: number) =>
    (luminance(over(bg, 1, alpha)) + 0.05) / (luminance(bg) + 0.05);

function colorAt(sky: Sky, percent: number): Rgb {
    const i = Math.max(1, STOPS.findIndex((stop) => stop >= percent));
    const t = (percent - STOPS[i - 1]) / (STOPS[i] - STOPS[i - 1]);
    const lab = sky[i - 1].map((v, c) => v + (sky[i][c] - v) * t);
    return toLinearRgb(lab as Sky[number]).map(encodeGamma);
}

function assertReadable(sky: Sky, label: string) {
    const { panel, dim, soft, hint, spotlight } = legibility(sky);
    const check = (bg: Rgb, alpha: number, what: string) => {
        const ratio = whiteContrast(bg, alpha);
        assert.ok(ratio >= 4.5, `${label}: ${what} is ${ratio.toFixed(2)}:1`);
    };
    // The nav sits directly on the top of the sky.
    for (let y = 0; y <= 15; y += 5) {
        check(colorAt(sky, y), dim, `dim nav text at ${y}%`);
        check(colorAt(sky, y), hint, `nav hint at ${y}%`);
    }
    // The swatch on the about page: large text (3:1), one line per half of the sky.
    // Digits fill the middle of each line; its outer edges are leading.
    for (const y of [10, 20, 30, 40, 60, 70, 80, 90]) {
        const bg = colorAt(sky, y);
        const white = y <= 50 || horizonInk(sky) === "white";
        const ratio = white ? whiteContrast(bg, 1) : (luminance(bg) + 0.05) / 0.05;
        assert.ok(ratio >= 3, `${label}: swatch text at ${y}% is ${ratio.toFixed(2)}:1`);
    }
    // Everything else sits on a panel, possibly lit by the spotlight.
    for (let y = 0; y <= 100; y += 5) {
        const bg = over(over(colorAt(sky, y), 0, panel), 1, spotlight);
        check(bg, dim, `dim panel text at ${y}%`);
        check(bg, soft, `body panel text at ${y}%`);
    }
}

test("text is readable in every preset sky", () => {
    for (const phase of PHASES) assertReadable(phaseSky(phase), phase);
});

test("text is readable at every minute of the day", () => {
    for (let now = 0; now < 1440; now++) {
        assertReadable(skyAt({ now, rise: 390, set: 1140 }).sky, `minute ${now}`);
    }
});

test("text is readable under any cloud cover", () => {
    for (let now = 0; now < 1440; now += 3) {
        const { sky } = skyAt({ now, rise: 390, set: 1140 });
        for (const cover of [60, 70, 80, 90, 100]) {
            assertReadable(overcast(sky, cover), `minute ${now}, ${cover}% clouds`);
        }
    }
});

test("oklch numbers round-trip", () => {
    assert.equal(toOklch(phaseSky("day")[0]), "0.40 0.13 256");
    assert.equal(toOklch(phaseSky("sunset")[3]), "0.66 0.14 55");
});

test("clouds only dull the sky past half cover", () => {
    const day = phaseSky("day");
    const chroma = (sky: Sky) => Math.hypot(sky[0][1], sky[0][2]);
    assert.deepEqual(overcast(day, 50), day);
    assert.ok(chroma(overcast(day, 75)) < chroma(day));
    assert.ok(chroma(overcast(day, 100)) < chroma(overcast(day, 75)));
});

test("budapest sun times match the almanac within 5 minutes", () => {
    const near = (actual: number, hours: number, minutes: number) =>
        assert.ok(Math.abs(actual - (hours * 60 + minutes)) <= 5, `${actual}`);
    const winter = budapestSun(new Date("2026-12-21T12:00Z")); // 7:28 - 15:56 CET
    near(winter.rise, 7, 28);
    near(winter.set, 15, 56);
    const summer = budapestSun(new Date("2026-06-21T12:00Z")); // 4:46 - 20:45 CEST
    near(summer.rise, 4, 46);
    near(summer.set, 20, 45);
});

test("the sky follows the sun", () => {
    const phaseAt = (iso: string) => skyAt(budapestSun(new Date(iso))).phase;
    assert.equal(phaseAt("2026-12-21T00:00Z"), "night");
    assert.equal(phaseAt("2026-12-21T10:40Z"), "day");
    assert.equal(phaseAt("2026-12-21T17:00Z"), "night");
    assert.equal(phaseAt("2026-06-21T17:45Z"), "golden hour");
    assert.equal(phaseAt("2026-06-21T23:30Z"), "night");
});

test("jumping to a phase lands on it, all year", () => {
    for (let month = 0; month < 12; month++) {
        const sun = budapestSun(new Date(Date.UTC(2026, month, 21, 23, 30)));
        for (const phase of PHASES) {
            assert.equal(skyAt({ ...sun, now: phaseMinute(sun, phase) }).phase, phase);
        }
        assert.ok(Math.abs(sunHeight(sun, sun.rise)) < 1e-9);
        assert.ok(Math.abs(sunHeight(sun, sun.set)) < 1e-9);
        assert.ok(sunHeight(sun, sun.rise + 1) > 0);
    }
});
