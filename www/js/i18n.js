/* Progress Plus — lightweight i18n engine (Arabic / Français / English)
 *
 * Design: gettext-style. The Arabic source string IS the key.
 *   I18n.t('تأكيد الحجز')                -> "Confirmer la réservation" (fr)
 *   I18n.t('تم حجز {n} وجبة', { n: 3 })   -> "3 repas réservés" (fr)
 * Any string missing from a dictionary safely falls back to Arabic, so a
 * forgotten translation never breaks the UI.
 *
 * Dictionaries live in js/i18n/*.js and call I18n.register({ 'ar': { fr, en } }).
 */
(function (global) {
  'use strict';

  const SUPPORTED = ['ar', 'fr', 'en'];
  const STORAGE_KEY = 'pp_lang';
  const DICT = { fr: Object.create(null), en: Object.create(null) };
  const LANG_META = {
    ar: { label: 'العربية', short: 'ع', dir: 'rtl', locale: 'ar-DZ' },
    fr: { label: 'Français', short: 'FR', dir: 'ltr', locale: 'fr-FR' },
    en: { label: 'English', short: 'EN', dir: 'ltr', locale: 'en-GB' }
  };

  function readStoredLang() {
    try {
      const v = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      return SUPPORTED.includes(v) ? v : 'ar';
    } catch (_) {
      return 'ar';
    }
  }

  let lang = readStoredLang();

  function normalizeKey(s) {
    return String(s).replace(/\s+/g, ' ').trim();
  }

  function register(map) {
    if (!map || typeof map !== 'object') return;
    Object.keys(map).forEach((src) => {
      const entry = map[src];
      if (!entry || typeof entry !== 'object') return;
      const key = normalizeKey(src);
      if (typeof entry.fr === 'string') DICT.fr[key] = entry.fr;
      if (typeof entry.en === 'string') DICT.en[key] = entry.en;
    });
  }

  function interpolate(str, vars) {
    if (!vars) return str;
    return str.replace(/\{(\w+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(vars, k) && vars[k] != null ? String(vars[k]) : m));
  }

  /** Translate an Arabic source string into the active language. */
  function t(src, vars) {
    if (src == null) return '';
    const s = String(src);
    if (lang === 'ar') return interpolate(s, vars);
    const hit = DICT[lang][normalizeKey(s)];
    return interpolate(typeof hit === 'string' ? hit : s, vars);
  }

  /** Has a translation for the active language (always true for ar). */
  function has(src) {
    return lang === 'ar' || typeof DICT[lang][normalizeKey(src)] === 'string';
  }

  /**
   * Pick the best server-provided field for the active language.
   * PROGRES/ONOU expose Arabic + Latin(French) fields; English UI uses Latin ones.
   */
  function pick(arVal, latinVal) {
    const a = arVal == null ? '' : String(arVal).trim();
    const l = latinVal == null ? '' : String(latinVal).trim();
    return lang === 'ar' ? (a || l) : (l || a);
  }

  /** Choose among literal per-language values: I18n.choose({ ar, fr, en }). */
  function choose(obj) {
    if (!obj) return '';
    return obj[lang] != null ? obj[lang] : (obj.ar != null ? obj.ar : '');
  }

  function getLang() { return lang; }
  function isRtl() { return LANG_META[lang].dir === 'rtl'; }
  function dir() { return LANG_META[lang].dir; }
  function locale() { return LANG_META[lang].locale; }

  function applyDocumentLang() {
    const root = global.document && global.document.documentElement;
    if (!root) return;
    root.setAttribute('lang', lang);
    root.setAttribute('dir', LANG_META[lang].dir);
  }

  /**
   * Translate static markup:
   *   <span data-i18n>نص</span>                      -> textContent
   *   <input data-i18n-attr="placeholder" placeholder="...">
   *   <button data-i18n-attr="aria-label,title" aria-label="..." title="...">
   * Arabic originals are cached in data-i18n-src* so applyDom is idempotent.
   */
  function applyDom(root) {
    const scope = root || global.document;
    if (!scope || !scope.querySelectorAll) return;
    scope.querySelectorAll('[data-i18n]').forEach((el) => {
      if (!el.hasAttribute('data-i18n-src')) el.setAttribute('data-i18n-src', normalizeKey(el.textContent || ''));
      el.textContent = t(el.getAttribute('data-i18n-src'));
    });
    scope.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      String(el.getAttribute('data-i18n-attr') || '').split(',').map(s => s.trim()).filter(Boolean).forEach((attr) => {
        const cacheAttr = `data-i18n-src-${attr}`;
        if (!el.hasAttribute(cacheAttr)) el.setAttribute(cacheAttr, el.getAttribute(attr) || '');
        el.setAttribute(attr, t(el.getAttribute(cacheAttr)));
      });
    });
  }

  /** Persist + apply. Returns true if the language actually changed. */
  function setLang(next) {
    if (!SUPPORTED.includes(next) || next === lang) return false;
    lang = next;
    try { global.localStorage && global.localStorage.setItem(STORAGE_KEY, next); } catch (_) {}
    applyDocumentLang();
    return true;
  }

  /** Localized weekday names (0 = Sunday). */
  const DAYS = {
    ar: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    fr: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  };
  const DAYS_SHORT = {
    ar: ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'],
    fr: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
    en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  };
  const MONTHS = {
    ar: ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
    fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  };
  function dayName(d) { return DAYS[lang][((Number(d) % 7) + 7) % 7] || ''; }
  function dayShort(d) { return DAYS_SHORT[lang][((Number(d) % 7) + 7) % 7] || ''; }
  function monthName(m) { return MONTHS[lang][((Number(m) % 12) + 12) % 12] || ''; }

  // Built-in: weekday names + the 3 meals, so t(DAYS_AR[d]) / t(meal.name) just work.
  (function registerBuiltins() {
    const map = {};
    for (let i = 0; i < 7; i++) {
      map[DAYS.ar[i]] = { fr: DAYS.fr[i], en: DAYS.en[i] };
      map[DAYS_SHORT.ar[i]] = { fr: DAYS_SHORT.fr[i], en: DAYS_SHORT.en[i] };
    }
    for (let i = 0; i < 12; i++) map[MONTHS.ar[i]] = { fr: MONTHS.fr[i], en: MONTHS.en[i] };
    register(map);
  })();

  applyDocumentLang();

  global.I18n = {
    SUPPORTED,
    LANG_META,
    t,
    has,
    pick,
    choose,
    register,
    applyDom,
    setLang,
    getLang,
    isRtl,
    dir,
    locale,
    dayName,
    dayShort,
    monthName
  };
  // Files alias it locally: `const T = global.I18n.t;` (no global `t` to avoid shadowing bugs).
})(typeof window !== 'undefined' ? window : globalThis);
