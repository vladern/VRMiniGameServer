import type { IncomingMessage, ServerResponse } from 'node:http';
import { defaultStore } from '../src/infrastructure/store.js';

export default function handler(_req: IncomingMessage, res: ServerResponse): void {
  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(
    JSON.stringify({
      status: 'ok',
      version: '2.0.0',
      uptimeSeconds: defaultStore.getUptimeSeconds(),
      graphqlEndpoint: '/graphql',
    })
  );
}
