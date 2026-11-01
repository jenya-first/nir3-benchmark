<script lang="ts">
  import type { Snippet } from 'svelte';
  import SiteFooter from '#lib/components/SiteFooter.svelte';
  import SiteHeader from '#lib/components/SiteHeader.svelte';
  import '@nir3/styles/reset.css';
  import '@nir3/styles/tokens.css';
  import '@nir3/styles/layout.css';

  let { children }: { children: Snippet } = $props();
</script>

<a class="skip-link" href="#main-content">Перейти к содержимому</a>
<div class="page-shell">
  <SiteHeader />
  <main id="main-content" class="main-content" tabindex="-1">
    {@render children()}
  </main>
  <SiteFooter />
</div>
