const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) and applies RFC 4180 CSV escaping.
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw =
    value === null || value === undefined ? "" : String(value);
  const normalized = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const safe = FORMULA_PREFIX_RE.test(normalized)
    ? `'${normalized}`
    : normalized;
  if (/[",\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export interface CsvColumn<T> {
  header: string;
  accessor: (row: T) => unknown;
}

export function buildSafeCsv<T>(
  rows: readonly T[],
  columns: readonly CsvColumn<T>[]
): string {
  const headerLine = columns.map(c => sanitizeCsvCell(c.header)).join(",");
  const dataLines = rows.map(row =>
    columns.map(c => sanitizeCsvCell(c.accessor(row))).join(",")
  );
  return [headerLine, ...dataLines].join("\r\n") + "\r\n";
}
