// The page background: a vertical gradient of the sky at a given time of day.
// Colors are OKLCH [lightness, chroma, hue], listed from the zenith down to the horizon.

type Color = [number, number, number];

export const SKIES = {
    night: [[0.12, 0.03, 270], [0.16, 0.045, 268], [0.21, 0.055, 265], [0.26, 0.06, 262]],
    dawn: [[0.22, 0.06, 270], [0.33, 0.08, 282], [0.48, 0.09, 325], [0.66, 0.11, 40]],
    sunrise: [[0.34, 0.08, 260], [0.5, 0.08, 275], [0.7, 0.1, 35], [0.84, 0.11, 75]],
    day: [[0.4, 0.13, 256], [0.53, 0.135, 251], [0.67, 0.11, 243], [0.8, 0.065, 230]],
    "golden hour": [[0.38, 0.09, 252], [0.54, 0.07, 248], [0.73, 0.075, 78], [0.82, 0.12, 70]],
    sunset: [[0.25, 0.075, 275], [0.37, 0.105, 322], [0.54, 0.15, 33], [0.66, 0.145, 55]],
    dusk: [[0.18, 0.05, 272], [0.26, 0.08, 285], [0.39, 0.1, 320], [0.54, 0.11, 30]],
} satisfies Record<string, Color[]>;

export type Phase = keyof typeof SKIES;
export const PHASES = Object.keys(SKIES) as Phase[];

/** Whose clock the sky follows. */
export type Follow = "mine" | "yours";

/** Used on page load. Change to "yours" for the visitor's. */
export const DEFAULT_SKY: Follow = "mine";

/** What +layout.svelte shares with the pages under the "sky" context key. */
export type SkyContext = {
    /** Setting this also goes back to live. */
    follow: Follow;
    /** Minute of the day picked by hand, or null when live. */
    picked: number | null;
    clouds: boolean;
    readonly sun: SunClock;
    /** Cloud cover being shown, in %. */
    readonly cover: number;
    /** Budapest's cloud cover when the page loaded, in %. */
    readonly realCover: number | null;
    readonly phase: Phase;
    readonly colors: Sky;
    next: () => void;
};

/** Where the four colors sit, in % from the top. Mirrored by --sky in app.css. */
export const STOPS = [0, 40, 75, 100];

/** Colors as OKLab, which (unlike OKLCH) blends blue into orange without a detour through green. */
export type Sky = Color[];

const toLab = ([l, c, h]: Color): Color => {
    const angle = (h * Math.PI) / 180;
    return [l, c * Math.cos(angle), c * Math.sin(angle)];
};

const mix = (a: Color, b: Color, t: number) =>
    a.map((v, i) => v + (b[i] - v) * t) as Color;

export const phaseSky = (phase: Phase): Sky => SKIES[phase].map(toLab);

/** All in minutes since local midnight. */
export type SunClock = { now: number; rise: number; set: number };

function localMinutes(date: Date, timeZone: string) {
    const [hours, minutes] = date
        .toLocaleTimeString("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" })
        .split(":")
        .map(Number);
    return hours * 60 + minutes;
}

