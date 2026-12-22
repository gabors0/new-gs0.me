<script lang="ts">
  import { onMount } from "svelte";
  import { getContext } from "svelte";
  import { fade, slide } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { spotlight } from "$lib/actions/spotlight.js";
  import CounterDigit from "$lib/CounterDigit.svelte";
  import githubIcon from "$lib/assets/icons/github.svg";
  import xIcon from "$lib/assets/icons/x.svg";
  import lastfmIcon from "$lib/assets/icons/lastfm.svg";
  import kofiIcon from "$lib/assets/icons/kofi.svg";
  import signalIcon from "$lib/assets/icons/signal.svg";
  import emailIcon from "$lib/assets/icons/email.svg";
  import SkyDial from "$lib/SkyDial.svelte";
  import { formatMinute, type SkyContext } from "$lib/sky";

  let { data } = $props();
  let polledViews = $state<number | null>(null);
  let displayedViews = $derived(polledViews ?? data.views);

  let digits = $derived(displayedViews.toString().split(""));

  // Polling effect
  $effect(() => {
    const interval = setInterval(async () => {
      const res = await fetch("/api/views");
      const json = await res.json();
      polledViews = json.views;
    }, 3000);

    return () => clearInterval(interval);
  });

  // copy signal / email, briefly swap the heading to "copied!"
  const SIGNAL_USERNAME = "gabors.99";
  const EMAIL = "gabors0@proton.me";
  let isCopied = $state(false);
  let copiedTimeout: ReturnType<typeof setTimeout> | undefined;

  // hovering an icon turns the heading into that handle
  let preview = $state<"signal" | "email" | null>(null);

  function showPreview(event: PointerEvent, handle: "signal" | "email") {
    // taps also fire pointerenter, but only a mouse can hover
    if (event.pointerType === "mouse") preview = handle;
  }

  function copyAndFlash(text: string) {
    copyToClipboard(text);
    isCopied = true;
    clearTimeout(copiedTimeout);
    copiedTimeout = setTimeout(() => (isCopied = false), 1500);
  }

  const SIGNAL_LINK = "https://signal.me/#eu/wpiSQkKZ7v1flDtGNMFgQ6D8Z7OQeyn-ZwaBk9l51jll0JeUuGJFT4eBeRtDvCg9";

  function openSignal() {
    window.open(SIGNAL_LINK, "_blank", "noopener");
  }

  function openMail() {
    window.location.href = `mailto:${EMAIL}`;
  }

  $effect(() => () => clearTimeout(copiedTimeout));

  // blur + lift in, blur + drop out
  function swap(node: Element, { y = 6, duration = 220 } = {}) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return { duration: 120, css: (t: number) => `opacity: ${t}` };
    }
    return {
      duration,
      easing: cubicOut,
      css: (t: number, u: number) =>
        `opacity: ${t}; transform: translateY(${u * y}px); filter: blur(${u * 4}px);`,
    };
  }
  
  //sky menu
  let isSkyPickerOpen = $state(false);
  let isCardObscured = $state(false);
  let homeScreen: HTMLDivElement;
  let skyMenu: HTMLDivElement;

  onMount(() => {
    // Use actual bounds: Safari's toolbar and text size change the available space.
    function updateCardVisibility() {
      const menu = skyMenu.getBoundingClientRect();
      const cards = Array.from(homeScreen.querySelectorAll<HTMLElement>(".main"))
        .map((card) => card.getBoundingClientRect())
        .filter((rect) => rect.width > 0 && rect.height > 0);
      isCardObscured = cards.some((card, index) =>
        menu.left < card.right && menu.right > card.left &&
        menu.top < card.bottom + 16 && menu.bottom > card.top - (index === 0 ? 48 : 0)
      );
    }

    const observer = new ResizeObserver(updateCardVisibility);
    observer.observe(skyMenu);
    observer.observe(homeScreen);
    homeScreen.querySelectorAll(".main").forEach((card) => observer.observe(card));
    window.addEventListener("resize", updateCardVisibility);
    window.addEventListener("scroll", updateCardVisibility, { passive: true });
    window.visualViewport?.addEventListener("resize", updateCardVisibility);
    homeScreen.addEventListener("animationend", updateCardVisibility);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateCardVisibility);
      window.removeEventListener("scroll", updateCardVisibility);
      window.visualViewport?.removeEventListener("resize", updateCardVisibility);
      homeScreen.removeEventListener("animationend", updateCardVisibility);
    };
  });
  const sky = getContext<SkyContext>("sky");
  const clocks = [
    { follow: "mine", label: "my time" },
    { follow: "yours", label: "your time" },
  ] as const;
  let copyToClipboard = getContext<(text: string) => void>("copyToClipboard");

  //clock
  let time = $state("");
  let showColon = true;
  function updateTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString("en-GB", {
      timeZone: "Europe/Budapest",
      hour: "2-digit",
      minute: "2-digit",
    });
    time = showColon ? timeString : timeString.replace(":", " ");
    showColon = !showColon;
  }

  onMount(() => {
    // Increment the counter when the page mounts
    fetch("/api/views", { method: "POST" }).then(async (res) => {
      const json = await res.json();
      polledViews = json.views;
    });

    updateTime();
    const interval = setInterval(updateTime, 1000);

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
        case "d":
          isSkyPickerOpen = !isSkyPickerOpen;
          break;
      }
    };

    window.addEventListener("keydown", handleKeyPress);

    return () => {
      clearInterval(interval);
      window.removeEventListener("keydown", handleKeyPress);
    };
  });
