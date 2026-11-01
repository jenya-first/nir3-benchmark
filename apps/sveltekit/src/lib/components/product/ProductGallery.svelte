<script lang="ts">
  import { onMount } from 'svelte';
  import type { ProductDetail } from '@nir3/benchmark-shared/api/types';
  import { elementTiming } from '@nir3/benchmark-shared/element-timing';

  type Image = ProductDetail['gallery'][number];

  // The page remounts the gallery for every product, so the initial images are final.
  let { images }: { images: Image[] } = $props();
  let active = $state(0);
  let variantImage = $state<Image | null>(null);
  const image = $derived(variantImage ?? images[active] ?? images[0]);

  onMount(() => {
    const onVariantImage = (event: Event) => (variantImage = (event as CustomEvent<Image>).detail);
    window.addEventListener('nir3:variant-image', onVariantImage);
    return () => window.removeEventListener('nir3:variant-image', onVariantImage);
  });

  const select = (index: number) => {
    variantImage = null;
    active = index;
  };
  const selectRelative = (offset: number) =>
    select((active + offset + images.length) % images.length);
  const onkeydown = (event: KeyboardEvent) => {
    const targets: Record<string, number> = {
      ArrowLeft: (active - 1 + images.length) % images.length,
      ArrowRight: (active + 1) % images.length,
      Home: 0,
      End: images.length - 1,
    };
    const index = targets[event.key];
    if (index === undefined) return;
    event.preventDefault();
    select(index);
  };
</script>

{#if image}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <section
    class="product-gallery"
    aria-label="Галерея товара"
    data-testid="gallery-island"
    {onkeydown}
  >
    <div class="product-gallery__main">
      <img
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        fetchpriority="high"
        decoding="async"
        data-testid="gallery-active-image"
        elementtiming={elementTiming.media}
      />
    </div>
    <div class="product-gallery__controls">
      <button
        type="button"
        aria-label="Предыдущее изображение"
        disabled={images.length < 2}
        onclick={() => selectRelative(-1)}
      >
        ‹
      </button>
      <div class="product-gallery__thumbs" role="group" aria-label="Миниатюры">
        {#each images as item, index (item.id)}
          <button
            type="button"
            class={!variantImage && index === active ? 'is-active' : ''}
            aria-label={`Показать изображение ${index + 1}`}
            aria-pressed={!variantImage && index === active}
            onclick={() => select(index)}
            data-testid="gallery-thumbnail"
          >
            <img
              src={item.src}
              alt=""
              width={item.width}
              height={item.height}
              loading={index === 0 ? 'eager' : 'lazy'}
            />
          </button>
        {/each}
      </div>
      <button
        type="button"
        aria-label="Следующее изображение"
        disabled={images.length < 2}
        onclick={() => selectRelative(1)}
      >
        ›
      </button>
    </div>
  </section>
{/if}
