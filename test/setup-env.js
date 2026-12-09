const fs = require('node:fs');
const { parseEnv } = require('node:util');

const env = parseEnv(fs.readFileSync('.env', 'utf8'));
process.env.DATABASE_URL = env.TEST_DATABASE_URL;