</script>

<!-- heading text that brightens when the heading is hovered -->
{#snippet lit(text: string)}
  <span class="relative inline-block">
    <span class="bg-linear-to-b from-white/90 to-white/60 bg-clip-text text-transparent">{text}</span>
    <span
      aria-hidden="true"
      class="absolute inset-0 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100"
      >{text}</span
    >
  </span>
{/snippet}

<div bind:this={homeScreen} inert={isCardObscured} class="flex flex-col justify-center items-center home-screen fade-main">
  <div
    use:spotlight
    class="spotlight relative flex flex-col w-[90%] bg-panel border border-white/30 mx-5 p-5 sm:mx-0 sm:w-[39rem] sm:max-w-[calc(100%-2.5rem)] main {isCardObscured
      ? 'obscured'
      : ''}"
  >
    <div class="absolute -top-12 right-3">
      <div
        class="bg-panel w-auto border border-b-0 border-white/30 p-1"
      >
        <div
          class="bg-[#050505] w-full h-full border border-white/30 p-1 text-lime-400 text-xl font-segmented select-none"
          aria-label="current time in my timezone"
          title="current time in my timezone"
        >
          <span class="font-segmented drop-shadow-[0_0_5px_#6da300]"
            >{time}</span
          >
        </div>
      </div>
    </div>
    <div class="flex flex-row justify-between items-center gap-x-1 mb-0.5">
        <h1
          class="group grid font-suse-mono font-light text-2xl sm:text-3xl min-w-0 whitespace-nowrap transition-[letter-spacing] {isCopied
            ? ''
            : 'hover:tracking-wider'}"
        >
          {#key isCopied}
            <span class="inline-flex col-start-1 row-start-1 justify-self-start" transition:swap>
              {#if isCopied}
                {@render lit("copied!")}
              {:else}
                <span
                  aria-hidden={preview !== "signal"}
                  class="inline-block overflow-hidden transition-[width] duration-150 motion-reduce:transition-none"
                  style:width={preview === "signal" ? "1ch" : "0ch"}>{@render lit("@")}</span
                >
                {@render lit("gabors")}
                <span class="inline-grid *:col-start-1 *:row-start-1">
                  {#if preview === "signal"}
                    <span transition:fade={{ duration: 150 }}>{@render lit(".99")}</span>
                  {:else}
                    <span class="inline-flex" transition:fade={{ duration: 150 }}>
                      {@render lit("0")}
                      {#if preview === "email"}
                        <span transition:fade={{ duration: 150 }}>{@render lit("@proton.me")}</span>
                      {/if}
                    </span>
                  {/if}
                </span>
              {/if}
            </span>
          {/key}
          <span class="sr-only" aria-live="polite">{isCopied ? "copied to clipboard" : ""}</span>
        </h1>
        <div class="hidden sm:flex shrink-0 flex-row justify-end gap-x-1">
        <a
          href="https://github.com/gabors0"
          aria-label="github"
          target="_blank"
        >
          <img src={githubIcon} alt="" class="svgIcon transition-all duration-75 opacity-soft hover:-translate-y-1.5 hover:opacity-100" /></a
        >
        <a
          href="https://x.com/s5underscore5"
          aria-label="x/twitter"
          target="_blank"
          ><img src={xIcon} alt="" class="svgIcon transition-all duration-75 opacity-soft hover:-translate-y-1.5 hover:opacity-100" /></a
        >
        <a
          href="https://last.fm/user/gabors0"
          aria-label="last.fm"
          target="_blank"
          ><img src={lastfmIcon} alt="" class="svgIcon transition-all duration-75 opacity-soft hover:-translate-y-1.5 hover:opacity-100" /></a
        >
        <a href="https://ko-fi.com/gabors0" aria-label="ko-fi" target="_blank">
          <img src={kofiIcon} alt="" class="svgIcon transition-all duration-75 opacity-soft hover:-translate-y-1.5 hover:opacity-100" />
        </a>
          <button
            aria-label="copy Signal username, double-click to open in Signal"
            title="@gabors.99 (click to copy, double-click to open)"
            class="cursor-pointer"
            onpointerenter={(event) => showPreview(event, "signal")}
            onpointerleave={() => (preview = null)}
            onclick={() => copyAndFlash(SIGNAL_USERNAME)}
            ondblclick={openSignal}
          >
            <img src={signalIcon} alt="" class="svgIcon transition-all duration-75 opacity-soft hover:-translate-y-1.5 hover:opacity-100" />
          </button>
          <button
            aria-label="copy email address, double-click to send an email"
            title="gabors0@proton.me (click to copy, double-click to email)"
            class="cursor-pointer"
            onpointerenter={(event) => showPreview(event, "email")}
            onpointerleave={() => (preview = null)}
            onclick={() => copyAndFlash(EMAIL)}
            ondblclick={openMail}
            ><img src={emailIcon} alt="" class="svgIcon transition-all duration-75 opacity-soft hover:-translate-y-1.5 hover:opacity-100" /></button
          >
      </div>
    </div>

    <div class="flex flex-row opacity-dim justify-between items-center">
      <p>Gabor Simon</p>
      <div class="flex flex-row items-baseline gap-1">
        <span class="flex flex-row items-baseline mb-0.5">
          {#each digits as digit, i (digits.length - i)}
            <CounterDigit {digit} />
          {/each}
        </span>
        <span>views</span>
      </div>
    </div>
  </div>
  <!-- mobile social links -->
  <div
    use:spotlight
    class="spotlight relative sm:hidden flex flex-row items-center justify-center gap-x-1 w-[90%] bg-panel border border-t-0 border-white/30 mx-5 p-5 sm:mx-0 sm:w-xl main {isCardObscured
      ? 'obscured'
      : ''}"
  >
      <a
        href="https://github.com/gabors0"
        aria-label="github"
        target="_blank"
      >
        <img src={githubIcon} alt="" class="svgIcon transition-all duration-75 opacity-soft hover:-translate-y-1.5 hover:opacity-100" /></a
      >
      <a
        href="https://x.com/s5underscore5"
        aria-label="x/twitter"
        target="_blank"
        ><img src={xIcon} alt="" class="svgIcon transition-all duration-75 opacity-soft hover:-translate-y-1.5 hover:opacity-100" /></a
      >
      <a
        href="https://last.fm/user/gabors0"
        aria-label="last.fm"
        target="_blank"
        ><img src={lastfmIcon} alt="" class="svgIcon transition-all duration-75 opacity-soft hover:-translate-y-1.5 hover:opacity-100" /></a
      >
      <a href="https://ko-fi.com/gabors0" aria-label="ko-fi" target="_blank">
        <img src={kofiIcon} alt="" class="svgIcon transition-all duration-75 opacity-soft hover:-translate-y-1.5 hover:opacity-100" />
      </a>
        <button
          aria-label="copy Signal username, double-tap to open in Signal"
          title="@gabors.99 (tap to copy, double-tap to open)"
          class="cursor-pointer"
          onclick={() => copyAndFlash(SIGNAL_USERNAME)}
          ondblclick={openSignal}
        >
          <img src={signalIcon} alt="" class="svgIcon transition-all duration-75 opacity-soft hover:-translate-y-1.5 hover:opacity-100" />
        </button>
        <button
          aria-label="copy email address, double-tap to send an email"
          title="gabors0@proton.me (tap to copy, double-tap to email)"
          class="cursor-pointer"
          onclick={() => copyAndFlash(EMAIL)}
          ondblclick={openMail}
          ><img src={emailIcon} alt="" class="svgIcon transition-all duration-75 opacity-soft hover:-translate-y-1.5 hover:opacity-100" /></button
        >
  </div>
</div>

<!-- sky menu -->
<div bind:this={skyMenu} class="sky-menu fixed flex flex-col items-start">
  <div class="sky-controls *:text-lift flex flex-row items-center gap-x-2">
    <button
      class="cursor-pointer text-hint hover:text-white transition-colors duration-200"
      title="next sky"
      onclick={sky.next}
    >
      <span class="text-white">n</span>ext sky
    </button>
    <span class="text-hint select-none" aria-hidden="true">•</span>
    <button
      class="cursor-pointer text-hint hover:text-white transition-colors duration-200"
      title="choose a sky"
      aria-expanded={isSkyPickerOpen}
      aria-controls="sky-picker"
      onclick={() => {
        isSkyPickerOpen = !isSkyPickerOpen;
      }}
    >
      <span class="text-white">d</span>etails
    </button>
  </div>
  {#if isSkyPickerOpen}
    <div
      use:spotlight
      id="sky-picker"
      class="spotlight bg-panel border border-white/30 w-full mt-3"
      transition:slide={{ duration: 300 }}
    >
      <div class="flex flex-row justify-between items-center gap-x-4 px-4 py-3">
        <h1 class="text-xl font-semibold">current sky</h1>
        <p class="opacity-soft tabular-nums">
          {formatMinute(sky.picked ?? sky.sun.now)}, {sky.phase}
        </p>
      </div>
      <SkyDial />
      <div class="flex flex-row flex-wrap items-center gap-2 px-4 py-3">
        {#each clocks as clock (clock.follow)}
          <button
            class="sky-option px-3 py-1"
            aria-pressed={sky.picked === null && sky.follow === clock.follow}
            onclick={() => (sky.follow = clock.follow)}>{clock.label}</button
          >
        {/each}
        <label class="clouds flex flex-row items-center gap-2 ml-auto py-1 cursor-pointer text-dim hover:text-white transition-colors duration-200">
          <input type="checkbox" bind:checked={sky.clouds} />
          <span><span class="text-hint">c</span>louds</span>
        </label>
      </div>
      {#if sky.follow === "yours" || sky.realCover !== null}
        <div class="grid px-4 pb-3 text-sm opacity-soft *:col-start-1 *:row-start-1">
          {#if sky.follow === "yours"}
            <p in:fade={{ duration: 300, delay: 300 }} out:fade={{ duration: 300 }}>average day, {formatMinute(sky.sun.rise)} to {formatMinute(sky.sun.set)}</p>
          {:else}
            <p class="flex flex-row justify-between gap-x-4" in:fade={{ duration: 300, delay: 300 }} out:fade={{ duration: 300 }}>
              <span>{sky.realCover}% cloud cover near me</span>
              <a href="https://open-meteo.com/" target="_blank" class="hover:underline">open-meteo</a>
            </p>
          {/if}
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .sky-option {
    cursor: pointer;
    border: 1px solid rgb(255 255 255 / 0.3);
    color: rgb(255 255 255 / var(--hint-alpha));
    transition: color 200ms, border-color 200ms;
  }
  .sky-option:hover {
    color: white;
  }
  .clouds input {
    appearance: none;
    width: 1rem;
    height: 1rem;
    border: 1px solid rgb(255 255 255 / 0.6);
    cursor: pointer;
  }
  .clouds input:checked {
    background: white;
    box-shadow: inset 0 0 0 3px black;
  }
  .sky-option[aria-pressed="true"] {
    color: white;
    border-color: white;
  }

  .home-screen {
    min-height: 100vh;
    min-height: 100dvh;
    padding-top: calc(9rem + env(safe-area-inset-top, 0px));
    padding-bottom: calc(6rem + env(safe-area-inset-bottom, 0px));
    padding-left: env(safe-area-inset-left, 0px);
    padding-right: env(safe-area-inset-right, 0px);
  }

  .home-screen > div {
    flex-shrink: 0;
  }

  .sky-menu {
    z-index: 10;
    bottom: calc(1.25rem + env(safe-area-inset-bottom, 0px));
    left: calc(1.25rem + env(safe-area-inset-left, 0px));
    width: min(28rem, calc(100% - 2.5rem - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px)));
  }

  #sky-picker {
    max-height: calc(100vh - 11rem - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));
    max-height: calc(100dvh - 11rem - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .sky-menu > div {
    flex-shrink: 0;
  }

  @keyframes fadeMainTransform {
    0% {
      opacity: 0;
      transform: translateY(24px) scale(0.98);
    }
    85% {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
    100% {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @keyframes fadeMainFilter {
    from {
      filter: blur(4px) brightness(3);
    }
    to {
      filter: blur(0) brightness(1);
    }
  }

  .fade-main {
    animation:
      fadeMainTransform 1.2s cubic-bezier(0.22, 1, 0.36, 1) 0.2s both,
      fadeMainFilter 0.5s ease-out 0.2s both;
    will-change: opacity, transform, filter;
  }

  /*tailwind of this didnt work on webkit for some reason*/
  .main {
    opacity: 1;
    transition: opacity 150ms;
  }
  .main.obscured {
    opacity: 0;
    pointer-events: none;
  }
</style>
