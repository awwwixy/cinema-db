const fs = require('node:fs');
const { parseEnv } = require('node:util');
const { execSync } = require('node:child_process');

module.exports = function globalSetup() {
  const env = parseEnv(fs.readFileSync('.env', 'utf8'));
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: env.TEST_DATABASE_URL },
    stdio: 'inherit',
  });
};