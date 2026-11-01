<script lang="ts">
  let { mode }: { mode: string } = $props();
</script>

<!-- Shared loading markup: prerendered by the CSR page and rendered by the app in the browser. -->
<div
  class="mode-skeleton"
  data-render-mode={mode}
  data-testid="mode-skeleton"
  aria-label="Загрузка витрины"
>
  <div class="mode-skeleton__header"></div>
  <div class="mode-skeleton__body">
    <div class="mode-skeleton__filters"></div>
    <div class="mode-skeleton__grid">
      {#each { length: 24 }, index (index)}<span></span>{/each}
    </div>
  </div>
</div>
