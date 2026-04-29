/** RFC 4180 스타일 CSV 파서 (따옴표·쉼표 포함 셀 처리). */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  const len = text.length;

  const pushCell = () => {
    row.push(cell);
    cell = "";
  };

  const pushRow = () => {
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < len; i++) {
    const c = text[i]!;
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      pushCell();
    } else if (c === "\r") {
      continue;
    } else if (c === "\n") {
      pushCell();
      pushRow();
    } else {
      cell += c;
    }
  }
  pushCell();
  if (row.length > 1 || row[0] !== "") {
    rows.push(row);
  }

  return rows;
}
