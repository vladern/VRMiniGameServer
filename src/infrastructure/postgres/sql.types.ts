/** Runs one parameterized statement and returns its rows. */
export type SqlQuery = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
