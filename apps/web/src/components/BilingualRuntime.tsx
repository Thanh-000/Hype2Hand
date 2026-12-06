"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useLocale } from "@/lib/i18n";

type TranslateFn = (raw: string) => string;

interface CachedTranslation {
  vi: string;
  en: string;
}

const SKIP_SUBTREE_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "SVG",
  "svg",
  "CANVAS",
]);

const SKIP_TEXT_ONLY_TAGS = new Set(["CODE", "PRE", "TEXTAREA"]);

const TRANSLATABLE_ATTRS = ["placeholder", "aria-label", "title", "alt"] as const;
type TranslatableAttr = (typeof TRANSLATABLE_ATTRS)[number];

let cachedTranslator: TranslateFn | null = null;
let translatorPromise: Promise<TranslateFn> | null = null;

/**
 * Dynamically loads the 191 KB Vietnamese -> English dictionary chunk ONLY when
 * English mode is actually requested (0 dictionary bytes loaded or parsed in default VI mode).
 */
function loadEnTranslator(): Promise<TranslateFn> {
  if (cachedTranslator) {
    return Promise.resolve(cachedTranslator);
  }
  if (!translatorPromise) {
    translatorPromise = import("@/lib/enDictionary")
      .then((mod) => {
        cachedTranslator = mod.translateViToEn;
        return cachedTranslator;
      })
      .catch((err) => {
        translatorPromise = null;
        throw err;
      });
  }
  return translatorPromise;
}

function isThemeSwapping(): boolean {
  const cls = document.documentElement.classList;
  return (
    cls.contains("h2h-theme-swapping") ||
    cls.contains("h2h-theme-transitioning")
  );
}

function hasSkippedSubtreeAncestor(node: Node | null): boolean {
  let cur: Node | null = node;
  while (cur && cur !== document.body) {
    if (cur.nodeType === Node.ELEMENT_NODE) {
      const el = cur as Element;
      if (SKIP_SUBTREE_TAGS.has(el.tagName) || el.hasAttribute("data-no-translate")) {
        return true;
      }
    }
    cur = cur.parentNode;
  }
  return false;
}

function hasSkipTextOnlyAncestor(node: Node | null, stopAt?: Node | null): boolean {
  let cur: Node | null = node;
  while (cur && cur !== document.body && cur !== stopAt) {
    if (cur.nodeType === Node.ELEMENT_NODE) {
      if (SKIP_TEXT_ONLY_TAGS.has((cur as Element).tagName)) {
        return true;
      }
    }
    cur = cur.parentNode;
  }
  return false;
}

/**
 * Reversible, zero-VI-overhead live DOM bilingual translator layered alongside native useLocale().
 * - Lazily code-splits `enDictionary.ts` (~191 KB) via dynamic `import()` ONLY when `locale === "en"`.
 * - Runs ZERO DOM walkers, observers, or allocations on default Vietnamese ("vi") load.
 * - Caches translated Text nodes & attributes in WeakMaps (`{ vi, en }`) for O(1) instant VI <-> EN toggles.
 * - Uses `NodeFilter.FILTER_REJECT` to skip `<script>`, `<style>`, `<canvas>`, `<svg>`, `<noscript>`,
 *   and `[data-no-translate]` subtrees in O(1), micro-batches MutationObserver updates via rAF,
 *   and drains self-mutation records via `observer.takeRecords()`.
 */
