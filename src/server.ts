import { createServer } from 'node:http';
import { buildYogaServer } from './graphql/yoga.js';

const PORT = Number(process.env.PORT || process.env.SERVER_PORT || 3333);
const yoga = buildYogaServer();

const server = createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(JSON.stringify({ status: 'ok', version: '2.0.0', endpoint: '/graphql' }));
    return;
  }
  return yoga(req, res);
});

server.listen(PORT, () => {
  console.log(`VR MiniGames GraphQL Server listening at http://localhost:${PORT}/graphql`);
});
