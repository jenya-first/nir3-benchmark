import { createApp } from './app.js';
import { readConfig } from './config.js';

const config = readConfig();
const app = createApp(config);

try {
  await app.listen(config);
} catch (error) {
  app.log.error(error);
  process.exitCode = 1;
}
