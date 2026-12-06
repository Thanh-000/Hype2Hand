"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useLocale } from "@/lib/i18n";
import { translateViToEn } from "@/lib/enDictionary";

const SKIP_TEXT_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "CODE",
  "PRE",
  "SVG",
  "CANVAS",
  "TEXTAREA",
]);

const SKIP_ATTR_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "SVG",
  "CANVAS",
]);

const TRANSLATABLE_ATTRS = ["placeholder", "aria-label", "title", "alt"] as const;

/**
 * Reversible live DOM bilingual translator layered alongside native useLocale() hooks.
 * - Preserves exact original Vietnamese text & attributes in WeakMaps for 100% lossless EN -> VI restoration.
 * - Batches incremental subtree mutations via requestAnimationFrame and pauses during `h2h-theme-swapping`
 *   so Light <-> Dark transitions stay locked at 60fps with zero DOM sweep stalls.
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
    let rafId = 0;
    const dirtyNodes = new Set<Node>();
    const dirtyAttrElements = new Set<Element>();

    const isThemeSwapping = (): boolean =>
      document.documentElement.classList.contains("h2h-theme-swapping") ||
      document.documentElement.classList.contains("h2h-theme-transitioning");

    const shouldSkipText = (node: Node | null): boolean => {
      let cur: Node | null = node;
      while (cur && cur !== document.body) {
        if (cur instanceof Element) {
          if (SKIP_TEXT_TAGS.has(cur.tagName) || cur.hasAttribute("data-no-translate")) {
            return true;
          }
        }
        cur = cur.parentNode;
      }
      return false;
    };

    const shouldSkipAttr = (el: Element): boolean => {
      if (SKIP_ATTR_TAGS.has(el.tagName) || el.hasAttribute("data-no-translate")) {
        return true;
      }
      let cur: Node | null = el.parentNode;
      while (cur && cur !== document.body) {
        if (cur instanceof Element) {
          if (SKIP_ATTR_TAGS.has(cur.tagName) || cur.hasAttribute("data-no-translate")) {
            return true;
          }
        }
        cur = cur.parentNode;
      }
      return false;
    };

    const processTextNode = (textNode: Text, targetLocale: "vi" | "en") => {
      const currentVal = textNode.nodeValue ?? "";

      if (targetLocale === "vi") {
        const savedVi = origText.get(textNode);
        if (savedVi !== undefined) {
          if (currentVal !== savedVi) {
            textNode.nodeValue = savedVi;
          }
          origText.delete(textNode);
        }
        return;
      }

      if (!currentVal.trim() || shouldSkipText(textNode.parentNode)) return;

      const knownOriginal = origText.get(textNode);
      if (knownOriginal !== undefined) {
        const expectedEn = translateViToEn(knownOriginal);
        if (currentVal === expectedEn) {
          return;
        }
      }

      const nextEn = translateViToEn(currentVal);
      if (nextEn !== currentVal) {
        origText.set(textNode, currentVal);
        textNode.nodeValue = nextEn;
      } else if (knownOriginal !== undefined) {
        // React replaced this node with non-Vietnamese content; clear stale snapshot
        origText.delete(textNode);
      }
    };

    const processElementAttrs = (el: Element, targetLocale: "vi" | "en") => {
      if (targetLocale === "vi") {
        const saved = origAttrs.get(el);
        if (!saved) return;
        for (const attr of TRANSLATABLE_ATTRS) {
          if (saved[attr] !== undefined) {
            if (el.getAttribute(attr) !== saved[attr]) {
              el.setAttribute(attr, saved[attr]);
            }
            delete saved[attr];
          }
        }
        origAttrs.delete(el);
        return;
      }

      if (shouldSkipAttr(el)) return;
      const saved = origAttrs.get(el) ?? {};
      let hasSaved = Object.keys(saved).length > 0;

      for (const attr of TRANSLATABLE_ATTRS) {
        const curVal = el.getAttribute(attr);
        if (curVal === null || !curVal.trim()) continue;

        if (saved[attr] !== undefined && curVal === translateViToEn(saved[attr])) {
          continue;
        }

        const nextEn = translateViToEn(curVal);
        if (nextEn !== curVal) {
          saved[attr] = curVal;
          hasSaved = true;
          el.setAttribute(attr, nextEn);
        } else if (saved[attr] !== undefined) {
          delete saved[attr];
        }
      }

      if (hasSaved) {
        origAttrs.set(el, saved);
      }
    };

    const sweep = (root: Node, targetLocale: "vi" | "en") => {
      isMutating = true;
      try {
        if (root.nodeType === Node.TEXT_NODE) {
          processTextNode(root as Text, targetLocale);
          return;
        }
        if (root instanceof Element) {
          if (targetLocale === "en" && shouldSkipAttr(root)) {
            return;
          }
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

    const flushDirty = () => {
      rafId = 0;
      if (isThemeSwapping()) {
        rafId = window.requestAnimationFrame(flushDirty);
        return;
      }
      const batch = Array.from(dirtyNodes);
      dirtyNodes.clear();
      for (const target of batch) {
        if (target.isConnected) {
          sweep(target, "en");
        }
      }
      if (dirtyAttrElements.size > 0) {
        const attrBatch = Array.from(dirtyAttrElements);
        dirtyAttrElements.clear();
        isMutating = true;
        try {
          for (const el of attrBatch) {
            if (el.isConnected) {
              processElementAttrs(el, "en");
            }
          }
        } finally {
          isMutating = false;
        }
      }
    };

    const scheduleFlush = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(flushDirty);
      }
    };

    if (locale === "vi") {
      sweep(document.body, "vi");
      return;
    }

    // Initial full sweep in EN mode (deferred by 1 frame if mid theme swap)
    if (isThemeSwapping()) {
      dirtyNodes.add(document.body);
      scheduleFlush();
    } else {
      sweep(document.body, "en");
    }

    // Secondary post-paint pass for client route transitions & dynamically hydrated widgets
    const routeFollowUpRaf = window.requestAnimationFrame(() => {
      if (isThemeSwapping()) {
        dirtyNodes.add(document.body);
        scheduleFlush();
      } else {
        sweep(document.body, "en");
      }
    });

    const observer = new MutationObserver((records) => {
      if (isMutating) return;
      let queued = false;

      for (const record of records) {
        if (record.type === "characterData") {
          const target = record.target;
          if (target.nodeType === Node.TEXT_NODE && !shouldSkipText(target.parentNode)) {
            dirtyNodes.add(target);
            queued = true;
          }
        } else if (record.type === "attributes") {
          const target = record.target;
          if (target instanceof Element && !shouldSkipAttr(target)) {
            dirtyAttrElements.add(target);
            queued = true;
          }
        } else if (record.type === "childList") {
          for (const added of record.addedNodes) {
            if (added.nodeType === Node.TEXT_NODE) {
              if (!shouldSkipText(added.parentNode)) {
                dirtyNodes.add(added);
                queued = true;
              }
            } else if (added instanceof Element) {
              if (!SKIP_ATTR_TAGS.has(added.tagName) && !added.hasAttribute("data-no-translate") && !shouldSkipAttr(added)) {
                dirtyNodes.add(added);
                queued = true;
              }
            }
          }
        }
      }

      if (queued) {
        scheduleFlush();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["placeholder", "aria-label", "title", "alt"],
    });

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(routeFollowUpRaf);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      dirtyNodes.clear();
      dirtyAttrElements.clear();
    };
  }, [locale, pathname]);

  return null;
}
