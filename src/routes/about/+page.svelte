<script lang="ts">
  import { getContext, onMount } from "svelte";
  import { spotlight } from "$lib/actions/spotlight.js";
  import Cat from "$lib/Cat.svelte";
  import SectionTitle from "$lib/SectionTitle.svelte";
  import { horizonInk, toOklch, type SkyContext } from "$lib/sky";
  import Spinner from "$lib/Spinner.svelte";

  const sky = getContext<SkyContext>("sky");

  const commitsUrl =
    "https://api.github.com/repos/gabors0/new-gs0.me/commits?per_page=1";

  type GitHubCommit = {
    sha: string;
  };

  type RepoMetadata = {
    latestCommitShortHash: string;
    totalCommits: number;
  };

  function getTotalCommits(linkHeader: string | null, returnedCommits: number) {
    if (!linkHeader) {
      return returnedCommits;
    }

    const match = linkHeader.match(/[?&]page=(\d+)>;\s*rel="last"/);
    return match ? Number(match[1]) : returnedCommits;
  }

  let repo = $state<RepoMetadata | null>(null);
  let repoError = $state<string | null>(null);

  onMount(async () => {
    try {
      const response = await fetch(commitsUrl, {
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
      });

      if (!response.ok) {
        throw new Error(`GitHub API responded with ${response.status}`);
      }

      const commits = (await response.json()) as GitHubCommit[];
      const latestCommit = commits[0];

      if (!latestCommit) {
        throw new Error("GitHub API returned no commits");
      }

      repo = {
        latestCommitShortHash: latestCommit.sha.slice(0, 7),
        totalCommits: getTotalCommits(
          response.headers.get("link"),
          commits.length,
        ),
      };
    } catch (error) {
      repoError =
        error instanceof Error ? error.message : "Failed to load repo metadata";
    }
  });
</script>

<svelte:head>
  <meta name="robots" content="noindex" />
</svelte:head>

<div
  class="grid grid-cols-1 md:grid-cols-2 auto-rows-auto md:grid-rows-[auto_1fr] gap-y-5 md:gap-x-5 page-content pt-25 md:pb-0 mx-5 min-h-screen"
