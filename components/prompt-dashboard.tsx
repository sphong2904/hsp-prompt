"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type MouseEvent,
} from "react";
import { Check, Copy } from "lucide-react";

import type { PromptItem } from "@/lib/prompts";

const PAGE_SIZE = 10;
const PREVIEW_MAX_CHARS = 220;

function truncatePreview(text: string, max: number): {
  display: string;
  isTruncated: boolean;
} {
  if (text.length <= max) {
    return { display: text, isTruncated: false };
  }
  const slice = text.slice(0, max).trimEnd();
  return { display: `${slice}…`, isTruncated: true };
}

type ApiOk = {
  categories: string[];
  prompts: PromptItem[];
};

type ApiErr = {
  error: string;
  detail?: string;
  hint?: string;
};

function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const prefers = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = stored === "dark" || (!stored && prefers);
    document.documentElement.classList.toggle("dark", isDark);
    queueMicrotask(() => setDark(isDark));
  }, []);

  const toggle = useCallback(() => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
    setDark(next);
  }, []);

  return (
    <button
      type="button"
      onClick={toggle}
      className="rounded-md border border-border bg-card px-3 py-1.5 text-sm text-card-foreground shadow-sm transition-colors hover:bg-muted"
      aria-label={dark ? "라이트 모드로 전환" : "다크 모드로 전환"}
    >
      {dark ? "라이트" : "다크"}
    </button>
  );
}

function PromptModal({
  item,
  onClose,
}: {
  item: PromptItem | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="prompt-modal-title"
        className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-lg border border-border bg-card shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0 flex-1">
            <p
              id="prompt-modal-title"
              className="text-sm font-semibold text-foreground"
            >
              프롬프트 전체
            </p>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              {item.category}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-md border border-border bg-secondary px-2 py-1 text-xs text-secondary-foreground hover:bg-muted"
          >
            닫기
          </button>
        </div>
        <div className="max-h-[calc(85vh-5rem)] overflow-y-auto px-4 py-4">
          <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-card-foreground">
            {item.text}
          </pre>
        </div>
      </div>
    </div>
  );
}

