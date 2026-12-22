<script lang="ts">
    import "../app.css";
    import { page } from "$app/state";
    import { goto, onNavigate } from "$app/navigation";
    import { onMount, untrack } from "svelte";
    import { dev } from "$app/environment";
    import { setContext } from 'svelte';
    import { injectAnalytics } from "@vercel/analytics/sveltekit";
    import { resolve } from '$app/paths';

    import {
        DEFAULT_SKY, needsStrongShade, overcast, phaseMinute, PHASES, skyAt, skyVars, STOPS, sunClock, toHex,
        type Follow, type SkyContext,
    } from "$lib/sky";

    let { children, data } = $props();
    // The server renders the first sky; after that the browser's own clock takes over.
    const initial = untrack(() => data);
    let follow = $state<Follow>(DEFAULT_SKY);
    let picked = $state<number | null>(null); // minute of the day, null = live
    let now = $state(new Date(initial.now));
    let timeZone = $state(initial.timeZone);
    let sun = $derived(sunClock(follow, now, timeZone));

    // Starts out matching Budapest's weather, but works on any sky. A switch should
    // visibly do something, so light real cover is rounded up.
    const realCover = initial.cloudCover;
    const checkedCover = realCover !== null && realCover > 50 ? Math.max(realCover, 75) : 100;
    let clouds = $state(realCover !== null && realCover > 50);
    let cover = $derived(clouds ? checkedCover : 0);

    let current = $derived.by(() => {
        const { sky, phase } = skyAt({ ...sun, now: picked ?? sun.now });
        return { sky: overcast(sky, cover), phase };
    });

    const initialVars = Object.entries(untrack(() => skyVars(current.sky, needsStrongShade(current.phase, cover))))
        .map(([name, value]) => `${name}: ${value};`)
        .join(" ");

    $effect(() => {
        for (const [name, value] of Object.entries(skyVars(current.sky, needsStrongShade(current.phase, cover)))) {
            document.documentElement.style.setProperty(name, value);
        }
    });

    onMount(() => {
        timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        now = new Date();
        const interval = setInterval(() => (now = new Date()), 30_000);
        return () => clearInterval(interval);
    });

    function nextSky() {
        const next = PHASES[(PHASES.indexOf(current.phase) + 1) % PHASES.length];
        picked = phaseMinute(sun, next);
    }

    setContext("sky", {
        get follow() { return follow; },
        set follow(value: Follow) { follow = value; picked = null; },
        get picked() { return picked; },
        set picked(value: number | null) { picked = value; },
        get clouds() { return clouds; },
        set clouds(value: boolean) { clouds = value; },
        get sun() { return sun; },
        get cover() { return cover; },
        get phase() { return current.phase; },
        get colors() { return current.sky; },
        realCover,
        next: nextSky,
    } satisfies SkyContext);

    onMount(() => {
        console.log("%csup", `color: #EE00FF; font-size: x-large`);
        injectAnalytics({
            mode: dev ? "development" : "production",
        });
    });

    onNavigate((navigation) => {
        if (
            !document.startViewTransition ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
            return;
        }

        document.documentElement.classList.add("view-transitioning");

        return new Promise<void>((resolve) => {
            const transition = document.startViewTransition(async () => {
                resolve();
                await navigation.complete;
            });

            transition.finished.finally(() => {
                document.documentElement.classList.remove("view-transitioning");
            });
        });
    });

    // keybinds
    onMount(() => {
        const handleKeyPress = (event: KeyboardEvent) => {
            // Ignore if user is typing in an input, textarea, or contenteditable element
            const target = event.target as HTMLElement;
            if (
                target.matches("input:not([type=range], [type=checkbox])") ||
                target.tagName === "TEXTAREA" ||
                target.isContentEditable
            ) {
                return;
            }

            // Ignore if any modifier keys are pressed
            if (event.ctrlKey || event.metaKey || event.altKey) {
                return;
            }

            switch (event.key.toLowerCase()) {
                case "i":
                    goto(resolve("/"));
                    break;
                case "p":
                    goto(resolve("/projects"));
                    break;
                case "a":
                    goto(resolve("/about"));
                    break;
                case "n":
                    nextSky();
                    break;
                case "c":
                    clouds = !clouds;
                    break;

            }
        };

        window.addEventListener("keydown", handleKeyPress);

        return () => {
            window.removeEventListener("keydown", handleKeyPress);
        };
    });

    //copy to clipboard
    function copyToClipboard(text) {
        navigator.clipboard.writeText(text);
    }

    setContext('copyToClipboard', copyToClipboard);

    // dynamic favicon
    let faviconUrl = $derived.by(() => {
        const stops = current.sky
            .map((color, i) => `<stop offset="${STOPS[i]}%" stop-color="${toHex(color)}"/>`)
            .join("");
        return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><linearGradient id="s" x2="0" y2="1">${stops}</linearGradient><circle r="16" cx="16" cy="16" fill="url(#s)"/></svg>`)}`;
    });
</script>

