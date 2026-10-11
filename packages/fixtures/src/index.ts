import catalogs from '../data/catalogs.json' with { type: 'json' };
import manifest from '../data/manifest.json' with { type: 'json' };
import products from '../data/products.json' with { type: 'json' };
import recommendations from '../data/recommendations.json' with { type: 'json' };
import showcases from '../data/showcases.json' with { type: 'json' };

export const fixtureData = Object.freeze({
  catalogs,
  manifest,
  products,
  recommendations,
  showcases,
});
export { assertFixtureIntegrity, computeDatasetSha256 } from './integrity.js';
