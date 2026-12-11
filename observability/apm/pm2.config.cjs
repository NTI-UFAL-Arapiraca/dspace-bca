// Retain PM2's official process definition and preload the agent in its workers.
const config = require('/app/dspace-ui.json');

for (const app of config.apps) {
  app.node_args = [
    ...[].concat(app.node_args || []),
    '--require=/etc/dspace-apm/start-node.cjs',
  ];
}

module.exports = config;
