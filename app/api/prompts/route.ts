import { NextResponse } from "next/server";

import { buildPromptsFromSheetCsv } from "@/lib/prompts";

export const revalidate = 60;

const DEFAULT_SPREADSHEET_ID =
  "1GhxiLVdX520yx2VEu1WeC-8A5vongTzszLdKaecL2b0";

function getSheetCsvUrl(): string {
  const id =
    process.env.SPREADSHEET_ID?.trim() || DEFAULT_SPREADSHEET_ID;
  const gid = process.env.SHEET_GID?.trim() || "0";
  return `https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=${gid}`;
}

export async function GET() {
  const url = getSheetCsvUrl();
  try {
    const res = await fetch(url, {
      next: { revalidate: 60 },
      headers: {
        "User-Agent": "dashboard_prompt/1.0",
      },
    });

    if (!res.ok) {
      return NextResponse.json(
        {
          error: "시트를 불러오지 못했습니다.",
          detail: `HTTP ${res.status}`,
          hint:
            "스프레드시트가 '링크가 있는 모든 사용자'에게 보기 허용인지 확인하세요.",
        },
        { status: 502 },
      );
    }

    const csvText = await res.text();
    const data = buildPromptsFromSheetCsv(csvText);

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      {
        error: "시트 요청 중 오류가 발생했습니다.",
        detail: message,
      },
      { status: 502 },
    );
  }
}
