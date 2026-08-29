import { fixtureData } from '@nir3/fixtures';

export function getBuildFixtureData(expectedDatasetVersion: string) {
  if (fixtureData.manifest.datasetVersion !== expectedDatasetVersion) {
    throw new Error(`Build dataset version mismatch: expected ${expectedDatasetVersion}, received ${fixtureData.manifest.datasetVersion}.`);
  }
  return fixtureData;
}
