"use client";

import { useCallback, useEffect, useRef } from "react";

import type { PaginationMode } from "@/lib/project-script-ui";

const PAGE_HEIGHT_PX = 1056;
const PAGE_BREAK_GAP_PX = 80;

function findSlateEditor(container: HTMLElement): HTMLElement | null {
  return (
    container.querySelector('[data-slate-editor="true"]') ??
    container.querySelector("[data-slate-editor]")
  );
}

function clearPageBreaks(blocks: Set<HTMLElement>) {
  for (const el of blocks) {
    el.style.marginTop = "";
    delete el.dataset.pageBreak;
    el.querySelector(".page-break-number")?.remove();
  }
}

export function useScriptPagination(
  editorContainerRef: React.RefObject<HTMLElement | null>,
  paginationMode: PaginationMode,
) {
  const brokenBlocksRef = useRef(new Set<HTMLElement>());
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resizeDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);

  const calculate = useCallback(() => {
    const container = editorContainerRef.current;
    if (!container) return;

    if (paginationMode !== "page") {
      if (brokenBlocksRef.current.size > 0) {
        clearPageBreaks(brokenBlocksRef.current);
        brokenBlocksRef.current = new Set();
      }
      return;
    }

    const editorEl = findSlateEditor(container);
    if (!editorEl) return;

    const blocks = Array.from(editorEl.children) as HTMLElement[];
    if (blocks.length === 0) return;

    clearPageBreaks(brokenBlocksRef.current);
    brokenBlocksRef.current = new Set();

    const heights = blocks.map((block) => block.offsetHeight);
    const breaks: { index: number; pageNumber: number }[] = [];
    let accumulated = 0;
    let page = 1;

    for (let i = 0; i < blocks.length; i++) {
      const height = heights[i] ?? 0;
      if (accumulated + height > PAGE_HEIGHT_PX && accumulated > 0) {
        page += 1;
        breaks.push({ index: i, pageNumber: page });
        accumulated = height;
      } else {
        accumulated += height;
      }
    }

    const next = new Set<HTMLElement>();
    for (const br of breaks) {
      const el = blocks[br.index];
      if (!el) continue;
      el.style.marginTop = `${PAGE_BREAK_GAP_PX}px`;
      el.dataset.pageBreak = String(br.pageNumber - 1);
      if (!el.querySelector(".page-break-number")) {
        const badge = document.createElement("span");
        badge.className = "page-break-number";
        badge.contentEditable = "false";
        badge.textContent = String(br.pageNumber - 1);
        el.insertBefore(badge, el.firstChild);
      }
      next.add(el);
    }
    brokenBlocksRef.current = next;
  }, [editorContainerRef, paginationMode]);

  const schedule = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(calculate);
  }, [calculate]);

  const scheduleCalculation = useCallback(() => {
    if (paginationMode !== "page") return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(schedule, 300);
  }, [paginationMode, schedule]);

  useEffect(() => {
    if (paginationMode !== "page") {
      if (brokenBlocksRef.current.size > 0) {
        clearPageBreaks(brokenBlocksRef.current);
        brokenBlocksRef.current = new Set();
      }
      return;
    }

    let attempts = 0;
    let timeout: ReturnType<typeof setTimeout>;
    const tryInit = () => {
      const container = editorContainerRef.current;
      const editorEl = container ? findSlateEditor(container) : null;
      if (editorEl && editorEl.children.length > 0) {
        schedule();
      } else if (attempts < 20) {
        attempts += 1;
        timeout = setTimeout(tryInit, 200);
      }
    };
    timeout = setTimeout(tryInit, 300);
    return () => clearTimeout(timeout);
  }, [paginationMode, editorContainerRef, schedule]);

  useEffect(() => {
    if (paginationMode !== "page") return;
    const container = editorContainerRef.current;
    if (!container) return;
    const editorEl = findSlateEditor(container);
    if (!editorEl) return;

    const observer = new MutationObserver(() => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      schedule();
    });
    observer.observe(editorEl, { childList: true, subtree: false });
    return () => observer.disconnect();
  }, [paginationMode, editorContainerRef, schedule]);

  useEffect(() => {
    if (paginationMode !== "page") return;
    const onResize = () => {
      if (resizeDebounceRef.current) clearTimeout(resizeDebounceRef.current);
      resizeDebounceRef.current = setTimeout(schedule, 200);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (resizeDebounceRef.current) clearTimeout(resizeDebounceRef.current);
    };
  }, [paginationMode, schedule]);

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (resizeDebounceRef.current) clearTimeout(resizeDebounceRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      clearPageBreaks(brokenBlocksRef.current);
    },
    [],
  );

  return { scheduleCalculation };
}
