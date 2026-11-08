<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { goto } from '$app/navigation';
  import { BenchmarkApiError } from '@nir3/benchmark-shared/api/errors';
  import {
    parseShowcaseQuery,
    serializeCanonicalShowcaseQuery,
  } from '@nir3/benchmark-shared/api/query';
  import type { ShowcasePageResponse } from '@nir3/benchmark-shared/api/types';
  import { elementTiming } from '@nir3/benchmark-shared/element-timing';
  import { formatRubles } from '@nir3/benchmark-shared/money';
  import { createBrowserApiClient } from '#lib/browser-api.js';
  import ShowcaseSkeleton from './ShowcaseSkeleton.svelte';

  interface Props {
    initialData: ShowcasePageResponse | null;
    expectedDatasetVersion: string;
    mode: 'ssg' | 'ssr' | 'ssr-stream' | 'csr';
  }
  type FilterKey = 'quality' | 'viscosity' | 'brand';

  // Each mode page renders the app once; the initial data is not replaced by the router.
  let { initialData, expectedDatasetVersion, mode }: Props = $props();
  // svelte-ignore state_referenced_locally
  let data = $state.raw(initialData);
  let error = $state(false);
  // svelte-ignore state_referenced_locally
  let loading = $state(initialData === null);
  let hydrated = $state(false);
  let controller: AbortController | null = null;
  let activeRequest = 0;

  // Shallow routing keeps the URL and history in the router without rerunning page loads.
  const setUrl = (search: string, replace: boolean) =>
    goto(`${location.pathname}${search}${location.hash}`, {
      shallow: true,
      replace,
      state: {},
    });

  async function load(query: URLSearchParams, updateUrl: boolean) {
    controller?.abort();
    const currentController = new AbortController();
    controller = currentController;
    const requestId = ++activeRequest;
    loading = true;
    error = false;
    try {
      const result = await createBrowserApiClient(
        expectedDatasetVersion,
        currentController.signal,
      ).getShowcase('motor-oils', parseShowcaseQuery(query));
      if (requestId !== activeRequest) return;
      data = result;
      if (updateUrl)
        await setUrl(serializeCanonicalShowcaseQuery(parseShowcaseQuery(query)), false);
    } catch (cause) {
      if (
        requestId === activeRequest &&
        !(cause instanceof BenchmarkApiError && cause.code === 'ABORTED')
      )
        error = true;
    } finally {
      if (requestId === activeRequest) {
        loading = false;
        controller = null;
      }
    }
  }

  onMount(() => {
    hydrated = true;
    // Hydration mounts the app before the router finishes starting; normalize the URL after it.
    void tick().then(() => setUrl('', true));
    if (initialData === null)
      void load(new URLSearchParams('page=1&pageSize=24&sort=price-asc'), false);
    const onPopState = () => void load(new URLSearchParams(location.search), false);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      activeRequest++;
      controller?.abort();
      controller = null;
    };
  });

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    const query = new URLSearchParams(new FormData(event.currentTarget) as never);
    query.set('page', '1');
    void load(query, true);
  }
  function goToPage(page: number) {
    const query = new URLSearchParams(location.search);
    query.set('page', String(page));
    if (!query.has('sort')) query.set('sort', data?.sort ?? 'price-asc');
    void load(query, true);
  }
</script>

{#if !data && loading}
  <ShowcaseSkeleton {mode} />
{:else if !data || error}
  <section class="mode-error" data-render-mode={mode}>
    <h1>Витрина временно недоступна</h1>
    <p>Не удалось получить данные benchmark API.</p>
  </section>
{:else}
  <div
    class="mode-showcase"
    data-render-mode={mode}
    data-testid="mode-app"
    data-ready={hydrated && !loading}
  >
    <header class="mode-showcase__header">
      <div>
        <h1 elementtiming={elementTiming.title}>{data.showcase.name}</h1>
        <p>{data.showcase.description}</p>
      </div>
      <p>
        <strong>{data.products.total}</strong> товаров
      </p>
    </header>
    <div class="mode-showcase__layout">
      {#key serializeCanonicalShowcaseQuery({ sort: data.sort, ...data.appliedFilters })}
        <form class="mode-filters" onsubmit={submit}>
          <label>
            Сортировка
            <select name="sort">
              <option value="price-asc" selected={data.sort === 'price-asc'}>Сначала дешевле</option
              >
              <option value="price-desc" selected={data.sort === 'price-desc'}
                >Сначала дороже</option
              >
              <option value="title-asc" selected={data.sort === 'title-asc'}>По названию</option>
            </select>
          </label>
          {#each data.filters as filter (filter.key)}
            <fieldset>
              <legend>{filter.label}</legend>
              {#each filter.options as option (option.value)}
                <label>
                  <input
                    type="checkbox"
                    name={filter.key}
                    value={option.value}
                    defaultChecked={data.appliedFilters[filter.key as FilterKey].includes(
                      option.value,
                    )}
                  />
                  <span>{option.label}</span>
                  <small>{option.count}</small>
                </label>
              {/each}
            </fieldset>
          {/each}
          <button type="submit">Применить</button>
        </form>
      {/key}
      <section aria-label="Товары" aria-busy={loading}>
        <div class="mode-product-grid">
          {#each data.products.items as product, index (product.id)}
            <article
              class="mode-product-card"
              data-product-id={product.id}
              data-testid="mode-product-card"
            >
              <a href={`/products/${product.slug}`}>
                <img
                  src={product.image.src}
                  alt={product.image.alt}
                  width={product.image.width}
                  height={product.image.height}
                  loading="lazy"
                  elementtiming={index === 0 ? elementTiming.media : undefined}
                />
                <h2>{product.title}</h2>
              </a>
              <p>{product.shortDescription}</p>
              <strong>от {formatRubles(product.minPrice.amountMinor)}</strong>
            </article>
          {/each}
        </div>
        {#if data.products.items.length === 0}<p class="mode-empty">Товары не найдены</p>{/if}
        {#if data.products.pageCount > 1}
          <nav class="mode-pagination" aria-label="Страницы товаров">
            {#each { length: data.products.pageCount }, index (index)}
              {@const page = index + 1}
              <button
                type="button"
                disabled={page === data.products.page}
                aria-current={page === data.products.page ? 'page' : undefined}
                onclick={() => goToPage(page)}
              >
                {page}
              </button>
            {/each}
          </nav>
        {/if}
      </section>
    </div>
  </div>
{/if}