export function BilingualRuntime() {
  const { locale } = useLocale();
  const pathname = usePathname();

  const textCacheRef = useRef(new WeakMap<Text, CachedTranslation>());
  const attrCacheRef = useRef(
    new WeakMap<Element, Partial<Record<TranslatableAttr, CachedTranslation>>>()
  );
  const hasTranslatedRef = useRef(false);

  useEffect(() => {
    const textCache = textCacheRef.current;
    const attrCache = attrCacheRef.current;

    // Fast path for default Vietnamese mode: ZERO DOM work if never translated to EN.
    if (locale === "vi") {
      if (!hasTranslatedRef.current || !document.body) {
        return;
      }

      const restoreTextNode = (textNode: Text) => {
        const cached = textCache.get(textNode);
        if (!cached || cached.vi === cached.en) return;
        const currentVal = textNode.nodeValue ?? "";
        if (currentVal === cached.en) {
          textNode.nodeValue = cached.vi;
        } else if (currentVal !== cached.vi) {
          textCache.delete(textNode);
        }
      };

      const restoreElementAttrs = (el: Element) => {
        const saved = attrCache.get(el);
        if (!saved) return;
        for (const attr of TRANSLATABLE_ATTRS) {
          const entry = saved[attr];
          if (!entry || entry.vi === entry.en) continue;
          const curVal = el.getAttribute(attr);
          if (curVal === entry.en) {
            el.setAttribute(attr, entry.vi);
          } else if (curVal !== entry.vi) {
            delete saved[attr];
          }
        }
      };

      restoreElementAttrs(document.body);
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
        {
          acceptNode(node) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              const el = node as Element;
              if (SKIP_SUBTREE_TAGS.has(el.tagName) || el.hasAttribute("data-no-translate")) {
                return NodeFilter.FILTER_REJECT;
              }
              return NodeFilter.FILTER_ACCEPT;
            }
            return NodeFilter.FILTER_ACCEPT;
          },
        }
      );

      let node: Node | null = walker.nextNode();
      while (node) {
        if (node.nodeType === Node.TEXT_NODE) {
          restoreTextNode(node as Text);
        } else {
          restoreElementAttrs(node as Element);
        }
        node = walker.nextNode();
      }

      hasTranslatedRef.current = false;
      return;
    }

    // English ("en") mode: lazily load dictionary chunk on first activation
    let cancelled = false;
    let observer: MutationObserver | null = null;
    let rafId = 0;
    let routeFollowUpRaf = 0;
    let isMutating = false;
    const dirtyNodes = new Set<Node>();
    const dirtyAttrElements = new Set<Element>();

    const startEnRuntime = (translate: TranslateFn) => {
      if (cancelled || !document.body) return;
      hasTranslatedRef.current = true;

      const processTextNode = (textNode: Text, skipTextCheck: boolean) => {
        const currentVal = textNode.nodeValue ?? "";
        if (!currentVal.trim()) return;
        if (skipTextCheck && hasSkipTextOnlyAncestor(textNode.parentNode)) return;

        const cached = textCache.get(textNode);
        if (cached) {
          if (currentVal === cached.en) {
            return;
          }
          if (currentVal === cached.vi) {
            if (cached.en !== currentVal) {
              textNode.nodeValue = cached.en;
            }
            return;
          }
        }

        const nextEn = translate(currentVal);
        textCache.set(textNode, { vi: currentVal, en: nextEn });
        if (nextEn !== currentVal) {
          textNode.nodeValue = nextEn;
        }
      };

      const processElementAttrs = (el: Element) => {
        let saved = attrCache.get(el);
        for (const attr of TRANSLATABLE_ATTRS) {
          const curVal = el.getAttribute(attr);
          if (curVal === null || !curVal.trim()) continue;

          const entry = saved?.[attr];
          if (entry) {
            if (curVal === entry.en) continue;
            if (curVal === entry.vi) {
              if (entry.en !== curVal) {
                el.setAttribute(attr, entry.en);
              }
              continue;
            }
          }

          const nextEn = translate(curVal);
          if (!saved) {
            saved = {};
            attrCache.set(el, saved);
          }
          saved[attr] = { vi: curVal, en: nextEn };
          if (nextEn !== curVal) {
            el.setAttribute(attr, nextEn);
          }
        }
      };

      const sweep = (root: Node) => {
        if (!root.isConnected && root !== document.body) return;
        if (hasSkippedSubtreeAncestor(root)) return;

        isMutating = true;
        try {
          if (root.nodeType === Node.TEXT_NODE) {
            processTextNode(root as Text, true);
            return;
          }

          const rootInsideSkipText = hasSkipTextOnlyAncestor(root);
          if (root.nodeType === Node.ELEMENT_NODE) {
            processElementAttrs(root as Element);
          }

          const walker = document.createTreeWalker(
            root,
            NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
            {
              acceptNode(node) {
                if (node.nodeType === Node.ELEMENT_NODE) {
                  const el = node as Element;
                  if (
                    SKIP_SUBTREE_TAGS.has(el.tagName) ||
                    el.hasAttribute("data-no-translate")
                  ) {
                    return NodeFilter.FILTER_REJECT;
                  }
                  return NodeFilter.FILTER_ACCEPT;
                }
                const val = node.nodeValue;
                if (!val || !val.trim()) {
                  return NodeFilter.FILTER_SKIP;
                }
                return NodeFilter.FILTER_ACCEPT;
              },
            }
          );

          let node: Node | null = walker.nextNode();
          while (node) {
            if (node.nodeType === Node.TEXT_NODE) {
              if (!rootInsideSkipText && !hasSkipTextOnlyAncestor(node.parentNode, root)) {
                processTextNode(node as Text, false);
              }
            } else {
              processElementAttrs(node as Element);
            }
            node = walker.nextNode();
          }
        } finally {
          // Discard records generated synchronously by our own DOM updates
          observer?.takeRecords();
          isMutating = false;
        }
      };

      const flushDirty = () => {
        rafId = 0;
        if (cancelled) return;
        if (isThemeSwapping()) {
          rafId = window.requestAnimationFrame(flushDirty);
          return;
        }

        if (dirtyNodes.has(document.body)) {
          dirtyNodes.clear();
          dirtyAttrElements.clear();
          sweep(document.body);
          return;
        }

        if (dirtyNodes.size > 0) {
          const batch = Array.from(dirtyNodes);
          dirtyNodes.clear();
          for (const target of batch) {
            if (target.isConnected) {
              sweep(target);
            }
          }
        }

        if (dirtyAttrElements.size > 0) {
          const attrBatch = Array.from(dirtyAttrElements);
          dirtyAttrElements.clear();
          isMutating = true;
          try {
            for (const el of attrBatch) {
              if (el.isConnected && !hasSkippedSubtreeAncestor(el)) {
                processElementAttrs(el);
              }
            }
          } finally {
            observer?.takeRecords();
            isMutating = false;
          }
        }
      };

      const scheduleFlush = () => {
        if (!rafId && !cancelled) {
          rafId = window.requestAnimationFrame(flushDirty);
        }
      };

      observer = new MutationObserver((records) => {
        if (isMutating || cancelled) return;
        let queued = false;

        for (const record of records) {
          if (record.type === "characterData") {
            const target = record.target;
            if (
              target.nodeType === Node.TEXT_NODE &&
              !hasSkippedSubtreeAncestor(target.parentNode) &&
              !hasSkipTextOnlyAncestor(target.parentNode)
            ) {
              dirtyNodes.add(target);
              queued = true;
            }
          } else if (record.type === "attributes") {
            const target = record.target;
            if (
              target.nodeType === Node.ELEMENT_NODE &&
              !hasSkippedSubtreeAncestor(target)
            ) {
              dirtyAttrElements.add(target as Element);
              queued = true;
            }
          } else if (record.type === "childList") {
            for (const added of record.addedNodes) {
              if (added.nodeType === Node.TEXT_NODE) {
                if (
                  added.nodeValue?.trim() &&
                  !hasSkippedSubtreeAncestor(added.parentNode) &&
                  !hasSkipTextOnlyAncestor(added.parentNode)
                ) {
                  dirtyNodes.add(added);
                  queued = true;
                }
              } else if (added.nodeType === Node.ELEMENT_NODE) {
                const el = added as Element;
                if (
                  !SKIP_SUBTREE_TAGS.has(el.tagName) &&
                  !el.hasAttribute("data-no-translate") &&
                  !hasSkippedSubtreeAncestor(el.parentNode)
                ) {
                  dirtyNodes.add(el);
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

      // Initial full sweep in EN mode (deferred by 1 frame if mid theme swap)
      if (isThemeSwapping()) {
        dirtyNodes.add(document.body);
        scheduleFlush();
      } else {
        sweep(document.body);
      }

      // Secondary post-paint pass for client route transitions & dynamically hydrated widgets
      routeFollowUpRaf = window.requestAnimationFrame(() => {
        routeFollowUpRaf = 0;
        if (cancelled || !document.body) return;
        if (isThemeSwapping()) {
          dirtyNodes.add(document.body);
          scheduleFlush();
        } else {
          sweep(document.body);
        }
      });
    };

    if (cachedTranslator) {
      startEnRuntime(cachedTranslator);
    } else {
      void loadEnTranslator()
        .then((translate) => {
          startEnRuntime(translate);
        })
        .catch(() => undefined);
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      observer = null;
      if (routeFollowUpRaf) {
        window.cancelAnimationFrame(routeFollowUpRaf);
      }
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      dirtyNodes.clear();
      dirtyAttrElements.clear();
    };
  }, [locale, pathname]);

  return null;
}