>
  <div
    use:spotlight
    class="spotlight flex flex-col bg-panel border border-white/30 fade-left"
  >
    <h1 class="font-semibold p-3 text-2xl text-center text-white/90">about me</h1>
    <hr class="w-full text-white/30" />
    <div class="p-8 opacity-soft text-lg">
      <p>
        I'm an 18 year old mostly self-taught student/developer from Hungary,
        currently mainly learning frontend since I love UI design!
      </p>
      <br />
      <p>I'm also into ai, coffee, cars, photography, audio stuff and I love tinkering.</p>
      <br />
      <i>I might also be in desperate need of project ideas</i>
    </div>
    <Cat />
  </div>
  <div
    use:spotlight
    class="spotlight flex flex-col bg-panel border border-white/30 fade-right"
  >
    <h1 class="font-semibold p-3 text-2xl text-center text-white/90">
      about this site
    </h1>
    <hr class="w-full text-white/30" />
    <!--//////////////////-->
    <p class="p-3 text-center text-lg opacity-soft"></p>
    <div class="flex md:flex-row flex-col justify-between">
      <div
        class="flex items-center justify-center gap-x-1.5 md:w-full text-4xl text-center px-3 pt-3 pb-6"
      >
        <a
          href="https://svelte.dev"
          target="_blank"
          aria-label="svelte.dev"
          class="opacity-soft hover:opacity-100 transition-opacity"
          ><svg
            class="svgIcon transition-transform"
            viewBox="0 0 99 119"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M43.6247 5.21373C59.2247 -4.68625 80.9249 -0.0867853 91.8249 15.6131C97.1249 22.9131 99.225 32.1132 97.5251 41.1131C96.8251 45.313 95.2248 49.313 92.8249 52.9129C96.3249 59.4129 97.4247 66.9137 96.1247 74.2137C94.6246 82.9136 89.4244 90.6134 81.9245 95.3133L54.4245 112.813C38.8245 122.713 17.2252 118.113 6.22528 102.413C1.02533 95.113 -1.07486 85.9135 0.525085 77.0135C1.22508 72.8136 2.82531 68.8137 5.22528 65.2137C1.72528 58.7137 0.6245 51.2129 1.9245 43.9129C3.42456 35.2131 8.62484 27.5133 16.1247 22.8133L43.6247 5.21373ZM80.5251 22.8133C75.3251 15.3133 66.0247 11.8131 57.1247 14.1131C55.1248 14.7131 53.225 15.5132 51.5251 16.6131L24.0251 34.1131C19.5251 36.9131 16.3245 41.6133 15.4245 46.8133C14.4245 52.2133 15.7249 57.7132 18.8249 62.1131C24.0249 69.6131 33.3253 73.1133 42.2253 70.8133C44.2251 70.3133 46.125 69.5129 47.8249 68.4129L58.3249 61.7137C58.8249 61.4137 59.4251 61.2135 60.0251 61.0135C62.725 60.3137 65.5247 61.3133 67.1247 63.6131C68.0247 64.9131 68.4247 66.6137 68.1247 68.2137C67.8246 69.8135 66.9249 71.1136 65.5251 72.0135L38.1247 89.5135C37.6247 89.8135 37.0244 90.0138 36.4245 90.2137C33.7247 90.9135 30.9248 89.8133 29.3249 87.5135C28.5249 86.3135 28.1253 84.813 28.2253 83.4129L28.3249 82.4129L27.3249 82.1131C23.425 80.9132 19.825 79.1136 16.5251 76.7137L15.1247 75.7137L14.6247 77.3133C14.4247 78.2132 14.2251 79.0131 14.0251 79.9129C13.1251 85.313 14.3251 90.8137 17.5251 95.2137C22.7251 102.713 32.0247 106.213 40.9245 103.913C42.9245 103.313 44.8251 102.513 46.5251 101.413L74.0251 83.9129C78.5248 81.113 81.7246 76.4134 82.6247 71.2137C83.5247 65.8137 82.3247 60.313 79.1247 55.9129C73.9247 48.4133 64.6251 44.9139 55.7253 47.2137C53.7253 47.8137 51.8247 48.6137 50.1247 49.7137L39.6247 56.4129C39.1247 56.7129 38.5245 56.9131 37.9245 57.1131C35.2246 57.813 32.4249 56.8133 30.8249 54.5135C29.9249 53.2135 29.5249 51.5129 29.8249 49.9129C30.125 48.3132 31.0247 47.0131 32.4245 46.1131L59.8249 28.6131C60.3249 28.3132 60.9251 28.1129 61.5251 27.9129C64.225 27.2131 67.0248 28.2136 68.6247 30.5135C69.4246 31.7135 69.8252 33.2132 69.7253 34.6131L69.6247 35.6131L70.6247 35.9129C74.5246 37.1129 78.1246 38.9134 81.4245 41.3133L82.8249 42.3133L83.3249 40.7137C83.6249 39.8137 83.8251 39.0131 84.0251 38.1131C84.925 32.7133 83.725 27.2133 80.5251 22.8133Z"
            />
          </svg>
        </a>
        <a
          href="https://tailwindcss.com/"
          target="_blank"
          aria-label="tailwind css"
          class="opacity-soft hover:opacity-100 transition-opacity"
          ><svg
            class="svgIcon transition-transform"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 54 33"
            ><g clip-path="url(#prefix__clip0)"
              ><path
                fill-rule="evenodd"
                d="M27 0c-7.2 0-11.7 3.6-13.5 10.8 2.7-3.6 5.85-4.95 9.45-4.05 2.054.513 3.522 2.004 5.147 3.653C30.744 13.09 33.808 16.2 40.5 16.2c7.2 0 11.7-3.6 13.5-10.8-2.7 3.6-5.85 4.95-9.45 4.05-2.054-.513-3.522-2.004-5.147-3.653C36.756 3.11 33.692 0 27 0zM13.5 16.2C6.3 16.2 1.8 19.8 0 27c2.7-3.6 5.85-4.95 9.45-4.05 2.054.514 3.522 2.004 5.147 3.653C17.244 29.29 20.308 32.4 27 32.4c7.2 0 11.7-3.6 13.5-10.8-2.7 3.6-5.85 4.95-9.45 4.05-2.054-.513-3.522-2.004-5.147-3.653C23.256 19.31 20.192 16.2 13.5 16.2z"
                clip-rule="evenodd"
              /></g
            ><defs
              ><clipPath id="prefix__clip0"
                ><path fill="#fff" d="M0 0h54v32.4H0z" /></clipPath
              ></defs
            ></svg
          ></a
        >
        <a
          href="https://vercel.com"
          target="_blank"
          aria-label="vercel"
          class="opacity-soft hover:opacity-100 transition-opacity"
          ><svg
            class="svgIcon transition-transform"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 128 128"
          >
            <path d="M64.002 8.576 128 119.424H0Zm0 0"></path>
          </svg>
        </a>
      </div>
    </div>
    <!--//////////////////-->
    <SectionTitle title="fonts used" />
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-3 p-3 *:text-white/90">
      <div class="flex items-center justify-center text-4xl text-center">
        <a
          class="hover:underline decoration-2 underline-offset-4"
          target="_blank"
          href="https://fonts.google.com/specimen/Ubuntu+Sans">Ubuntu Sans</a
        >
      </div>
      <div
        class="flex items-center justify-center font-suse-mono text-4xl text-center"
      >
        <a
          class="hover:underline decoration-2 underline-offset-4"
          target="_blank"
          href="https://fonts.google.com/specimen/SUSE+Mono">SUSE Mono</a
        >
      </div>
      <div
        class="flex items-center justify-center font-segmented text-3xl text-center"
      >
        <a
          class="hover:underline decoration-2 underline-offset-4"
          target="_blank"
          href="https://www.keshikan.net/fonts-e.html">DSEG-7</a
        >
      </div>
    </div>

    <!--//////////////////-->
    <SectionTitle title="colors used">
      (<a
        href="https://oklch.fyi/"
        target="_blank"
        class="font-suse-mono hover:text-white/90 hover:underline decoration-2 underline-offset-4 transition-colors"
        >oklch</a
      >)
    </SectionTitle>
    <div class="flex md:flex-row flex-col justify-between">
      <div
        class="flex flex-col lg:flex-row items-center justify-center flex-wrap gap-y-3 gap-x-3 md:w-full text-4xl text-center p-3"
      >
        <span class="bg-white text-black px-2">1 0 0</span>
        <span class="bg-black text-white px-2">0 0 0</span>
        <span class="sky-swatch flex flex-col px-2 tabular-nums whitespace-nowrap" title="the current sky, top to bottom">
          <span>{toOklch(sky.colors[0])}</span>
          <span style:color={horizonInk(sky.colors)}>{toOklch(sky.colors[3])}</span>
        </span>
      </div>
    </div>
    <!--//////////////////-->
    <SectionTitle title="source code" />
    <div class="flex md:flex-row flex-col justify-between">
      <div
        class="flex items-center justify-center gap-x-1 md:w-full text-4xl text-center px-3 pt-3 pb-9"
      >
        <a
          href="https://github.com/gabors0/new-gs0.me"
          target="_blank"
          class="text-4xl hover:underline decoration-2 underline-offset-4 text-white/90"
          >github</a
        >
      </div>
    </div>
  </div>
  <div
    class="fade-ascii md:col-span-2 pb-4! lg:pb-0 flex h-full items-center justify-center text-dim text-lift text-sm sm:text-base"
  >
    {#if repo}
      <div
        class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-3"
      >
        <span>build {repo.totalCommits}</span>
        <span>|</span>
        <a
          href={`https://github.com/gabors0/new-gs0.me/commit/${repo.latestCommitShortHash}`}
          target="_blank"
          class="font-suse-mono text-dim hover:text-white/90 hover:underline decoration-2 underline-offset-4 transition-colors"
        >
          {repo.latestCommitShortHash}
        </a>
      </div>
    {:else if repoError}
      <span class="px-3">{repoError}</span>
    {:else}
      <Spinner type="classic" />
    {/if}
  </div>
</div>

<style>
  .sky-swatch {
    background: var(--sky);
  }
  @keyframes fadeSplitTransform {
    0% {
      opacity: 0;
      transform: scale(0.98);
    }
    80% {
      opacity: 1;
      transform: scale(1);
    }
    100% {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes fadeSplitFilter {
    from {
      filter: blur(4px) brightness(3);
    }
    to {
      filter: blur(0) brightness(1);
    }
  }

  .fade-left {
    transform-origin: center right;
    animation:
      fadeSplitTransform 1.2s cubic-bezier(0.22, 1, 0.36, 1) backwards,
      fadeSplitFilter 0.5s ease-out backwards;
  }

  .fade-right {
    transform-origin: center left;
    animation:
      fadeSplitTransform 1.2s cubic-bezier(0.22, 1, 0.36, 1) 80ms backwards,
      fadeSplitFilter 0.5s ease-out 80ms backwards;
  }

  @keyframes fadeAsciiTransform {
    0% {
      opacity: 0;
      transform: translateY(16px) scale(0.98);
    }
    80% {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
    100% {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  .fade-ascii {
    transform-origin: center top;
    animation:
      fadeAsciiTransform 1.2s cubic-bezier(0.22, 1, 0.36, 1) 160ms backwards,
      fadeSplitFilter 0.5s ease-out 160ms backwards;
  }

  @media (max-width: 768px) {
    .fade-left,
    .fade-right {
      transform-origin: center;
      animation:
        fadeSplitTransform 1.2s cubic-bezier(0.22, 1, 0.36, 1) backwards,
        fadeSplitFilter 0.5s ease-out backwards;
    }
  }
</style>
