export function parseCsv(text) {
  const rows = [];
  let row = [];
  let current = '';
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];

    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      index += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === ',' && !inQuotes) {
      row.push(current.trim());
      current = '';
      continue;
    }

    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') {
        index += 1;
      }

      if (current.length || row.length) {
        row.push(current.trim());
        rows.push(row);
      }

      row = [];
      current = '';
      continue;
    }

    current += char;
  }

  if (current.length || row.length) {
    row.push(current.trim());
    rows.push(row);
  }

  return rows;
}

export function rowsToObjects(text) {
  const rows = parseCsv(text).filter((row) => row.some(Boolean));
  if (!rows.length) {
    return [];
  }

  const headers = rows[0].map((value) => value.toLowerCase());
  return rows.slice(1).map((row) =>
    headers.reduce((acc, header, index) => {
      acc[header] = row[index] ?? '';
      return acc;
    }, {}),
  );
}