/** Real sunrise and sunset in Budapest, good to a few minutes. */
export function budapestSun(date: Date): SunClock {
    const rad = Math.PI / 180;
    const latitude = 47.5 * rad;
    const longitude = 19.04;
    const day = (date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86_400_000;
    const declination = -23.44 * rad * Math.cos((2 * Math.PI * (day + 10)) / 365);
    const b = (2 * Math.PI * (day - 81)) / 364;
    const equationOfTime = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
    const noon = 720 - 4 * longitude - equationOfTime;
    const halfDay = 4 / rad * Math.acos(
        (Math.sin(-0.833 * rad) - Math.sin(latitude) * Math.sin(declination)) /
        (Math.cos(latitude) * Math.cos(declination)),
    );
    const now = localMinutes(date, "Europe/Budapest");
    // Always +60 or +120; the modulo covers the hours where the two dates differ.
    const utcOffset = (now - date.getUTCHours() * 60 - date.getUTCMinutes() + 1440) % 1440;
    return { now, rise: noon - halfDay + utcOffset, set: noon + halfDay + utcOffset };
}

/** A timezone doesn't reveal latitude, so visitors get an average day: 6:30 to 19:00. */
const visitorSun = (date: Date, timeZone: string): SunClock =>
    ({ now: localMinutes(date, timeZone), rise: 390, set: 1140 });

export const sunClock = (follow: Follow, date: Date, timeZone: string) =>
    follow === "mine" ? budapestSun(date) : visitorSun(date, timeZone);

function timeline({ rise, set }: SunClock): [number, Phase][] {
    return [
        [rise - 100, "night"],
        [rise - 35, "dawn"],
        [rise + 10, "sunrise"],
        [rise + 100, "day"],
        [set - 120, "day"],
        [set - 60, "golden hour"],
        [set - 5, "sunset"],
        [set + 30, "dusk"],
        [set + 100, "night"],
    ];
}

export function skyAt(sun: SunClock): { sky: Sky; phase: Phase } {
    const frames = timeline(sun);
    const next = frames.findIndex(([minute]) => minute > sun.now);
    if (next <= 0) return { sky: phaseSky("night"), phase: "night" };

    const [startMinute, start] = frames[next - 1];
    const [endMinute, end] = frames[next];
    const t = (sun.now - startMinute) / (endMinute - startMinute);
    const from = phaseSky(start);
    const to = phaseSky(end);
    return {
        sky: from.map((color, i) => mix(color, to[i], t)),
        phase: t < 0.5 ? start : end,
    };
}

/** Fades a sky towards grey. Starts at 50% cloud cover, so a few clouds don't dull the site. */
export function overcast(sky: Sky, cloudCover: number): Sky {
    const amount = Math.max(0, Math.min(1, (cloudCover - 50) / 50));
    const color = 1 - 0.8 * amount;
    const light = 1 - 0.05 * amount;
    return sky.map(([l, a, b]) => [l * light, a * color, b * color]);
}

/** The minute that best represents a phase. */
export function phaseMinute(sun: SunClock, phase: Phase): number {
    const noon = (sun.rise + sun.set) / 2;
    if (phase === "day") return noon;
    if (phase === "night") return (noon + 720) % 1440;
    return timeline(sun).find(([, name]) => name === phase)![0];
}

/** Height of the sun from -2 to 2, where 0 is the horizon: positive between rise and set. */
export const sunHeight = ({ rise, set }: Pick<SunClock, "rise" | "set">, minute: number) =>
    Math.cos((2 * Math.PI * (minute - (rise + set) / 2)) / 1440)
    - Math.cos((Math.PI * (set - rise)) / 1440);

/**
 * Text is always white, so the brighter the horizon, the darker the panels
 * and the more opaque the dimmed text. sky.test.ts holds this to WCAG AA.
 */
export function legibility(sky: Sky) {
    const glare = Math.max(0, Math.min(1, (sky[3][0] - 0.3) / 0.5));
    return {
        panel: 0.3 + 0.32 * glare,
        dim: 0.5 + 0.3 * glare,
        soft: 0.7 + 0.15 * glare,
        hint: 0.75 + 0.15 * glare,
        // The light that follows the mouse. A brighter panel needs slightly more for it to look as faint.
        spotlight: 0.04 + 0.03 * glare,
        // The shadow around letters that have no panel.
        shade: 0.8 * glare,
    };
}

/** Text color for a label sitting directly on the lower half of the sky. */
export const horizonInk = (sky: Sky) => (sky[3][0] > 0.71 ? "black" : "white");

/** Linear-light sRGB, clamped to gamut. */
export function toLinearRgb([L, a, b]: Color): Color {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ].map((v) => Math.max(0, Math.min(1, v))) as Color;
}

export const encodeGamma = (v: number) =>
    v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;

/** For CSS and browser UI. */
export const toHex = (color: Color) =>
    "#" + toLinearRgb(color)
        .map((v) => Math.round(encodeGamma(v) * 255).toString(16).padStart(2, "0"))
        .join("");

/** Skies where white letters need a bit more shadow: any day, and an overcast golden hour. */
export const needsStrongShade = (phase: Phase, cloudCover: number) =>
    phase === "day" || (phase === "golden hour" && cloudCover > 50);

/** Just the numbers of an oklch() color: "0.40 0.13 256". */
export function toOklch([l, a, b]: Color, digits = 2) {
    const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
    return `${l.toFixed(digits)} ${Math.hypot(a, b).toFixed(digits)} ${Number(hue.toFixed(digits - 2))}`;
}

/** The custom properties that app.css builds the background and text colors from. */
export function skyVars(sky: Sky, strongShade: boolean): Record<string, string> {
    const { panel, dim, soft, hint, spotlight, shade } = legibility(sky);
    return {
        ...Object.fromEntries(sky.map((color, i) => [
            `--sky-${i}`,
            `oklch(${toOklch(color, 4)})`,
        ])),
        // Some browsers tint their UI from the page background and can't read oklch().
        "--sky-edge": toHex(sky[0]),
        "--panel-alpha": panel.toFixed(3),
        "--dim-alpha": dim.toFixed(3),
        "--soft-alpha": soft.toFixed(3),
        "--hint-alpha": hint.toFixed(3),
        "--spotlight-alpha": spotlight.toFixed(3),
        "--shade-alpha": Math.min(1, shade + (strongShade ? 0.2 : 0)).toFixed(3),
    };
}

export function formatMinute(minute: number) {
    const m = Math.round(minute) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
