'use client';

import { useEffect, useState, type KeyboardEvent } from 'react';
import type { ProductDetail } from '@nir3/benchmark-shared/api/types';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';

type Image = ProductDetail['gallery'][number];

export default function ProductGallery({ images }: { images: Image[] }) {
  const [active, setActive] = useState(0);
  const [variantImage, setVariantImage] = useState<Image | null>(null);
  const image = variantImage ?? images[active] ?? images[0];
  useEffect(() => {
    const onVariantImage = (event: Event) => setVariantImage((event as CustomEvent<Image>).detail);
    window.addEventListener('nir3:variant-image', onVariantImage);
    return () => window.removeEventListener('nir3:variant-image', onVariantImage);
  }, []);
  if (!image) return null;
  const selectRelative = (offset: number) => {
    setVariantImage(null);
    setActive((current) => (current + offset + images.length) % images.length);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectRelative(-1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectRelative(1);
    }
    if (event.key === 'Home') {
      event.preventDefault();
      setVariantImage(null);
      setActive(0);
    }
    if (event.key === 'End') {
      event.preventDefault();
      setVariantImage(null);
      setActive(images.length - 1);
    }
  };
  return (
    <section
      className="product-gallery"
      aria-label="Галерея товара"
      data-testid="gallery-island"
      onKeyDown={onKeyDown}
    >
      <div className="product-gallery__main">
        <img
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          fetchPriority="high"
          decoding="async"
          data-testid="gallery-active-image"
          elementtiming={elementTiming.media}
        />
      </div>
      <div className="product-gallery__controls">
        <button
          type="button"
          aria-label="Предыдущее изображение"
          disabled={images.length < 2}
          onClick={() => selectRelative(-1)}
        >
          ‹
        </button>
        <div className="product-gallery__thumbs" role="group" aria-label="Миниатюры">
          {images.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className={!variantImage && index === active ? 'is-active' : ''}
              aria-label={`Показать изображение ${index + 1}`}
              aria-pressed={!variantImage && index === active}
              onClick={() => {
                setVariantImage(null);
                setActive(index);
              }}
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
          ))}
        </div>
        <button
          type="button"
          aria-label="Следующее изображение"
          disabled={images.length < 2}
          onClick={() => selectRelative(1)}
        >
          ›
        </button>
      </div>
    </section>
  );
}
