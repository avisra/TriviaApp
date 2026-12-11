import { copyFileSync } from 'node:fs';

// Azure reads this configuration from the uploaded app directory. Keep the
// repository-root file as the single source and include it in every build.
copyFileSync(
  new URL('../staticwebapp.config.json', import.meta.url),
  new URL('../dist/staticwebapp.config.json', import.meta.url),
);
console.log('Included Azure hosting configuration in dist.');
