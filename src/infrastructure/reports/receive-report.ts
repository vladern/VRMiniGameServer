import { mkdir, writeFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { readBody } from './read-body.js';
import { reportId } from './report-id.js';

const MOST_BYTES = 200_000;

/** Keeps the performance report a headset sends as a file. Only for the local server: the deployed one doesn't have it. */
export async function receiveReport(request: IncomingMessage, response: ServerResponse, folder: string): Promise<void> {
  const answer = (status: number): void => void response.writeHead(status).end();
  if (request.method !== 'POST') return answer(405);
  const body = await readBody(request, MOST_BYTES);
  if (body === null) return answer(413);
  const id = reportId(body);
  if (!id) return answer(400);
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, `relieve-${id}.json`), body);
  console.log(`Relieve report ${id} received`);
  answer(204);
}
