<script lang="ts">
  // The whole day as a panorama, midnight to midnight, with the sun on its path.
  // Drag the sun to pick a time.
  import { getContext, untrack } from "svelte";
  import { cubicInOut } from "svelte/easing";
  import { prefersReducedMotion, Tween } from "svelte/motion";
  import {
    formatMinute, overcast, skyAt, STOPS, sunHeight, toHex, type SkyContext,
  } from "$lib/sky";

  const COLUMNS = 144; // one per 10 minutes; the browser smooths between them
  const ROWS = 64;
  const PADDING = 14; // keeps the sun inside the frame at its highest and lowest

  const sky = getContext<SkyContext>("sky");

  let width = $state(400);
  let height = $state(128);
  let dragging = $state(false);

  const FADE = 800; // same as the page background in app.css

  // Toggling clouds or switching clocks fades the panorama instead of snapping.
  // Cover below 50% looks the same as none, so skip it to use the whole fade.
  const scene = new Tween(
    untrack(() => ({ rise: sky.sun.rise, set: sky.sun.set, cover: Math.max(50, sky.cover) })),
    { easing: cubicInOut },
  );
  let rise = $derived(scene.current.rise);
  let set = $derived(scene.current.set);
  let minute = $derived(sky.picked ?? sky.sun.now);

  // Jumps glide along the path; drags follow the pointer exactly.
  const shown = new Tween(untrack(() => minute), { easing: cubicInOut });

  // Not Tween.of() with a duration function: when that returns 0, Svelte can divide 0 by 0
  // on browsers with coarse timers (Safari), and the sun flickers into the corner at NaN.
  $effect.pre(() => {
    scene.set(
      { rise: sky.sun.rise, set: sky.sun.set, cover: Math.max(50, sky.cover) },
      { duration: prefersReducedMotion.current ? 0 : FADE },
    );
  });
  $effect.pre(() => {
    shown.set(minute, { duration: dragging || prefersReducedMotion.current ? 0 : FADE });
  });

  // The path always spans the full frame, so the horizon moves with the seasons.
  let highest = $derived(sunHeight({ rise, set }, (rise + set) / 2));
  const x = (m: number) => (m / 1440) * width;
  const y = (h: number) => PADDING + ((highest - h) / 2) * (height - 2 * PADDING);
  const sunY = (m: number) => y(sunHeight({ rise, set }, m));

  let path = $derived(
    "M" + Array.from({ length: 97 }, (_, i) => `${x(i * 15)},${sunY(i * 15)}`).join("L"),
  );
  let horizon = $derived(y(0));
  // 0 = sun, 1 = moon. Turns over the ~50 minutes around the horizon.
  let night = $derived.by(() => {
    const t = Math.max(0, Math.min(1, 0.5 - sunHeight({ rise, set }, shown.current) / 0.2));
    return t * t * (3 - 2 * t);
  });
  // A shadow slides over the disc from the top right to carve out the crescent.
  let bite = $derived(13 - 9 * night);

  // Fades while closing the gap, in step with the panorama.
  function collapse(node: HTMLElement) {
    const full = node.offsetHeight;
    return {
      duration: prefersReducedMotion.current ? 0 : FADE,
      easing: cubicInOut,
      css: (t: number) => `height: ${t * full}px; opacity: ${Math.max(0, 2 * t - 1)};`,
    };
  }

  function paint(canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d")!;
    $effect(() => {
      // The sky ends at the horizon and is mirrored below it, like water.
      const shore = (horizon / height) * ROWS;
      for (let column = 0; column < COLUMNS; column++) {
        const now = ((column + 0.5) / COLUMNS) * 1440;
        const gradient = context.createLinearGradient(0, 0, 0, 2 * shore);
        overcast(skyAt({ now, rise, set }).sky, scene.current.cover).forEach((color, i) => {
          gradient.addColorStop(STOPS[i] / 200, toHex(color));
          gradient.addColorStop(1 - STOPS[i] / 200, toHex(color));
        });
        context.fillStyle = gradient;
        context.fillRect(column, 0, 1, ROWS);
      }
    });
  }

  function pick(event: PointerEvent) {
    const frame = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const position = (event.clientX - frame.left) / frame.width;
    sky.picked = Math.round(Math.max(0, Math.min(1, position)) * 1439);
  }

  function startDrag(event: PointerEvent) {
    if (event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    pick(event); // the first jump still glides
  }

  function drag(event: PointerEvent) {
    if (!(event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) return;
    dragging = true;
    pick(event);
  }

  $effect(() => {
    document.documentElement.toggleAttribute("data-dragging-sun", dragging);
    return () => document.documentElement.removeAttribute("data-dragging-sun");
  });
</script>

<div
  class="dial"
  class:dragging
  role="presentation"
  bind:clientWidth={width}
  bind:clientHeight={height}
  onpointerdown={startDrag}
  onpointermove={drag}
  onlostpointercapture={() => (dragging = false)}
>
  <canvas width={COLUMNS} height={ROWS} {@attach paint}></canvas>
  <svg aria-hidden="true" {width} {height}>
    <defs>
      <radialGradient id="sun-glow">
        <stop offset="45%" stop-color="#ffd27a" stop-opacity="0.8" />
        <stop offset="100%" stop-color="#ffd27a" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="moon-glow">
        <stop offset="30%" stop-color="#c8d7ff" stop-opacity="0.3" />
        <stop offset="100%" stop-color="#c8d7ff" stop-opacity="0" />
      </radialGradient>
      <mask id="crescent" maskUnits="userSpaceOnUse" x="-10" y="-10" width="20" height="20">
        <rect x="-10" y="-10" width="20" height="20" fill="white" />
        <circle cx={bite} cy={-bite} r="7.5" fill="black" />
      </mask>
    </defs>
    <rect class="water" y={horizon} {width} height={Math.max(0, height - horizon)} />
    <line class="horizon" x2={width} y1={horizon} y2={horizon} />
    <path class="path" d={path} />
    {#if sky.picked !== null}
      <circle class="now" cx={x(sky.sun.now)} cy={sunY(sky.sun.now)} r="3" />
    {/if}
    <g transform="translate({x(shown.current)} {sunY(shown.current)})">
      <circle r="18" fill="url(#sun-glow)" opacity={1 - night} />
      <circle r="16" fill="url(#moon-glow)" opacity={night} />
      <g mask="url(#crescent)">
        <circle r="9" fill="#fff6d6" />
        <circle r="9" fill="#e8ecf8" opacity={night} />
      </g>
    </g>
  </svg>
  <!-- Keyboard and screen reader access; the frame handles pointers. -->
  <input
    type="range"
    min="0"
    max="1439"
    step="10"
    aria-label="time of day"
    aria-valuetext="{formatMinute(minute)}, {sky.phase}"
    value={minute}
    oninput={(event) => (sky.picked = event.currentTarget.valueAsNumber)}
  />
</div>
{#if sky.follow === "mine"}
  <div class="times text-dim" transition:collapse aria-label="sunrise and sunset near me">
    <span style:left="{(rise / 1440) * 100}%">{formatMinute(sky.sun.rise)}</span>
    <span style:left="{(set / 1440) * 100}%">{formatMinute(sky.sun.set)}</span>
  </div>
{/if}

<style>
  .dial {
    position: relative;
    height: 8rem;
    overflow: hidden;
    border-block: 1px solid rgb(255 255 255 / 0.3);
    cursor: grab;
    touch-action: pan-y;
    user-select: none;
  }
  .dial.dragging {
    cursor: grabbing;
  }
  .dial:has(input:focus-visible) {
    outline: 1px solid white;
  }

  canvas,
  svg,
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  input {
    opacity: 0;
  }

  .water {
    fill: rgb(0 0 0 / 0.65);
  }
  .horizon {
    stroke: rgb(255 255 255 / 0.5);
  }
  .path {
    fill: none;
    stroke: white;
    stroke-width: 1.5;
    stroke-dasharray: 1 5;
    stroke-linecap: round;
  }
  .now {
    fill: white;
  }

  .times {
    position: relative;
    height: 1.5rem;
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
  }
  .times span {
    position: absolute;
    top: 0.25rem;
    transform: translateX(-50%);
  }
</style>
