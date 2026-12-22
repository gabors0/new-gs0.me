<script>
  import Project from "$lib/Project.svelte";
  import { spotlight } from "$lib/actions/spotlight.js";

  const web = [
    {
      title: "lfm-tools",
      license: "MIT",
      description:
        "a last.fm toolbox in the spirit of open scrobbler. scrobble tracks and whole albums manually, find duplicate scrobbles, export your history, and clear or restore your loved tracks. sadly it only partly works now since last.fm needs pro for full api usage",
      link: "https://lfmtools.gs0.me",
      repo: "lfm-tools",
      stack: "nextjs,react,tailwind,vercel",
    },
    {
      title: "configfetch",
      license: "MIT",
      description:
        "a browser-based editor for creating fastfetch configuration files with a live preview",
      link: "https://ff.gs0.me",
      repo: "configfetch",
      stack: "svelte,tailwind,vercel",
    },
    {
      title: "unduck-startpage",
      license: "MIT",
      description:
        "a startpage for theo browne's unduck (duckduckgo's bangs but faster). mostly for browsers that don't allow setting a custom search engine, like the one in the steam overlay",
      link: "https://start.gs0.me",
      repo: "unduck-startpage",
      stack: "svelte,tailwind,vercel",
    },
  ];

  const desktop = [
    {
      title: "SLOPP",
      license: "GPL-3.0",
      description:
        "a xampp clone written in with rust using gpui for school use",
      link: "https://slopp.gs0.me",
      repo: "slopp",
      stack: "rust",
    },
    {
      title: "instally",
      license: "MIT",
      description: "a macOS-style drag-and-drop appimage installer for linux made with anomalyco/rune",
      link: "",
      repo: "instally",
      stack: "rust",
    }
  ];
</script>

<svelte:head>
  <meta name="robots" content="noindex" />
</svelte:head>

<div
  class="page-content flex flex-col gap-5 pt-25 pb-5 mx-5 md:mx-auto fade-center max-w-3xl"
>
  <div
    use:spotlight
    class="spotlight bg-black/30 border border-white/30 bg-blend-darken w-full sm:flex-1 sm:min-w-0"
  >
    <h1 class="font-semibold p-4 text-3xl text-center text-white/90">web</h1>
    <hr class="w-full text-white/30" />
    <div
      class="flex flex-col divide-y divide-white/30 sm:[&>*:nth-child(2n+1):last-child]:col-span-2"
    >
      {#each web as project (project.title)}
        <Project {...project} />
      {/each}
    </div>
  </div>
  <div
    use:spotlight
    class="spotlight bg-black/30 border border-white/30 bg-blend-darken w-full sm:flex-1 sm:min-w-0"
  >
    <h1 class="font-semibold p-4 text-3xl text-center text-white/90">desktop</h1>
    <hr class="w-full text-white/30" />
    <div
      class="flex flex-col divide-y divide-white/30 sm:[&>*:nth-child(2n+1):last-child]:col-span-2"
    >
      {#each desktop as project (project.title)}
        <Project {...project} />
      {/each}
    </div>
  </div>
  <!-- <div
    use:spotlight
    class="spotlight bg-black/30 border border-white/30 bg-blend-darken w-full sm:flex-1 sm:min-w-0"
  >
    <h1 class="font-semibold p-4 text-3xl text-center text-white/90">other</h1>
    <hr class="w-full text-white/30" />
    <div class="p-3">
      <i class="opacity-50 text-center w-full">nothing here yet</i>
    </div>
  </div> -->
</div>

<style>
  @keyframes fadeCenterTransform {
    0% {
      opacity: 0;
      transform: translateY(20px) scale(0.96);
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

  @keyframes fadeCenterFilter {
    from {
      filter: blur(4px) brightness(3);
    }
    to {
      filter: blur(0) brightness(1);
    }
  }

  .fade-center {
    animation:
      fadeCenterTransform 1.3s cubic-bezier(0.22, 1, 0.36, 1) 80ms both,
      fadeCenterFilter 0.5s ease-out 80ms both;
    will-change: opacity, transform, filter;
  }
</style>
