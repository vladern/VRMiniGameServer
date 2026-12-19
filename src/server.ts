import { createServer } from 'node:http';
import { SERVER_VERSION } from './application/health/health-checker.js';
import { createArcade } from './composition-root.js';
import { buildYogaServer } from './infrastructure/graphql/yoga.js';

const PORT = Number(process.env.PORT || process.env.SERVER_PORT || 3333);
const yoga = buildYogaServer(createArcade());

const server = createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(JSON.stringify({ status: 'ok', version: SERVER_VERSION, endpoint: '/graphql' }));
    return;
  }
  return yoga(req, res);
});

server.listen(PORT, () => {
  console.log(`VR MiniGames GraphQL Server listening at http://localhost:${PORT}/graphql`);
});
