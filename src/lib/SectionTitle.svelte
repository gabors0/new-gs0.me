<script lang="ts">
  let { title }: { title: string } = $props();
</script>

<div class="flex items-center">
  <span
    aria-hidden="true"
    class="flex-1 border-t border-white/30"
  ></span>
  <span class="shrink-0 px-3 py-3 text-lg opacity-soft"
    >{title}</span
  >
  <span
    aria-hidden="true"
    class="flex-1 border-t border-white/30"
  ></span>
</div>
