<script lang="ts">
  import ShowcaseModeApp from '#lib/components/mode-benchmark/ShowcaseModeApp.svelte';
  import type { PageProps } from './$types';
  import '@nir3/styles/mode-benchmark.css';

  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>SvelteKit SSG с гидратацией — NIR3 Benchmark</title>
  <meta name="description" content="Контролируемый SSG-режим витрины" />
</svelte:head>

<ShowcaseModeApp
  initialData={data.initialData}
  expectedDatasetVersion={data.datasetVersion}
  mode="ssg"
/>
