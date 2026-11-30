// Readable, deterministic demo identifiers (design §5.3). The service still rejects any duplicate ID.
const FIRST_DEMO_NUMBER = 501;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function nextId(prefix: string, existingIds: readonly string[]): string {
  const pattern = new RegExp(`^${escapeRegExp(prefix)}-(\\d+)$`);
  let next = FIRST_DEMO_NUMBER;
  for (const id of existingIds) {
    const match = pattern.exec(id);
    if (match) next = Math.max(next, Number(match[1]) + 1);
  }
  return `${prefix}-${next}`;
}
