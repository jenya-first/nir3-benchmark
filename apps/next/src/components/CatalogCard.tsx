import Link from 'next/link';
import type { CatalogSummary } from '@nir3/benchmark-shared/api/types';

interface Props {
  href: string;
  name: string;
  description: string;
  image: CatalogSummary['image'];
  kind?: 'catalog' | 'showcase';
  timing?: string | undefined;
}

export default function CatalogCard({
  href,
  name,
  description,
  image,
  kind = 'catalog',
  timing,
}: Props) {
  return (
    <Link className="catalog-card" href={href} prefetch={false} data-card-kind={kind}>
      <span className="catalog-card__media">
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
      <span className="catalog-card__body">
        {kind === 'showcase' && <span className="catalog-card__kind">Витрина</span>}
        <span className="catalog-card__title">{name}</span>
        <span className="catalog-card__description">{description}</span>
      </span>
    </Link>
  );
}
