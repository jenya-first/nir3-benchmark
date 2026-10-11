import { type SubmitEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  parseShowcaseQuery,
  serializeCanonicalShowcaseQuery,
} from '@nir3/benchmark-shared/api/query';
import type { ShowcasePageResponse, ShowcaseQuery } from '@nir3/benchmark-shared/api/types';

interface Props {
  filters: ShowcasePageResponse['filters'];
  applied: ShowcasePageResponse['appliedFilters'];
  query: ShowcaseQuery;
}
export default function ShowcaseFilters({ filters, applied, query }: Props) {
  const navigate = useNavigate();
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) => {
      if (typeof value === 'string') params.append(key, value);
    });
    params.set('page', '1');
    try {
      navigate(serializeCanonicalShowcaseQuery(parseShowcaseQuery(params)));
    } catch {
      navigate(`?${params}`);
    }
  };
  return (
    <form
      className="showcase-filters"
      method="get"
      data-showcase-filters
      onSubmit={submit}
      onChange={(event) => {
        const target = event.target;
        if (
          target instanceof HTMLSelectElement ||
          (target instanceof HTMLInputElement && target.type === 'checkbox')
        )
          event.currentTarget.requestSubmit();
      }}
    >
      <input type="hidden" name="page" value="1" data-page-input />
      {query.pageSize !== undefined && query.pageSize !== 24 && (
        <input type="hidden" name="pageSize" value={query.pageSize} />
      )}
      <div className="showcase-filters__sort">
        <label htmlFor="showcase-sort">Сортировка</label>
        <select id="showcase-sort" name="sort" defaultValue={query.sort}>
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
                defaultChecked={applied[filter.key].includes(option.value)}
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
        <Link to="?page=1&sort=price-asc">Сбросить</Link>
      </div>
    </form>
  );
}
