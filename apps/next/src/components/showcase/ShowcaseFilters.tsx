'use client';

import type { ChangeEvent } from 'react';
import type { ShowcasePageResponse, ShowcaseQuery } from '@nir3/benchmark-shared/api/types';

interface Props {
  filters: ShowcasePageResponse['filters'];
  applied: ShowcasePageResponse['appliedFilters'];
  query: ShowcaseQuery;
}

// A plain GET form works without JavaScript; after hydration a change submits page 1.
export default function ShowcaseFilters({ filters, applied, query }: Props) {
  const onChange = (event: ChangeEvent<HTMLFormElement>) => {
    const target = event.target as EventTarget;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return;
    if (target instanceof HTMLInputElement && target.type === 'number') return;
    const form = event.currentTarget;
    const page = form.querySelector('[data-page-input]');
    if (page instanceof HTMLInputElement) page.value = '1';
    form.requestSubmit();
  };
  return (
    <form className="showcase-filters" method="get" data-showcase-filters onChange={onChange}>
      <input type="hidden" name="page" value="1" data-page-input />
      {query.pageSize !== undefined && query.pageSize !== 24 && (
        <input type="hidden" name="pageSize" value={query.pageSize} />
      )}
      <div className="showcase-filters__sort">
        <label htmlFor="showcase-sort">Сортировка</label>
        <select id="showcase-sort" name="sort" defaultValue={query.sort ?? 'price-asc'}>
          <option value="price-asc">Сначала дешевле</option>
          <option value="price-desc">Сначала дороже</option>
          <option value="title-asc">По названию</option>
        </select>
      </div>
      {filters.map((filter) => (
        <fieldset key={filter.key} className="showcase-filters__group">
          <legend>{filter.label}</legend>
          {filter.options.map((option) => (
            <label key={option.value} className="showcase-filters__option">
              <input
                type="checkbox"
                name={filter.key}
                value={option.value}
                defaultChecked={applied[filter.key as 'quality' | 'viscosity' | 'brand'].includes(
                  option.value,
                )}
              />
              <span>{option.label}</span>
              <small>{option.count}</small>
            </label>
          ))}
        </fieldset>
      ))}
      <fieldset className="showcase-filters__group showcase-filters__prices">
        <legend>Цена, коп.</legend>
        <label>
          От{' '}
          <input type="number" name="priceMin" min="0" step="100" defaultValue={query.priceMin} />
        </label>
        <label>
          До{' '}
          <input type="number" name="priceMax" min="0" step="100" defaultValue={query.priceMax} />
        </label>
      </fieldset>
      <div className="showcase-filters__actions">
        <button type="submit">Применить</button>
        <a href="?page=1&sort=price-asc">Сбросить</a>
      </div>
    </form>
  );
}
