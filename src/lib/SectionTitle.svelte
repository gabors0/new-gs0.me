<script lang="ts">
  import type { Snippet } from "svelte";

  // children go after the title, e.g. for a link
  let { title, children }: { title: string; children?: Snippet } = $props();
</script>

<div class="flex items-center">
  <span
    aria-hidden="true"
    class="flex-1 border-t border-white/30"
  ></span>
  <span class="shrink-0 px-3 py-3 text-lg opacity-soft"
    >{title}
    {@render children?.()}</span
  >
  <span
    aria-hidden="true"
    class="flex-1 border-t border-white/30"
  ></span>
</div>
