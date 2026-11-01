<script lang="ts">
  import { onMount, type Component, type ComponentProps } from 'svelte';
  import type ShowcaseModeAppType from '#lib/components/mode-benchmark/ShowcaseModeApp.svelte';
  import ShowcaseSkeleton from '#lib/components/mode-benchmark/ShowcaseSkeleton.svelte';
  import type { PageProps } from './$types';
  import '@nir3/styles/mode-benchmark.css';

  let { data }: PageProps = $props();
  let ShowcaseModeApp = $state<Component<ComponentProps<typeof ShowcaseModeAppType>> | null>(null);

  // The CSR boundary: the prerendered page holds only the skeleton, the browser loads the app.
  onMount(async () => {
    ShowcaseModeApp = (await import('#lib/components/mode-benchmark/ShowcaseModeApp.svelte'))
      .default;
  });
</script>

<svelte:head>
  <title>SvelteKit CSR — NIR3 Benchmark</title>
  <meta name="description" content="Контролируемый CSR-режим витрины" />
</svelte:head>

{#if ShowcaseModeApp}
  <ShowcaseModeApp initialData={null} expectedDatasetVersion={data.datasetVersion} mode="csr" />
{:else}
  <ShowcaseSkeleton mode="csr" />
{/if}