<svelte:head>
    <link rel="icon" href={faviconUrl} />

    <!-- meta tags -->
    <title>gabors0</title>
    <meta name="title" content="gabors0" />
    <meta name="description" content="about" />
    <meta name="author" content="gabors0" />
    <meta name="keywords" content="gabors0, about, website" />
    <meta name="theme-color" content={toHex(current.sky[0])} />

    <!-- open graph -->
    <meta property="og:type" content="website" />
    <meta property="og:url" content="https://gs0.me/" />
    <meta property="og:title" content="gabors0" />
    <meta property="og:description" content="about" />
    <meta property="og:image" content="https://gs0.me/card.webp" />
    <meta property="og:site_name" content="gabors0 - about">

    <!-- xitter -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta property="twitter:url" content="https://gs0.me/" />
    <meta property="twitter:title" content="gabors0" />
    <meta property="twitter:description" content="about" />
    <meta property="twitter:image" content="https://gs0.me/card.webp" />

    <!-- Generated from numbers in sky.ts, so the first paint already has the right sky. -->
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    {@html `<style>:root { ${initialVars} }</style>`}
</svelte:head>

<!--
    Safari 26+ ignores theme-color and tints its bars from fixed elements touching the
    screen edges. These paint nothing, and are recreated because it can cache old colors.
-->
{#each [["top", toHex(current.sky[0])], ["bottom", toHex(current.sky[3])]] as [edge, color] (edge + color)}
    <div class="safari-tint" aria-hidden="true" style="{edge}: 0; background-color: {color}"></div>
{/each}

<header
    class="flex z-99 items-center justify-between w-full h-24 absolute top-0 left-0 *:transition-colors *:duration-100"
>
    <a
        href={resolve('/')}
        class="group p-5 cursor-pointer hover:text-white hover:underline underline-offset-4
    {page.url.pathname === '/' ? 'text-white' : 'text-dim'}"
        >/<span
            class="group-hover:text-white! transition-colors duration-100 {page
                .url.pathname === '/'
                ? 'text-white'
                : 'text-hint'}">i</span
        >ndex</a
    >
    <a
        href={resolve('/projects')}
        class="group p-5 cursor-pointer hover:text-white hover:underline underline-offset-4 {page
            .url.pathname === '/projects'
            ? 'text-white'
            : 'text-dim'}"
        >/<span
            class="group-hover:text-white! transition-colors duration-100 {page
                .url.pathname === '/projects'
                ? 'text-white'
                : 'text-hint'}">p</span
        >rojects</a
    >
    <a
        href={resolve('/about')}
        class="group p-5 cursor-pointer hover:text-white hover:underline underline-offset-4 {page
            .url.pathname === '/about'
            ? 'text-white'
            : 'text-dim'}"
        >/<span
            class="group-hover:text-white! transition-colors duration-100 {page
                .url.pathname === '/about'
                ? 'text-white'
                : 'text-hint'}">a</span
        >bout</a
    >
</header>

<main>
    {@render children()}
</main>

<style lang="postcss">
    @reference "../app.css";
    :global(html) {
        @apply font-ubuntu font-medium;
        min-height: 100%;
        -webkit-text-size-adjust: 100%;
        text-size-adjust: 100%;
        background-color: var(--sky-edge);
    }

    /* A fixed layer avoids iOS background-attachment repaint/size issues. */
    :global(body)::before {
        content: "";
        position: fixed;
        inset: 0;
        z-index: -1;
        pointer-events: none;
        background: var(--sky);
    }

    :global(*):focus {
        outline: none;
    }

    :global(*):focus-visible {
        outline: 1px solid rgba(255, 255, 255, 0.5);
    }

    :global(body) {
        color: white;
        margin: 0;
        padding: 0;
        min-height: 100vh;

        min-height: 100dvh;
        isolation: isolate;
        background-color: var(--sky-edge);
    }

    .safari-tint {
        position: fixed;
        inset-inline: 0;
        height: 12px; /* Safari skips anything under 11px */
        z-index: 2147483647;
        pointer-events: none;
        -webkit-background-clip: text;
        background-clip: text; /* no text, so nothing is painted */
    }

    main {
        min-height: 100vh;
        min-height: 100dvh;
        position: relative;
        view-transition-name: route-shell;
        /* Entrance animations start lower down; don't let them cause a scrollbar. */
        overflow: clip;
    }

    header {
        padding-top: env(safe-area-inset-top, 0px);
        padding-left: calc(1rem + env(safe-area-inset-left, 0px));
        padding-right: calc(1rem + env(safe-area-inset-right, 0px));
        height: calc(6rem + env(safe-area-inset-top, 0px));
        view-transition-name: site-nav;
        contain: layout;
    }

    :global(.spotlight) {
        --spotlight-size: 256px;

        background-image: radial-gradient(
          circle var(--spotlight-size, 0) at var(--spotlight-x, 50%) var(--spotlight-y, 50%),
          rgb(255 255 255 / var(--spotlight-alpha)),
          transparent
        );
    }

    :global(::selection) {
        background-color: #ddd;
        color: #333;
    }
    :global(::-moz-selection) {
        background-color: #ddd;
        color: #333;
    }
    :global(.svgIcon) {
        fill: white;
        font-size: 36px;
        width: 36px;
        height: 36px;
    }
</style>
