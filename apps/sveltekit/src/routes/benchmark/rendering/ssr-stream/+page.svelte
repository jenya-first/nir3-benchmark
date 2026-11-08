<script lang="ts">
  import ShowcaseModeApp from '#lib/components/mode-benchmark/ShowcaseModeApp.svelte';
  import ShowcaseSkeleton from '#lib/components/mode-benchmark/ShowcaseSkeleton.svelte';
  import type { PageProps } from './$types';
  import '@nir3/styles/mode-benchmark.css';

  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>SvelteKit потоковый SSR с гидратацией — NIR3 Benchmark</title>
  <meta name="description" content="Контролируемый режим потокового SSR витрины" />
</svelte:head>

<!-- The server renders the pending branch; the showcase appears when the streamed data arrives. -->
{#await data.initialData}
  <ShowcaseSkeleton mode="ssr-stream" />
{:then initialData}
  <ShowcaseModeApp {initialData} expectedDatasetVersion={data.datasetVersion} mode="ssr-stream" />
{:catch}
  <section class="mode-error">
    <h1>Витрина временно недоступна</h1>
    <p>Не удалось получить данные benchmark API.</p>
  </section>
{/await}
