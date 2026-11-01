<script lang="ts">
  import { page } from '$app/state';
</script>

<svelte:head>
  <title>{page.error?.title ?? 'Ошибка'} — NIR3 Benchmark</title>
  <meta name="description" content={page.error?.message ?? ''} />
</svelte:head>

<section class="showcase-error" data-testid="showcase-error">
  <p class="showcase-error__code">Ошибка {page.status}</p>
  <h1>{page.error?.title}</h1>
  <p>{page.error?.message}</p>
  <a href="/catalogs">Вернуться в каталоги</a>
</section>
