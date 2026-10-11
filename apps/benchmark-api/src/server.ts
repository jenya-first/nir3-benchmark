import { createApp } from './app.js';
import { readConfig } from './config.js';
import { assertFixtureIntegrity, fixtureData } from '@nir3/fixtures';

const config = readConfig();
assertFixtureIntegrity(fixtureData, config.datasetVersion);
const app = createApp(config);

try {
  await app.listen(config);
} catch (error) {
  app.log.error(error);
  process.exitCode = 1;
}
