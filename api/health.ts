import type { IncomingMessage, ServerResponse } from 'node:http';
import { createHealthChecker } from '../src/composition-root.js';

const healthChecker = createHealthChecker('unchecked');

export default function handler(_req: IncomingMessage, res: ServerResponse): void {
  const { status, version, uptimeSeconds } = healthChecker.run();
  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(
    JSON.stringify({
      status,
      version,
      uptimeSeconds,
      graphqlEndpoint: '/graphql',
    })
  );
}
