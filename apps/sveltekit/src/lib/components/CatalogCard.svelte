<script lang="ts">
  import type { CatalogSummary } from '@nir3/benchmark-shared/api/types';

  interface Props {
    href: string;
    name: string;
    description: string;
    image: CatalogSummary['image'];
    kind?: 'catalog' | 'showcase';
    timing?: string | undefined;
  }
  let { href, name, description, image, kind = 'catalog', timing }: Props = $props();
</script>

<a class="catalog-card" {href} data-card-kind={kind}>
  <span class="catalog-card__media">
    <img
      src={image.src}
      alt={image.alt}
      width={image.width}
      height={image.height}
      loading="lazy"
      decoding="async"
      elementtiming={timing}
    />
  </span>
  <span class="catalog-card__body">
    {#if kind === 'showcase'}<span class="catalog-card__kind">Витрина</span>{/if}
    <span class="catalog-card__title">{name}</span>
    <span class="catalog-card__description">{description}</span>
  </span>
</a>
