"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useLocale } from "@/lib/i18n";
import { translateViToEn } from "@/lib/enDictionary";

const SKIP_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "CODE",
  "PRE",
  "SVG",
  "CANVAS",
  "TEXTAREA",
  "OPTION",
]);

const TRANSLATABLE_ATTRS = ["placeholder", "aria-label", "title"] as const;

/**
 * Reversible live DOM bilingual translator layered alongside native useLocale() hooks.
 * Preserves exact original Vietnamese text in WeakMaps so switching EN -> VI
 * restores every node cleanly with zero React reconciliation conflicts.
 */
export function BilingualRuntime() {
  const { locale } = useLocale();
  const pathname = usePathname();
  const originalTextRef = useRef(new WeakMap<Text, string>());
  const originalAttrRef = useRef(new WeakMap<Element, Record<string, string>>());

  useEffect(() => {
    const origText = originalTextRef.current;
    const origAttrs = originalAttrRef.current;
    let isMutating = false;

    const shouldSkip = (node: Node | null): boolean => {
      let cur: Node | null = node;
      while (cur && cur !== document.body) {
        if (cur instanceof Element) {
          if (SKIP_TAGS.has(cur.tagName) || cur.hasAttribute("data-no-translate")) {
            return true;
          }
        }
        cur = cur.parentNode;
      }
      return false;
    };

    const processTextNode = (textNode: Text, targetLocale: "vi" | "en") => {
      if (shouldSkip(textNode.parentNode)) return;
      const currentVal = textNode.nodeValue ?? "";
      if (!currentVal.trim()) return;

      if (targetLocale === "en") {
        // Remember source Vietnamese string if this is first visit or React updated the text
        const knownOriginal = origText.get(textNode);
        const expectedEn = knownOriginal ? translateViToEn(knownOriginal) : null;
        const sourceVi =
          knownOriginal && currentVal === expectedEn ? knownOriginal : currentVal;

        const nextEn = translateViToEn(sourceVi);
        if (nextEn !== sourceVi) {
          origText.set(textNode, sourceVi);
          if (currentVal !== nextEn) {
            textNode.nodeValue = nextEn;
          }
        }
      } else {
        const savedVi = origText.get(textNode);
        if (savedVi !== undefined) {
          if (currentVal !== savedVi) {
            textNode.nodeValue = savedVi;
          }
          origText.delete(textNode);
        }
      }
    };

    const processElementAttrs = (el: Element, targetLocale: "vi" | "en") => {
      if (SKIP_TAGS.has(el.tagName) || el.hasAttribute("data-no-translate")) return;
      const saved = origAttrs.get(el) ?? {};

      for (const attr of TRANSLATABLE_ATTRS) {
        const curVal = el.getAttribute(attr);
        if (curVal === null) continue;

        if (targetLocale === "en") {
          const baseVi =
            saved[attr] && curVal === translateViToEn(saved[attr]) ? saved[attr] : curVal;
          const nextEn = translateViToEn(baseVi);
          if (nextEn !== baseVi) {
            saved[attr] = baseVi;
            origAttrs.set(el, saved);
            if (curVal !== nextEn) {
              el.setAttribute(attr, nextEn);
            }
          }
        } else if (saved[attr] !== undefined) {
          if (curVal !== saved[attr]) {
            el.setAttribute(attr, saved[attr]);
          }
          delete saved[attr];
        }
      }
    };

    const sweep = (root: Node, targetLocale: "vi" | "en") => {
      isMutating = true;
      try {
        if (root instanceof Element) {
          processElementAttrs(root, targetLocale);
        }
        const walker = document.createTreeWalker(
          root,
          NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT
        );
        let node: Node | null = walker.nextNode();
        while (node) {
          if (node.nodeType === Node.TEXT_NODE) {
            processTextNode(node as Text, targetLocale);
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            processElementAttrs(node as Element, targetLocale);
          }
          node = walker.nextNode();
        }
      } finally {
        isMutating = false;
      }
    };

    sweep(document.body, locale);

    if (locale !== "en") return;

    let scheduled = false;
    const observer = new MutationObserver(() => {
      if (isMutating || scheduled) return;
      scheduled = true;
      queueMicrotask(() => {
        scheduled = false;
        sweep(document.body, "en");
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      observer.disconnect();
    };
  }, [locale, pathname]);

  return null;
}
