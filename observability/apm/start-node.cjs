const { readFileSync } = require('node:fs');
const apm = require('/opt/dspace/apm-node/node_modules/elastic-apm-node');

if (!process.env.ELASTIC_APM_SERVER_URL?.startsWith('https://')) {
  throw new Error('DSPACE_APM_SERVER_URL deve usar HTTPS');
}

const secretToken = readFileSync('/run/secrets/dspace_apm_token', 'utf8').trim();
if (!secretToken) {
  throw new Error('Token do Elastic APM vazio');
}

apm.start({ secretToken });
