<script setup lang="ts">
import type { ProductDetail } from '@nir3/benchmark-shared/api/types';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';

type Image = ProductDetail['gallery'][number];

const { images } = defineProps<{ images: Image[] }>();
const active = ref(0);
const variantImage = shallowRef<Image | null>(null);
const image = computed(() => variantImage.value ?? images[active.value] ?? images[0]);

const onVariantImage = (event: Event) =>
  (variantImage.value = (event as CustomEvent<Image>).detail);
onMounted(() => window.addEventListener('nir3:variant-image', onVariantImage));
onBeforeUnmount(() => window.removeEventListener('nir3:variant-image', onVariantImage));

const select = (index: number) => {
  variantImage.value = null;
  active.value = index;
};
const selectRelative = (offset: number) =>
  select((active.value + offset + images.length) % images.length);
function onKeydown(event: KeyboardEvent) {
  const targets: Record<string, number> = {
    ArrowLeft: (active.value - 1 + images.length) % images.length,
    ArrowRight: (active.value + 1) % images.length,
    Home: 0,
    End: images.length - 1,
  };
  const index = targets[event.key];
  if (index === undefined) return;
  event.preventDefault();
  select(index);
}
</script>

<template>
  <section
    v-if="image"
    class="product-gallery"
    aria-label="Галерея товара"
    data-testid="gallery-island"
    @keydown="onKeydown"
  >
    <div class="product-gallery__main">
      <img
        :src="image.src"
        :alt="image.alt"
        :width="image.width"
        :height="image.height"
        fetchpriority="high"
        decoding="async"
        data-testid="gallery-active-image"
        :elementtiming="elementTiming.media"
      />
    </div>
    <div class="product-gallery__controls">
      <button
        type="button"
        aria-label="Предыдущее изображение"
        :disabled="images.length < 2"
        @click="selectRelative(-1)"
      >
        ‹
      </button>
      <div class="product-gallery__thumbs" role="group" aria-label="Миниатюры">
        <button
          v-for="(item, index) in images"
          :key="item.id"
          type="button"
          :class="!variantImage && index === active ? 'is-active' : ''"
          :aria-label="`Показать изображение ${index + 1}`"
          :aria-pressed="!variantImage && index === active"
          data-testid="gallery-thumbnail"
          @click="select(index)"
        >
          <img
            :src="item.src"
            alt=""
            :width="item.width"
            :height="item.height"
            :loading="index === 0 ? 'eager' : 'lazy'"
          />
        </button>
      </div>
      <button
        type="button"
        aria-label="Следующее изображение"
        :disabled="images.length < 2"
        @click="selectRelative(1)"
      >
        ›
      </button>
    </div>
  </section>
</template>
