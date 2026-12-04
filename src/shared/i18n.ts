import type { Lang, LocalizedText, SharedI18n, SharedStorage } from './types';

export function createI18n(storage: SharedStorage): SharedI18n {
  let current: Lang = storage.getLang();
  const listeners = new Set<(lang: Lang) => void>();

  const applyHtmlLang = () => {
    document.documentElement.lang = current === 'pt' ? 'pt-PT' : 'en';
  };
  applyHtmlLang();

  const setLang = (lang: Lang) => {
    if (lang === current) return;
    current = lang;
    storage.setLang(lang);
    applyHtmlLang();
    for (const cb of listeners) cb(current);
  };

  return {
    getLang: () => current,
    setLang,
    toggleLang: () => {
      setLang(current === 'pt' ? 'en' : 'pt');
      return current;
    },
    t: (text: LocalizedText) => text[current],
    pick: <T>(pt: T, en: T): T => (current === 'pt' ? pt : en),
    subscribe: (cb: (lang: Lang) => void) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
  };
}
