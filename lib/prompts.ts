import { parseCSV } from "./csv";

export type PromptItem = {
  id: string;
  category: string;
  text: string;
};

/** 레거시: 열 B~F → 0-based 인덱스 1~5 */
const LEGACY_COL_MIN = 1;
const LEGACY_COL_MAX = 5;

function padRow(row: string[], minLength: number): string[] {
  const next = row.slice();
  while (next.length < minLength) {
    next.push("");
  }
  return next;
}

/** 1행이 「항목 | 프롬프트」 형태인지 (신규 시트 구조) */
function isCategoryPromptPairLayout(headerRow: string[]): boolean {
  const h = padRow(headerRow, 2);
  const a = (h[0] ?? "").trim();
  const b = (h[1] ?? "").trim();
  return (
    (a === "항목" || a.includes("항목")) &&
    (b === "프롬프트" || b.includes("프롬프트"))
  );
}

/** 신규: A열=카테고리(연구·분석·…), B열=프롬프트 본문 */
function buildFromPairRows(rows: string[][]): {
  categories: string[];
  prompts: PromptItem[];
} {
  const categories: string[] = [];
  const seen = new Set<string>();
  const prompts: PromptItem[] = [];

  for (let r = 1; r < rows.length; r++) {
    const row = padRow(rows[r] ?? [], 2);
    const category = (row[0] ?? "").trim();
    const text = (row[1] ?? "").trim();
    if (!category || !text) continue;

    if (!seen.has(category)) {
      seen.add(category);
      categories.push(category);
    }
    prompts.push({
      id: `p-${r}`,
      category,
      text,
    });
  }

  return { categories, prompts };
}

/** 레거시: 1행 B~F에 카테고리명, 2행부터 각 열에 프롬프트 */
function buildFromLegacyColumns(rows: string[][]): {
  categories: string[];
  prompts: PromptItem[];
} {
  const headerRow = padRow(rows[0] ?? [], LEGACY_COL_MAX + 1);
  const categories: string[] = [];
  for (let col = LEGACY_COL_MIN; col <= LEGACY_COL_MAX; col++) {
    const name = (headerRow[col] ?? "").trim();
    categories.push(name || `열 ${col + 1}`);
  }

  const prompts: PromptItem[] = [];
  for (let col = LEGACY_COL_MIN; col <= LEGACY_COL_MAX; col++) {
    const category = categories[col - LEGACY_COL_MIN] ?? `열 ${col + 1}`;
    for (let r = 1; r < rows.length; r++) {
      const row = padRow(rows[r] ?? [], LEGACY_COL_MAX + 1);
      const text = (row[col] ?? "").trim();
      if (!text) continue;
      prompts.push({
        id: `${col}-${r}`,
        category,
        text,
      });
    }
  }

  return { categories, prompts };
}

export function buildPromptsFromSheetCsv(csvText: string): {
  categories: string[];
  prompts: PromptItem[];
} {
  const rows = parseCSV(csvText.trimEnd());
  if (rows.length === 0) {
    return { categories: [], prompts: [] };
  }

  if (isCategoryPromptPairLayout(rows[0] ?? [])) {
    return buildFromPairRows(rows);
  }

  return buildFromLegacyColumns(rows);
}
