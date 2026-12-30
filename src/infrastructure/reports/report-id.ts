/** The id of a report if it looks like one, a date such as 2026-12-29T10-28-36: it becomes the name of a file. */
export function reportId(body: string): string | null {
  try {
    const { id } = (JSON.parse(body) ?? {}) as { id?: unknown };
    return typeof id === 'string' && /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
