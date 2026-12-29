/**
 * Clean, lightweight, RFC4180-compliant CSV Parser and Generator
 * Zero external dependencies.
 */

/**
 * Parses a standard CSV string into an array of objects based on header row.
 * Handles quoted fields, embedded commas, and escaped double quotes.
 *
 * @param {string} csvText
 * @returns {Array<Record<string, string>>}
 */
export function parseCsv(csvText) {
  if (!csvText || typeof csvText !== "string") return [];

  const lines = [];
  let currentField = "";
  let insideQuotes = false;
  let currentRow = [];

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        // Escaped double quote ("")
        currentField += '"';
        i++;
      } else {
        // Toggle quote state
        insideQuotes = !insideQuotes;
      }
    } else if (char === "," && !insideQuotes) {
      currentRow.push(currentField.trim());
      currentField = "";
    } else if ((char === "\r" || char === "\n") && !insideQuotes) {
      if (char === "\r" && nextChar === "\n") {
        i++; // Skip \n in CRLF
      }
      currentRow.push(currentField.trim());
      currentField = "";
      if (currentRow.some((field) => field.length > 0)) {
        lines.push(currentRow);
      }
      currentRow = [];
    } else {
      currentField += char;
    }
  }

  // Push last field & row if present
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((field) => field.length > 0)) {
      lines.push(currentRow);
    }
  }

  if (lines.length < 2) return [];

  const headers = lines[0].map((h) => h.replace(/^["']|["']$/g, "").trim());
  const records = [];

  for (let r = 1; r < lines.length; r++) {
    const row = lines[r];
    const record = {};
    for (let c = 0; c < headers.length; c++) {
      record[headers[c]] = row[c] !== undefined ? row[c] : "";
    }
    records.push(record);
  }

  return records;
}

/**
 * Generates an RFC4180-compliant CSV string from an array of objects.
 *
 * @param {Array<string>} headers
 * @param {Array<Record<string, any>>} rows
 * @returns {string}
 */
export function generateCsv(headers, rows) {
  const escapeField = (val) => {
    if (val === null || val === undefined) return '""';
    const str = String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerLine = headers.map(escapeField).join(",");
  const rowLines = rows.map((row) =>
    headers.map((h) => escapeField(row[h])).join(",")
  );

  return [headerLine, ...rowLines].join("\r\n");
}