export function PromptDashboard() {
  const [data, setData] = useState<ApiOk | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [modalItem, setModalItem] = useState<PromptItem | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/prompts")
      .then(async (res) => {
        const json = (await res.json()) as ApiOk & ApiErr;
        if (!res.ok) {
          throw new Error(
            json.detail ? `${json.error} (${json.detail})` : json.error,
          );
        }
        return json as ApiOk;
      })
      .then((ok) => {
        if (!cancelled) {
          setData(ok);
          setLoadError(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setLoadError(e instanceof Error ? e.message : "불러오기 실패");
          setData(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.prompts.filter((p) => {
      if (category && p.category !== category) return false;
      if (!q) return true;
      const hay = `${p.category}\n${p.text}`.toLowerCase();
      return hay.includes(q);
    });
  }, [data, query, category]);

  const totalPages = useMemo(() => {
    if (filtered.length === 0) return 0;
    return Math.ceil(filtered.length / PAGE_SIZE);
  }, [filtered.length]);

  const clampedPage = useMemo(() => {
    if (totalPages === 0) return 1;
    return Math.min(Math.max(1, page), totalPages);
  }, [page, totalPages]);

  const paginated = useMemo(() => {
    if (totalPages === 0) return [];
    const start = (clampedPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, clampedPage, totalPages]);

  const closeModal = useCallback(() => setModalItem(null), []);

  const copy = async (item: PromptItem, e?: MouseEvent) => {
    e?.stopPropagation();
    try {
      await navigator.clipboard.writeText(item.text);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((id) => (id === item.id ? null : id)), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PromptModal item={modalItem} onClose={closeModal} />

      <header className="border-b border-border bg-card shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              <span className="text-foreground">나만의</span>{" "}
              <span className="text-primary">프롬프트</span>
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              검색 후 복사해 바로 사용할 수 있습니다.
            </p>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="sr-only" htmlFor="search">
            프롬프트 검색
          </label>
          <input
            id="search"
            type="search"
            placeholder="키워드 검색…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none ring-ring placeholder:text-muted-foreground focus:ring-2 sm:max-w-md"
          />
        </div>

        {data && data.categories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setCategory(null);
                setPage(1);
              }}
              className={`rounded-full border px-3 py-1 text-sm transition-colors ${
                category === null
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-muted text-muted-foreground hover:bg-secondary"
              }`}
            >
              전체
            </button>
            {data.categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setCategory(c);
                  setPage(1);
                }}
                className={`rounded-full border px-3 py-1 text-sm transition-colors ${
                  category === c
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-muted text-muted-foreground hover:bg-secondary"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <p className="text-sm text-muted-foreground">불러오는 중…</p>
        )}

        {loadError && (
          <div
            className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            role="alert"
          >
            {loadError}
          </div>
        )}

        {!loading && data && filtered.length === 0 && (
          <p className="text-sm text-muted-foreground">
            조건에 맞는 프롬프트가 없습니다.
          </p>
        )}

        {!loading && data && filtered.length > 0 && (
          <p className="text-xs text-muted-foreground">
            총 {filtered.length}개 · 페이지당 {PAGE_SIZE}개
          </p>
        )}

        <ul className="flex flex-col gap-3 pb-10 empty:hidden">
          {paginated.map((item) => {
            const { display, isTruncated } = truncatePreview(
              item.text,
              PREVIEW_MAX_CHARS,
            );
            return (
              <li
                key={item.id}
                className="rounded-lg border border-border bg-card p-4 shadow-sm"
              >
                <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                  <span className="inline-flex rounded-md bg-muted px-2 py-0.5 text-[13px] font-medium text-muted-foreground">
                    {item.category}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => copy(item, e)}
                    title={copiedId === item.id ? "복사됨" : "복사"}
                    aria-label={
                      copiedId === item.id ? "복사됨" : "프롬프트 복사"
                    }
                    className={`shrink-0 rounded-md p-1.5 transition-opacity focus-visible:outline focus-visible:ring-2 focus-visible:ring-ring ${
                      copiedId === item.id
                        ? "cursor-default bg-transparent"
                        : "bg-transparent text-foreground hover:opacity-75"
                    }`}
                  >
                    {copiedId === item.id ? (
                      <span
                        className="inline-flex items-center gap-2"
                        role="status"
                        aria-live="polite"
                      >
                        <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-[11px] font-semibold tracking-tight text-white dark:bg-zinc-800">
                          Copied!
                        </span>
                        <Check
                          className="size-[18px] shrink-0 text-emerald-500 dark:text-emerald-400"
                          strokeWidth={2.25}
                          aria-hidden
                        />
                      </span>
                    ) : (
                      <Copy
                        className="size-[18px]"
                        strokeWidth={2}
                        aria-hidden
                      />
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setModalItem(item)}
                  className="w-full cursor-pointer rounded-md text-left text-sm leading-relaxed text-card-foreground transition-colors hover:bg-muted/60 focus-visible:outline focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="block whitespace-pre-wrap break-words">
                    {display}
                  </span>
                  {isTruncated && (
                    <span className="mt-1 block text-xs text-muted-foreground">
                      클릭하여 전체 보기
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        {!loading && totalPages > 1 && (
          <nav
            className="flex flex-wrap items-center justify-center gap-3 border-t border-border pt-6 pb-10"
            aria-label="페이지 이동"
          >
            <button
              type="button"
              disabled={clampedPage <= 1}
              onClick={() => setPage(Math.max(1, clampedPage - 1))}
              className="rounded-md border border-border bg-secondary px-3 py-1.5 text-sm text-secondary-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              이전
            </button>
            <span className="text-sm tabular-nums text-muted-foreground">
              {clampedPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={clampedPage >= totalPages}
              onClick={() => setPage(Math.min(totalPages, clampedPage + 1))}
              className="rounded-md border border-border bg-secondary px-3 py-1.5 text-sm text-secondary-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              다음
            </button>
          </nav>
        )}
      </main>
    </div>
  );
}
