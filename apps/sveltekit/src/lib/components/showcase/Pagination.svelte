<script lang="ts">
  interface Props {
    page: number;
    pageCount: number;
    hrefForPage: (page: number) => string;
  }
  let { page, pageCount, hrefForPage }: Props = $props();
  const pages = $derived(Array.from({ length: pageCount }, (_, index) => index + 1));
</script>

{#if pageCount > 1}
  <nav class="showcase-pagination" aria-label="Страницы товаров">
    {#if page > 1}
      <a class="showcase-pagination__direction" rel="prev" href={hrefForPage(page - 1)}>
        ← Назад
      </a>
    {/if}
    <ol>
      {#each pages as item (item)}
        <li>
          {#if item === page}
            <span aria-current="page">{item}</span>
          {:else}
            <a href={hrefForPage(item)}>{item}</a>
          {/if}
        </li>
      {/each}
    </ol>
    {#if page < pageCount}
      <a class="showcase-pagination__direction" rel="next" href={hrefForPage(page + 1)}>
        Вперёд →
      </a>
    {/if}
  </nav>
{/if}
