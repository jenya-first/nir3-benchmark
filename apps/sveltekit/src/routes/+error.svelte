<script lang="ts">
  import { page } from '$app/state';

  const notFound = $derived(page.status === 404);
</script>

<svelte:head>
  <title>{notFound ? 'Страница не найдена' : 'Ошибка сервера'} — NIR3 Benchmark</title>
  <meta
    name="description"
    content={notFound ? 'Запрошенная страница не существует' : 'Сервер не смог обработать запрос'}
  />
</svelte:head>

{#if notFound}
  <section class="status-page">
    <h1>Страница не найдена</h1>
    <p>Проверьте адрес или вернитесь на главную страницу.</p>
    <p>
      <a href="/">Вернуться на главную</a>
    </p>
  </section>
{:else}
  <section class="status-page" data-testid="page-error">
    <h1>Не удалось открыть страницу</h1>
    <p>Сервер не смог обработать запрос. Повторите попытку позже.</p>
    <p><a href="/">Вернуться на главную</a></p>
  </section>
{/if}
