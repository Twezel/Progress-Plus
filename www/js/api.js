(function (global) {
  'use strict';

  const WEBETU_BASE = 'https://api-webetu.mesrs.dz';
  const WEBETU_INFOS = `${WEBETU_BASE}/api/infos`;
  const DEFAULT_ONOU_BASE = 'https://gs-api.onou.dz/api';
  const DEFAULT_BUS_BASE = 'https://mybus.mesrs.dz/api';
  const HMAC_SECRET = 'pUzHUW2WX54uCzhO8JC2eQ6g1Ol21upw';
  const ALLOWED_HOSTS = ['.mesrs.dz', '.onou.dz'];

  function getAlgeriaToday() {
    const now = new Date();
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
    return new Date(utcMs + 3600000);
  }

  function formatDateISO(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function addDays(d, n) {
    const copy = new Date(d.getTime());
    copy.setDate(copy.getDate() + n);
    return copy;
  }

  function isTrustedUrl(urlStr) {
    try {
      const parsed = new URL(urlStr);
      if (parsed.protocol !== 'https:') return false;
      if (parsed.username || parsed.password) return false;
      if (parsed.port && parsed.port !== '443') return false;
      const host = parsed.hostname.toLowerCase();
      return ALLOWED_HOSTS.some(d => host === d.slice(1) || host.endsWith(d));
    } catch (_) {
      return false;
    }
  }

  function ensureApiSuffix(url, fallback) {
    const clean = String(url || '').trim().replace(/\/+$/, '');
    if (!clean || !isTrustedUrl(clean)) return fallback;
    return clean.endsWith('/api') ? clean : `${clean}/api`;
  }

  function normalizeBase64Image(raw) {
    if (!raw || typeof raw !== 'string') return '';
    const trimmed = raw.trim().replace(/^"|"$/g, '');
    if (trimmed.length < 40) return '';
    if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(trimmed)) return trimmed;
    if (/^[A-Za-z0-9+/=\s]+$/.test(trimmed)) return `data:image/jpeg;base64,${trimmed}`;
    return '';
  }

  function extractTimeHHMM(val) {
    if (val === null || val === undefined) return null;
    const str = String(val).trim();
    const m = str.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    if (!m) return null;
    return `${m[1].padStart(2, '0')}:${m[2]}`;
  }

  function extractBusTimesFromStarts(starts) {
    if (!Array.isArray(starts)) return [];
    const seen = new Set();
    for (const entry of starts) {
      if (typeof entry === 'string') {
        const hhmm = extractTimeHHMM(entry);
        if (hhmm) seen.add(hhmm);
      } else if (entry && typeof entry === 'object') {
        const candidate =
          entry.time ??
          entry.start_time ??
          entry.startTime ??
          entry.heure ??
          entry.heure_depart ??
          entry.heureDepart ??
          entry.depart ??
          entry.departure ??
          entry.horaire ??
          entry.hour ??
          '';
        const hhmm = extractTimeHHMM(candidate);
        if (hhmm) seen.add(hhmm);
      }
    }
    return Array.from(seen).sort((a, b) => a.localeCompare(b));
  }

  function getNativeHttpPlugin() {
    return (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.CapacitorHttp) || null;
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async function runLimited(taskFns, concurrency = 3, gapMs = 100) {
    const results = new Array(taskFns.length);
    let cursor = 0;
    async function worker() {
      while (cursor < taskFns.length) {
        const idx = cursor++;
        if (idx > 0 && gapMs > 0) await sleep(gapMs);
        results[idx] = await taskFns[idx]();
      }
    }
    const count = Math.min(Math.max(1, concurrency), taskFns.length);
    await Promise.all(Array.from({ length: count }, () => worker()));
    return results;
  }

  class WebetuAPI {
    constructor() {
      this.onouBase = DEFAULT_ONOU_BASE;
      this.busBase = DEFAULT_BUS_BASE;
      this._inFlightGets = new Map();
      this._busSearchCache = new Map();
      this._configFetchedAt = 0;
      this._cooldownUntil = 0;
    }

    isServerCoolingDown() {
      return Date.now() < this._cooldownUntil;
    }

    getCooldownRemainingSec() {
      return Math.max(0, Math.ceil((this._cooldownUntil - Date.now()) / 1000));
    }

    _noteServerPressure(status) {
      if (status === 429 || status === 502 || status === 503 || status === 504) {
        this._cooldownUntil = Math.max(this._cooldownUntil, Date.now() + 5 * 60 * 1000);
      }
    }

    signHeaders(bodyStr = '', authHeader = null) {
      const ts = Math.floor(Date.now() / 1000).toString();
      const nonce = global.WebetuCrypto.uuidv4();
      const sig = global.WebetuCrypto.hmacSha256Hex(HMAC_SECRET, `${ts}|${nonce}|${bodyStr}`);
      const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/plain, */*',
        'User-Agent': 'okhttp/4.12.0',
        'X-Timestamp': ts,
        'X-Nonce': nonce,
        'X-Signature': sig
      };
      if (authHeader) headers['authorization'] = authHeader;
      return headers;
    }

    async request(method, url, { params = null, payload = null, authHeader = null, sign = true, headers: extraHeaders = null, _retriedAuth = false } = {}) {
      const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);
      if (!isTrustedUrl(url)) throw new Error(T('نطاق غير مصرح به'));

      let finalUrl = url;
      if (params) {
        const qs = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => {
          if (v !== null && v !== undefined) qs.append(k, String(v));
        });
        const qStr = qs.toString();
        if (qStr) finalUrl += (finalUrl.includes('?') ? '&' : '?') + qStr;
      }

      const upperMethod = method.toUpperCase();
      const dedupeKey = upperMethod === 'GET' ? `${finalUrl}|${authHeader || ''}` : null;
      if (dedupeKey && this._inFlightGets.has(dedupeKey)) {
        return this._inFlightGets.get(dedupeKey);
      }

      const exec = (async () => {
        const bodyStr = payload !== null ? JSON.stringify(payload) : '';
        const headers = sign
          ? this.signHeaders(bodyStr, authHeader)
          : { 'Accept': 'application/json, text/plain, */*', ...(authHeader ? { authorization: authHeader } : {}) };
        if (extraHeaders && typeof extraHeaders === 'object') {
          Object.assign(headers, extraHeaders);
        }

        const nativeHttp = getNativeHttpPlugin();
        let status = 0;
        let parsed = null;
        let rawText = '';

        try {
          if (nativeHttp && typeof nativeHttp.request === 'function') {
            const reqOpts = { url: finalUrl, method: upperMethod, headers, connectTimeout: 20000, readTimeout: 20000 };
            if (payload !== null && upperMethod !== 'GET') reqOpts.data = bodyStr;
            const res = await nativeHttp.request(reqOpts);
            status = Number(res.status || 0);
            if (typeof res.data === 'string') {
              rawText = res.data;
              try { parsed = rawText ? JSON.parse(rawText) : null; } catch (_) { parsed = rawText; }
            } else {
              parsed = res.data;
              rawText = JSON.stringify(res.data ?? '');
            }
          } else {
            const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const timer = ctrl ? setTimeout(() => ctrl.abort(), 20000) : null;
            try {
              const opts = { method: upperMethod, headers, ...(ctrl ? { signal: ctrl.signal } : {}) };
              if (payload !== null && upperMethod !== 'GET') opts.body = bodyStr;
              const res = await fetch(finalUrl, opts);
              status = res.status;
              rawText = await res.text();
              try { parsed = rawText ? JSON.parse(rawText) : null; } catch (_) { parsed = rawText; }
            } finally {
              if (timer) clearTimeout(timer);
            }
          }
        } catch (err) {
          const detail = (err && (err.message || err.errorMessage)) ? String(err.message || err.errorMessage) : T('تعذّر الاتصال');
          throw new Error(T('تعذّر الاتصال بالخادم: {detail}', { detail }));
        }

        if (status < 200 || status >= 300) {
          this._noteServerPressure(status);
          if (status === 401 || status === 403) {
            const msgText = (parsed && typeof parsed === 'object' && (parsed.message || parsed.error || parsed.detail))
              ? String(parsed.message || parsed.error || parsed.detail)
              : String(rawText || '');
            // Transparently renew expired PROGRES session & retry once if a session refresher is registered
            if (authHeader && !_retriedAuth && finalUrl.startsWith(WEBETU_BASE) && !finalUrl.includes('/authentication/') && typeof this._sessionRefresher === 'function') {
              try {
                const newToken = await this._sessionRefresher();
                if (newToken && newToken !== authHeader) {
                  return await this.request(method, url, {
                    params,
                    payload,
                    authHeader: newToken,
                    sign,
                    headers: extraHeaders,
                    _retriedAuth: true
                  });
                }
              } catch (_) {}
            }
            const e = new Error(T('انتهت الجلسة أو بيانات الدخول غير صحيحة'));
            e.status = status;
            e.serverBody = parsed;
            e.serverMessage = msgText.slice(0, 180);
            throw e;
          }
          if (status === 429) {
            const e = new Error(T('خادم الوزارة مشغول حالياً، يرجى المحاولة بعد قليل'));
            e.status = status;
            throw e;
          }
          const msg = (parsed && typeof parsed === 'object' && (parsed.message || parsed.error)) ? (parsed.message || parsed.error) : rawText;
          const e = new Error(String(msg || T('خطأ في الخادم ({status})', { status })).slice(0, 120));
          e.status = status;
          e.serverBody = parsed;
          e.serverMessage = String(msg || '').slice(0, 180);
          throw e;
        }
        return parsed;
      })();

      if (dedupeKey) {
        this._inFlightGets.set(dedupeKey, exec);
        exec.finally(() => { this._inFlightGets.delete(dedupeKey); });
      }
      return exec;
    }

    setSessionRefresher(fn) {
      this._sessionRefresher = typeof fn === 'function' ? fn : null;
    }

    decodeJwtPayload(token) {
      try {
        const parts = String(token || '').split('.');
        if (parts.length < 2) return null;
        let b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        return JSON.parse(atob(b64));
      } catch (_) {
        return null;
      }
    }

    getJwtExpiryMs(token) {
      const payload = this.decodeJwtPayload(token);
      if (payload && Number.isFinite(Number(payload.exp))) {
        return Number(payload.exp) * 1000;
      }
      return 0;
    }

    isTokenExpiringSoon(token, marginMs = 2 * 60 * 60 * 1000) {
      const expMs = this.getJwtExpiryMs(token);
      if (!expMs) return false;
      return Date.now() + marginMs >= expMs;
    }

    _looksLike2FA(body, msgText = '') {
      const hay = `${JSON.stringify(body || {})} ${msgText || ''}`.toLowerCase();
      if (body && typeof body === 'object') {
        if (body.requires2FA || body.twoFactorRequired || body.otpRequired || body.mfaRequired || body.is2faEnabled || body.twoFactorEnabled || body.needOtp || body.requireOtp) {
          return true;
        }
        const st = String(body.status || body.code || body.error || '').toLowerCase();
        if (st.includes('2fa') || st.includes('otp') || st.includes('totp') || st.includes('mfa')) return true;
      }
      return /(?:2fa|two[\s_-]?factor|double[\s_-]?auth|\botp\b|totp|authenticator|code de v[eé]rification|code d['’]authentification|مصادقة ثنائية|التحقق الثنائي|رمز التحقق)/i.test(hay);
    }

    _extractSessionFromAuthData(data, username) {
      if (!data || typeof data !== 'object') return null;
      const tok = data.token || data.accessToken || data.access_token || (data.data && data.data.token) || '';
      if (!tok) return null;
      let uuid = data.uuid || (data.data && data.data.uuid) || '';
      if (!uuid) {
        const jwt = this.decodeJwtPayload(tok);
        if (jwt) uuid = jwt.uuid || jwt.sub || jwt.userUuid || '';
      }
      if (!uuid) return null;
      return { token: String(tok), uuid: String(uuid), username: String(username).trim() };
    }

    async fetchConfig(force = false) {
      const CONFIG_TTL_MS = 24 * 60 * 60 * 1000;
      if (!force && this._configFetchedAt && (Date.now() - this._configFetchedAt) < CONFIG_TTL_MS) {
        return {};
      }
      try {
        const cfg = await this.request('GET', `${WEBETU_INFOS}/configuration`);
        if (cfg && cfg.urlApiOnou) this.onouBase = ensureApiSuffix(cfg.urlApiOnou, DEFAULT_ONOU_BASE);
        if (cfg && cfg.urlApiTrans) this.busBase = ensureApiSuffix(cfg.urlApiTrans, DEFAULT_BUS_BASE);
        this._configFetchedAt = Date.now();
        return cfg || {};
      } catch (_) {
        this.onouBase = DEFAULT_ONOU_BASE;
        this.busBase = DEFAULT_BUS_BASE;
        return {};
      }
    }

    async login(username, password, otpCode = '', challenge = null) {
      const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);
      await this.fetchConfig(true);
      const cleanUser = String(username || '').trim();
      const cleanPass = String(password || '');
      const cleanOtp = String(otpCode || '').replace(/\s+/g, '').trim();

      // If we have a 2FA challenge token + OTP, try PROGRES 2FA verification endpoints first
      if (cleanOtp && challenge && challenge.tempToken) {
        const verifyPaths = [
          challenge.verifyUrl && isTrustedUrl(challenge.verifyUrl) ? challenge.verifyUrl : null,
          `${WEBETU_BASE}/api/authentication/v1/verify-2fa`,
          `${WEBETU_BASE}/api/authentication/v1/verify-otp`,
          `${WEBETU_BASE}/api/authentication/v1/2fa`
        ].filter(Boolean);
        for (const vUrl of verifyPaths) {
          try {
            const vData = await this.request('POST', vUrl, {
              authHeader: challenge.tempToken,
              payload: {
                username: cleanUser,
                otp: cleanOtp,
                code: cleanOtp,
                totp: cleanOtp,
                otpCode: cleanOtp,
                token: challenge.tempToken
              }
            });
            const sess = this._extractSessionFromAuthData(vData, cleanUser);
            if (sess) return { ...sess, used2FA: true };
          } catch (_) {}
        }
      }

      const payload = { username: cleanUser, password: cleanPass };
      const extraHeaders = {};
      if (cleanOtp) {
        payload.otp = cleanOtp;
        payload.code = cleanOtp;
        payload.totp = cleanOtp;
        payload.otpCode = cleanOtp;
        payload.verificationCode = cleanOtp;
        extraHeaders['X-2FA-Code'] = cleanOtp;
        extraHeaders['X-OTP-Code'] = cleanOtp;
      }

      let data = null;
      try {
        data = await this.request('POST', `${WEBETU_BASE}/api/authentication/v1/`, {
          payload,
          headers: extraHeaders
        });
      } catch (err) {
        if (this._looksLike2FA(err && err.serverBody, err && err.serverMessage)) {
          const e2 = new Error(cleanOtp
            ? T('رمز المصادقة الثنائية (2FA) غير صحيح أو منتهي الصلاحية — جرّب الرمز الجديد من تطبيق المصادقة')
            : T('المصادقة الثنائية (2FA) مفعّلة على حسابك — أدخل رمز التحقق المكوّن من 6 أرقام'));
          e2.requires2FA = true;
          e2.tempToken = (err.serverBody && (err.serverBody.tempToken || err.serverBody.temporaryToken || err.serverBody.challengeToken || err.serverBody.token)) || '';
          e2.verifyUrl = (err.serverBody && (err.serverBody.verifyUrl || err.serverBody.nextUrl)) || '';
          throw e2;
        }
        throw err;
      }

      const sess = this._extractSessionFromAuthData(data, cleanUser);
      if (sess) return { ...sess, used2FA: Boolean(cleanOtp) };

      if (this._looksLike2FA(data, data && (data.message || data.error))) {
        const e2 = new Error(cleanOtp
          ? T('رمز المصادقة الثنائية (2FA) غير صحيح أو منتهي الصلاحية — جرّب الرمز الجديد من تطبيق المصادقة')
          : T('المصادقة الثنائية (2FA) مفعّلة على حسابك — أدخل رمز التحقق المكوّن من 6 أرقام'));
        e2.requires2FA = true;
        e2.tempToken = (data && (data.tempToken || data.temporaryToken || data.challengeToken || data.token)) || '';
        e2.verifyUrl = (data && (data.verifyUrl || data.nextUrl)) || '';
        throw e2;
      }

      throw new Error(T('رقم التسجيل أو كلمة المرور غير صحيحة'));
    }

    async fetchAcademicProfile(token, uuid, existingProfile = null, preferredDiaId = '') {
      const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);
      const safeUuid = encodeURIComponent(uuid);
      const annee = await this.request('GET', `${WEBETU_INFOS}/AnneeAcademiqueEncours`, { authHeader: token });
      const anneeId = annee && annee.id;
      if (!anneeId) throw new Error(T('تعذّر جلب السنة الجامعية'));

      const cachedPhoto = existingProfile && existingProfile.photoBase64 ? existingProfile.photoBase64 : '';
      const cachedLogo = existingProfile && existingProfile.etabLogoBase64 ? existingProfile.etabLogoBase64 : '';

      const [individu, diaSingle, diaList, hebList, rawPhoto] = await runLimited([
        () => this.request('GET', `${WEBETU_INFOS}/bac/${safeUuid}/individu`, { authHeader: token }).catch(() => ({})),
        () => this.request('GET', `${WEBETU_INFOS}/bac/${safeUuid}/anneeAcademique/${encodeURIComponent(anneeId)}/dia`, { authHeader: token }).catch(() => null),
        () => this.request('GET', `${WEBETU_INFOS}/bac/${safeUuid}/dias`, { authHeader: token }).catch(() => []),
        () => this.request('GET', `${WEBETU_INFOS}/bac/${safeUuid}/demandesHebregement`, { authHeader: token }).catch(() => []),
        () => cachedPhoto
          ? Promise.resolve(cachedPhoto)
          : this.request('GET', `${WEBETU_INFOS}/image/${safeUuid}`, { authHeader: token }).catch(() => '')
      ], 3, 120);

      // Deduplicate & merge all dias from /dias and /anneeAcademique/{id}/dia (supports double specialty!)
      const rawAllDias = [];
      if (Array.isArray(diaList)) rawAllDias.push(...diaList.filter(Boolean));
      if (Array.isArray(diaSingle)) rawAllDias.push(...diaSingle.filter(Boolean));
      else if (diaSingle && typeof diaSingle === 'object') rawAllDias.push(diaSingle);

      const diaMap = new Map();
      for (const d of rawAllDias) {
        const key = d && d.id != null ? String(d.id) : JSON.stringify(d || {});
        const prev = diaMap.get(key) || {};
        diaMap.set(key, { ...prev, ...d });
      }
      const dias = Array.from(diaMap.values())
        .sort((a, b) => Number((b && b.id) || 0) - Number((a && a.id) || 0));

      const singleList = Array.isArray(diaSingle) ? diaSingle.filter(Boolean) : (diaSingle && typeof diaSingle === 'object' ? [diaSingle] : []);
      const prefMatch = preferredDiaId ? dias.find(d => String(d.id) === String(preferredDiaId)) : null;
      const defaultDia = prefMatch
        || (singleList[0] ? { ...(dias.find(d => String(d.id) === String(singleList[0].id)) || {}), ...singleList[0] } : null)
        || dias[0]
        || {};
      const dia = { ...defaultDia };
      if (!dia.uuid) dia.uuid = uuid;

      const diaId = dia.id;
      const etabId = dia.etablissementId;

      const [wilayaResp, transportResp, rawEtabLogo] = await runLimited([
        () => diaId ? this.request('GET', `${WEBETU_INFOS}/wilayaInscription/${encodeURIComponent(diaId)}`, { authHeader: token }).catch(() => null) : Promise.resolve(null),
        () => diaId ? this.request('GET', `${WEBETU_INFOS}/demandeTransport/${safeUuid}/${encodeURIComponent(diaId)}`, { authHeader: token }).catch(() => null) : Promise.resolve(null),
        () => {
          if (cachedLogo && existingProfile && existingProfile.dia && existingProfile.dia.etablissementId === etabId) {
            return Promise.resolve(cachedLogo);
          }
          return etabId ? this.request('GET', `${WEBETU_INFOS}/logoEtablissement/${encodeURIComponent(etabId)}`, { authHeader: token }).catch(() => '') : Promise.resolve('');
        }
      ], 3, 120);

      let wilaya = null;
      if (wilayaResp !== null && wilayaResp !== undefined) {
        if (typeof wilayaResp === 'object') {
          wilaya = wilayaResp.id ?? wilayaResp.wilayaId ?? wilayaResp.refCodeWilaya ?? wilayaResp.code ?? null;
        } else {
          const wNum = Number(wilayaResp);
          wilaya = Number.isFinite(wNum) && String(wilayaResp).trim() !== '' ? wNum : String(wilayaResp).trim();
        }
      }
      const hebergements = Array.isArray(hebList) ? hebList : [];
      const hebergement = hebergements.find(x => x && x.idAnneeAcademique === anneeId)
        || [...hebergements].reverse().find(x => x && (x.idResidance ?? x.idResidence ?? x.residenceId) != null)
        || hebergements[hebergements.length - 1]
        || null;
      if (wilaya == null) {
        wilaya = dia.wilayaId ?? dia.refCodeWilaya ?? (hebergement && (hebergement.idWilaya ?? hebergement.wilayaId)) ?? null;
      }
      const residenceId = hebergement ? (hebergement.idResidance ?? hebergement.idResidence ?? hebergement.residenceId ?? null) : null;

      return {
        annee,
        individu: individu || {},
        dia,
        dias,
        wilaya,
        residence: residenceId,
        hebergement,
        hebergements,
        transport: Array.isArray(transportResp) ? transportResp[0] : transportResp,
        photoBase64: normalizeBase64Image(rawPhoto) || cachedPhoto,
        etabLogoBase64: normalizeBase64Image(rawEtabLogo) || cachedLogo
      };
    }

    async fetchYearArchive(token, uuid, dia, { bilansOnly = false } = {}) {
      const diaId = dia && dia.id;
      if (!diaId) {
        return { diaId: '', fetchedAt: Date.now(), bilans: [], bilanAnnuel: null, exams: [], cc: [], hasGrades: false };
      }
      const u = encodeURIComponent(uuid);
      const d = encodeURIComponent(diaId);

      const tasks = [
        () => this.request('GET', `${WEBETU_INFOS}/bac/${u}/dias/${d}/periode/bilans`, { authHeader: token }).catch(() => []),
        () => this.request('GET', `${WEBETU_INFOS}/bac/${u}/dia/${d}/annuel/bilan`, { authHeader: token }).catch(() => null)
      ];
      if (!bilansOnly) {
        tasks.push(
          () => this.request('GET', `${WEBETU_INFOS}/planningSession/dia/${d}/noteExamens`, { authHeader: token }).catch(() => []),
          () => this.request('GET', `${WEBETU_INFOS}/controleContinue/dia/${d}/notesCC`, { authHeader: token }).catch(() => [])
        );
      }

      const [bilans, baRes, exams, cc] = await runLimited(tasks, 2, 150);
      return {
        diaId: String(diaId),
        fetchedAt: Date.now(),
        bilans: Array.isArray(bilans) ? bilans : [],
        bilanAnnuel: Array.isArray(baRes) ? baRes[0] : (baRes || null),
        exams: Array.isArray(exams) ? exams : [],
        cc: Array.isArray(cc) ? cc : [],
        hasGrades: !bilansOnly
      };
    }

    async fetchStudyData(token, uuid, dia, { existingStudy = null, includeSlow = true } = {}) {
      const prev = existingStudy || {};
      const diaId = dia && dia.id;
      if (!diaId) {
        return { cc: [], exams: [], coefficients: [], bilans: [], bilanAnnuel: null, timetable: [], examSchedule: [], groups: [], debts: [], absences: [], exclusions: [], conges: [], quitus: null };
      }
      const u = encodeURIComponent(uuid);
      const d = encodeURIComponent(diaId);
      const ofId = dia.ouvertureOffreFormationId || dia.offreFormationId;
      const nivId = dia.niveauId;

      // Dynamic endpoints: grades, bilans, exam schedule (throttled to max 2-3 concurrent requests)
      const [cc, exams, bilans, examSchedule] = await runLimited([
        () => this.request('GET', `${WEBETU_INFOS}/controleContinue/dia/${d}/notesCC`, { authHeader: token }).catch(() => prev.cc || []),
        () => this.request('GET', `${WEBETU_INFOS}/planningSession/dia/${d}/noteExamens`, { authHeader: token }).catch(() => prev.exams || []),
        () => this.request('GET', `${WEBETU_INFOS}/bac/${u}/dias/${d}/periode/bilans`, { authHeader: token }).catch(() => prev.bilans || []),
        () => (ofId && nivId)
          ? this.request('GET', `${WEBETU_INFOS}/Examens/${encodeURIComponent(ofId)}/niveau/${encodeURIComponent(nivId)}/examens`, { authHeader: token }).catch(() => prev.examSchedule || [])
          : Promise.resolve(prev.examSchedule || [])
      ], 2, 130);

      let coefficients = Array.isArray(prev.coefficients) ? prev.coefficients : [];
      let bilanAnnuel = prev.bilanAnnuel ?? null;
      let timetable = Array.isArray(prev.timetable) ? prev.timetable : [];
      let groups = Array.isArray(prev.groups) ? prev.groups : [];
      let debts = Array.isArray(prev.debts) ? prev.debts : [];
      let absences = Array.isArray(prev.absences) ? prev.absences : [];
      let exclusions = Array.isArray(prev.exclusions) ? prev.exclusions : [];
      let conges = Array.isArray(prev.conges) ? prev.conges : [];
      let quitus = prev.quitus ?? null;

      // Slow-changing endpoints: refreshed only on login, every 6h, or explicit manual sync
      if (includeSlow && !this.isServerCoolingDown()) {
        const [cRes, baRes, ttRes, gRes, dRes, abRes, exRes, cgRes, qRes] = await runLimited([
          () => (ofId && nivId)
            ? this.request('GET', `${WEBETU_INFOS}/offreFormation/${encodeURIComponent(ofId)}/niveau/${encodeURIComponent(nivId)}/Coefficients`, { authHeader: token }).catch(() => coefficients)
            : Promise.resolve(coefficients),
          () => this.request('GET', `${WEBETU_INFOS}/bac/${u}/dia/${d}/annuel/bilan`, { authHeader: token }).catch(() => bilanAnnuel),
          () => this.request('GET', `${WEBETU_INFOS}/seanceEmploi/inscription/${d}`, { authHeader: token }).catch(() => timetable),
          () => this.request('GET', `${WEBETU_INFOS}/dia/${d}/groups`, { authHeader: token }).catch(() => groups),
          () => this.request('GET', `${WEBETU_INFOS}/dettes/${u}`, { authHeader: token }).catch(() => debts),
          () => this.request('GET', `${WEBETU_INFOS}/bac/${u}/absences`, { authHeader: token }).catch(() => absences),
          () => this.request('GET', `${WEBETU_INFOS}/bac/${u}/exclusions`, { authHeader: token }).catch(() => exclusions),
          () => this.request('GET', `${WEBETU_INFOS}/bac/${u}/conges`, { authHeader: token }).catch(() => conges),
          () => this.request('GET', `${WEBETU_INFOS}/bac/${u}/quitus`, { authHeader: token }).catch(() => quitus)
        ], 3, 130);

        coefficients = Array.isArray(cRes) ? cRes : [];
        bilanAnnuel = Array.isArray(baRes) ? baRes[0] : baRes;
        timetable = Array.isArray(ttRes) ? ttRes : [];
        groups = Array.isArray(gRes) ? gRes : [];
        debts = Array.isArray(dRes) ? dRes : [];
        absences = Array.isArray(abRes) ? abRes : [];
        exclusions = Array.isArray(exRes) ? exRes : [];
        conges = Array.isArray(cgRes) ? cgRes : [];
        quitus = qRes;
      }

      return {
        cc: Array.isArray(cc) ? cc : [],
        exams: Array.isArray(exams) ? exams : [],
        coefficients,
        bilans: Array.isArray(bilans) ? bilans : [],
        bilanAnnuel,
        timetable,
        examSchedule: Array.isArray(examSchedule) ? examSchedule : [],
        groups,
        debts,
        absences,
        exclusions,
        conges,
        quitus
      };
    }

    async submitGradeAppeal(token, { kind, diaId, mcId, motif }) {
      const baseSeg = kind === 'cc' ? 'noteCC' : 'noteExamens';
      const url = `${WEBETU_INFOS}/${baseSeg}/dia/${encodeURIComponent(diaId)}/${encodeURIComponent(mcId)}/recours/${encodeURIComponent(motif)}`;
      return this.request('POST', url, { authHeader: token });
    }

    buildOnouParams(uuid, wilaya, residence, progresToken) {
      const p = { uuid, token: progresToken };
      if (wilaya !== null && wilaya !== undefined && wilaya !== '') p.wilaya = wilaya;
      if (residence !== null && residence !== undefined && residence !== '') p.residence = residence;
      return p;
    }

    extractDepotsList(resp) {
      if (!resp) return [];
      if (Array.isArray(resp)) return resp;
      if (Array.isArray(resp.depots)) return resp.depots;
      if (resp.data && Array.isArray(resp.data.depots)) return resp.data.depots;
      if (Array.isArray(resp.data)) return resp.data;
      if (Array.isArray(resp.restaurants)) return resp.restaurants;
      return [];
    }

    extractReservationsList(resp) {
      if (!resp) return [];
      if (Array.isArray(resp)) return resp;
      if (Array.isArray(resp.data)) return resp.data;
      if (resp.data && Array.isArray(resp.data.reservations)) return resp.data.reservations;
      if (Array.isArray(resp.reservations)) return resp.reservations;
      return [];
    }

    async loginOnou(uuid, wilaya, residence, progresToken) {
      const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);
      const payload = { uuid, wilaya: wilaya ?? null, residence: residence ?? null, token: progresToken };
      const resp = await this.request('POST', `${this.onouBase}/loginpwebetu`, { payload });
      const tok = resp && (resp.token || (resp.data && resp.data.token));
      if (!tok) throw new Error(T('تعذّر الاتصال بخدمة الإطعام'));
      return String(tok);
    }

    async fetchDepots(uuid, wilaya, residence, progresToken, onouToken = null) {
      const params = this.buildOnouParams(uuid, wilaya, residence, progresToken);
      const tryTokens = [progresToken, onouToken].filter(Boolean);
      let lastErr = null;
      for (const tok of tryTokens) {
        try {
          const resp = await this.request('GET', `${this.onouBase}/getdepotres`, {
            params,
            authHeader: `Bearer ${tok}`
          });
          const list = this.extractDepotsList(resp);
          if (list.length) return list;
        } catch (err) {
          lastErr = err;
        }
      }
      if (lastErr) throw lastErr;
      return [];
    }

    async fetchReservations(uuid, wilaya, residence, progresToken, onouToken = null) {
      const params = this.buildOnouParams(uuid, wilaya, residence, progresToken);
      const tryTokens = [progresToken, onouToken].filter(Boolean);
      let lastErr = null;
      for (const tok of tryTokens) {
        try {
          const resp = await this.request('GET', `${this.onouBase}/meal-reservations/student`, {
            params,
            authHeader: `Bearer ${tok}`
          });
          return this.extractReservationsList(resp);
        } catch (err) {
          lastErr = err;
        }
      }
      if (lastErr) throw lastErr;
      return [];
    }

    async reserveMealBatch({ onouToken, uuid, wilaya, residence, progresToken, dates, menuType, depotId }) {
      const depStr = String(depotId ?? '').trim();
      const depNum = Number(depStr);
      const safeDepot = (depStr !== '' && Number.isFinite(depNum)) ? depNum : depStr;
      const details = dates.map(d => JSON.stringify({
        date_reserve: d,
        menu_type: Number(menuType),
        idDepot: safeDepot
      }));
      return this.request('POST', `${this.onouBase}/reservemeal`, {
        payload: { uuid, wilaya: wilaya ?? null, residence: residence ?? null, token: progresToken, details },
        authHeader: `Bearer ${onouToken}`
      });
    }

    async reserveMealBatchResilient(opts) {
      const dates = Array.isArray(opts.dates) ? opts.dates.filter(Boolean).slice(0, 3) : [];
      if (!dates.length) return { booked: 0, failedDates: [], lastError: null };
      try {
        await this.reserveMealBatch({ ...opts, dates });
        return { booked: dates.length, failedDates: [], lastError: null };
      } catch (batchErr) {
        // Propagate auth errors immediately so withOnouRetry can refresh the ONOU token
        if (batchErr && (batchErr.status === 401 || batchErr.status === 403)) throw batchErr;
        if (dates.length <= 1) {
          return { booked: 0, failedDates: dates, lastError: batchErr };
        }
        // Retry date-by-date so a single unavailable/already-booked day never blocks the rest
        let booked = 0;
        const failedDates = [];
        let lastError = batchErr;
        for (const dt of dates) {
          try {
            await this.reserveMealBatch({ ...opts, dates: [dt] });
            booked += 1;
          } catch (singleErr) {
            if (singleErr && (singleErr.status === 401 || singleErr.status === 403)) throw singleErr;
            failedDates.push(dt);
            lastError = singleErr;
          }
        }
        return { booked, failedDates, lastError };
      }
    }

    async deleteReservation({ id, onouToken, uuid, wilaya, residence, progresToken }) {
      return this.request('DELETE', `${this.onouBase}/reservemeal/${encodeURIComponent(id)}`, {
        payload: { uuid, wilaya: wilaya ?? null, residence: residence ?? null, token: progresToken },
        authHeader: `Bearer ${onouToken}`
      });
    }

    async searchBusLines(query) {
      const q = encodeURIComponent(String(query || '').trim());
      if (!q) return [];
      const resp = await this.request('GET', `${this.busBase}/searchlines/${q}`, { sign: false });
      return Array.isArray(resp) ? resp : ((resp && Array.isArray(resp.data)) ? resp.data : []);
    }

    async fetchBusStarts(lineId, page = 1) {
      const resp = await this.request('GET', `${this.busBase}/starts/${encodeURIComponent(lineId)}`, {
        params: { page },
        sign: false
      });
      return Array.isArray(resp) ? resp : ((resp && Array.isArray(resp.data)) ? resp.data : []);
    }

    async searchBusLinesWithTimes(query, maxHydrate = 8) {
      const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);
      const pick = global.I18n ? global.I18n.pick : ((a, b) => a || b);
      const cacheKey = String(query || '').trim().toLowerCase();
      const cached = this._busSearchCache.get(cacheKey);
      if (cached && (Date.now() - cached.at) < 10 * 60 * 1000) {
        return cached.data;
      }
      const lines = await this.searchBusLines(query);
      if (!lines.length) return [];
      const slice = lines.slice(0, maxHydrate);
      const hydrated = await runLimited(slice.map((item) => async () => {
        let times = extractBusTimesFromStarts(Array.isArray(item.times) ? item.times : []);
        if (!times.length && item && item.id != null) {
          try {
            const starts = await this.fetchBusStarts(item.id, 1);
            times = extractBusTimesFromStarts(starts);
          } catch (_) {
            times = [];
          }
        }
        return {
          id: `mybus_${item.id ?? Math.random().toString(36).slice(2)}`,
          code: item.code || `L${item.id || ''}`,
          name: pick(item.name_ar, item.name_fr) || `${item.origin || ''} - ${item.destination || ''}`.trim() || T('خط نقل'),
          name_ar: item.name_ar || '',
          name_fr: item.name_fr || '',
          stops: [item.origin, item.destination].filter(Boolean),
          times,
          isCustom: false
        };
      }), 2, 150);
      this._busSearchCache.set(cacheKey, { at: Date.now(), data: hydrated });
      return hydrated;
    }
  }

  global.WebetuAPI = WebetuAPI;
  global.AlgeriaDateUtils = { getAlgeriaToday, formatDateISO, addDays };
})(window);
