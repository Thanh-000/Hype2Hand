export type EnTranslateFn = (raw: string) => string;

let cachedTranslator: EnTranslateFn | null = null;
let translatorPromise: Promise<EnTranslateFn> | null = null;

/**
 * Returns the cached English translator synchronously if already loaded, or null.
 */
export function getCachedEnTranslator(): EnTranslateFn | null {
  return cachedTranslator;
}

/**
 * Lazily code-splits and loads the ~196 KB `enDictionary.ts` chunk ONLY when
 * English mode is active (0 dictionary bytes loaded or parsed in default VI mode).
 */
export function loadEnTranslator(): Promise<EnTranslateFn> {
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
