(function (global) {
  'use strict';

  const App = global.WebetuApp;
  const NOTIF_CHANNEL_ID = 'progress_alerts_v2';
  let notifChannelReady = false;
  let scheduleChain = Promise.resolve(0);

  function getLocalNotifPlugin() {
    return (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.LocalNotifications) || null;
  }

  function getNativeReminderPlugin() {
    const p = (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.BackgroundSync) || null;
    return (p && typeof p.scheduleReminders === 'function') ? p : null;
  }

  // Convert an Algeria (UTC+1) calendar date + wall-clock minutes into exact UTC epoch ms
  function algeriaWallTimeToUtcMs(algeriaDateObj, totalMinutes) {
    return Date.UTC(
      algeriaDateObj.getFullYear(),
      algeriaDateObj.getMonth(),
      algeriaDateObj.getDate(),
      0,
      totalMinutes,
      0,
      0
    ) - 3600000;
  }

  function errToStr(err) {
    if (!err) return '';
    return String(err.message || err.errorMessage || err.code || err).slice(0, 180);
  }

  async function ensureNotifChannel() {
    const plug = getLocalNotifPlugin();
    if (!plug || notifChannelReady || typeof plug.createChannel !== 'function') return;
    try {
      await plug.createChannel({
        id: NOTIF_CHANNEL_ID,
        name: 'تنبيهات Progress Plus',
        description: 'تنبيهات الحصص، الحافلات، الامتحانات، النقاط، والكشوف',
        importance: 4,
        visibility: 1,
        vibration: true,
        lights: true,
        lightColor: '#10B981'
      });
      notifChannelReady = true;
    } catch (err) {
      App.ui.lastNotifError = `channel: ${errToStr(err)}`;
    }
  }

  async function checkExactAlarmStatus() {
    const nativeRem = getNativeReminderPlugin();
    if (nativeRem && typeof nativeRem.getReminderStatus === 'function') {
      try {
        const st = await nativeRem.getReminderStatus();
        if (st && typeof st.exactAllowed === 'boolean') {
          return st.exactAllowed ? 'granted' : 'denied';
        }
      } catch (_) {}
    }
    const plug = getLocalNotifPlugin();
    if (!plug || typeof plug.checkExactNotificationSetting !== 'function') return 'unknown';
    try {
      const res = await plug.checkExactNotificationSetting();
      return String((res && res.exact_alarm) || 'unknown');
    } catch (_) {
      return 'unknown';
    }
  }

  async function ensureNotifPermission() {
    const plug = getLocalNotifPlugin();
    if (plug) {
      try {
        await ensureNotifChannel();
        const perm = await plug.checkPermissions();
        if (perm && perm.display === 'granted') return true;
        const req = await plug.requestPermissions();
        const granted = Boolean(req && req.display === 'granted');
        if (!granted) App.ui.lastNotifError = `permission: ${(req && req.display) || 'denied'}`;
        return granted;
      } catch (err) {
        App.ui.lastNotifError = `perm: ${errToStr(err)}`;
        return false;
      }
    }
    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'granted') return true;
      if (Notification.permission !== 'denied') {
        try { return (await Notification.requestPermission()) === 'granted'; } catch (_) {}
      }
    }
    return false;
  }

  async function safeSchedulePluginNotifs(plug, notifications) {
    try {
      await plug.schedule({ notifications });
      return true;
    } catch (err1) {
      try {
        const relaxed = notifications.map(n => {
          const sc = n.schedule ? { ...n.schedule } : undefined;
          if (sc) delete sc.allowWhileIdle;
          const copy = { ...n };
          if (sc) copy.schedule = sc;
          else delete copy.schedule;
          return copy;
        });
        await plug.schedule({ notifications: relaxed });
        App.ui.lastNotifError = '';
        return true;
      } catch (err2) {
        try {
          const basic = notifications.map(n => {
            const copy = { id: n.id, title: n.title, body: n.body, channelId: n.channelId };
            if (n.schedule && n.schedule.at) copy.schedule = { at: n.schedule.at };
            return copy;
          });
          await plug.schedule({ notifications: basic });
          App.ui.lastNotifError = '';
          return true;
        } catch (err3) {
          App.ui.lastNotifError = `schedule: ${errToStr(err3 || err2 || err1)}`;
          throw err3 || err2 || err1;
        }
      }
    }
  }

  async function fireInstantLocalNotif(title, body, { throwOnError = false } = {}) {
    if (!App.state.localNotifEnabled && !throwOnError) return false;
    const plug = getLocalNotifPlugin();
    if (plug) {
      const ok = await ensureNotifPermission();
      if (!ok) {
        if (throwOnError) throw new Error('إذن الإشعارات مرفوض — فعّله من إعدادات الهاتف');
        return false;
      }
      await ensureNotifChannel();
      const id = Math.floor(1000 + (Date.now() % 38000));
      const immediatePayload = [{
        id,
        title: String(title),
        body: String(body),
        channelId: NOTIF_CHANNEL_ID,
        smallIcon: 'ic_stat_webetu',
        iconColor: '#10B981'
      }];
      try {
        await safeSchedulePluginNotifs(plug, immediatePayload);
        App.ui.lastNotifError = '';
        return true;
      } catch (_) {
        try {
          const delayedPayload = [{ ...immediatePayload[0], schedule: { at: new Date(Date.now() + 1000) } }];
          await safeSchedulePluginNotifs(plug, delayedPayload);
          App.ui.lastNotifError = '';
          return true;
        } catch (err) {
          App.ui.lastNotifError = `instant: ${errToStr(err)}`;
          if (throwOnError) throw new Error(App.ui.lastNotifError);
          return false;
        }
      }
    }
    if (typeof Notification !== 'undefined') {
      const ok = await ensureNotifPermission();
      if (ok) {
        try { new Notification(String(title), { body: String(body) }); return true; } catch (_) {}
      }
    }
    if (throwOnError) throw new Error('التنبيهات المحلية تعمل داخل تطبيق Android المثبّت');
    return false;
  }

  async function fireDelayedTestNotif(delaySec = 10) {
    const plug = getLocalNotifPlugin();
    if (!plug) throw new Error('يعمل اختبار المنبه الخلفي داخل تطبيق Android المثبّت فقط');
    const ok = await ensureNotifPermission();
    if (!ok) throw new Error('إذن الإشعارات مرفوض — فعّله من إعدادات الهاتف');
    await ensureNotifChannel();
    const id = Math.floor(39000 + (Date.now() % 900));
    const fireAt = new Date(Date.now() + delaySec * 1000);
    await safeSchedulePluginNotifs(plug, [{
      id,
      title: 'اختبار التذكير المجدول — Progress Plus',
      body: 'المنبهات تعمل بنجاح حتى مع إغلاق التطبيق أو قفل الشاشة',
      channelId: NOTIF_CHANNEL_ID,
      smallIcon: 'ic_stat_webetu',
      iconColor: '#10B981',
      schedule: { at: fireAt, allowWhileIdle: true }
    }]);
    App.ui.lastNotifError = '';
    return true;
  }

  async function cancelLegacyCapacitorAlarms(plug) {
    if (!plug) return;
    try {
      const pending = await plug.getPending();
      if (pending && Array.isArray(pending.notifications) && pending.notifications.length) {
        const managed = pending.notifications.filter(n => n.id >= 40000 && n.id < 60000);
        if (managed.length) await plug.cancel({ notifications: managed.map(n => ({ id: n.id })) });
      }
    } catch (err) {
      App.ui.lastNotifError = `cancel: ${errToStr(err)}`;
    }
  }

  async function cancelManagedLocalNotifications() {
    const nativeRem = getNativeReminderPlugin();
    if (nativeRem && typeof nativeRem.cancelReminders === 'function') {
      try { await nativeRem.cancelReminders(); } catch (_) {}
    }
    const plug = getLocalNotifPlugin();
    await cancelLegacyCapacitorAlarms(plug);
    App.ui.scheduledNotifCount = 0;
  }

  function parseExamTriggerUtcMs(ex) {
    if (!ex) return null;
    const rawDate = ex.dateExamen ?? ex.date ?? '';
    let y = null, m = null, d = null;
    if (typeof rawDate === 'number') {
      const dt = new Date(rawDate + 3600000);
      y = dt.getUTCFullYear(); m = dt.getUTCMonth(); d = dt.getUTCDate();
    } else {
      const ds = String(rawDate).trim();
      const isoMatch = ds.match(/(\d{4})-(\d{2})-(\d{2})/);
      if (isoMatch) {
        y = Number(isoMatch[1]); m = Number(isoMatch[2]) - 1; d = Number(isoMatch[3]);
      } else {
        const dmyMatch = ds.match(/(\d{2})\/(\d{2})\/(\d{4})/);
        if (dmyMatch) {
          y = Number(dmyMatch[3]); m = Number(dmyMatch[2]) - 1; d = Number(dmyMatch[1]);
        } else {
          const parsed = new Date(ds);
          if (!Number.isNaN(parsed.getTime())) {
            const dt = new Date(parsed.getTime() + 3600000);
            y = dt.getUTCFullYear(); m = dt.getUTCMonth(); d = dt.getUTCDate();
          }
        }
      }
    }
    if (y === null || m === null || d === null) return null;
    const hm = App.parseMinutes(ex.heureDebut ?? ex.heure ?? '');
    const mins = hm !== null ? hm : (9 * 60);
    const examUtcMs = Date.UTC(y, m, d, 0, mins, 0, 0) - 3600000;
    const dayBefore19UtcMs = Date.UTC(y, m, d - 1, 19, 0, 0, 0) - 3600000;
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    return { examUtcMs, dayBefore19UtcMs, hh, mm };
  }

  function buildScheduledReminderList() {
    const nowMs = Date.now();
    const minFutureMs = nowMs + 5000;
    const dzToday = App.getAlgeriaToday();
    const classItems = [];
    const busItems = [];
    const examItems = [];
    let nid = 40001;

    const classLeadMin = Math.max(5, Math.min(120, Number(App.state.classRemindBeforeMin || 15)));
    const leadLabel = classLeadMin === 60 ? 'ساعة' : `${classLeadMin} دقيقة`;

    // Schedule upcoming classes for the next 14 days (up to 42 reminders)
    for (let off = 0; off < 14 && classItems.length < 42; off++) {
      const d = App.addDays(dzToday, off);
      const classes = App.getAllClassesForDay(d.getDay());
      for (const c of classes) {
        if (classItems.length >= 42) break;
        const mins = App.parseMinutes(c.start);
        if (mins === null) continue;
        const eventStartMs = algeriaWallTimeToUtcMs(d, mins);
        const triggerAtMs = eventStartMs - classLeadMin * 60000;
        if (triggerAtMs > minFutureMs) {
          classItems.push({
            id: nid++,
            triggerAtMs,
            eventStartMs,
            kind: 'class',
            subject: c.title,
            title: `حصة بعد ${leadLabel}: ${c.title}`,
            body: `${c.start}${c.room ? ' • ' + c.room : ''}${c.type ? ' • ' + c.type : ''}`
          });
        }
      }
    }

    // Schedule favorite bus departures (10 min before departure)
    const favBuses = App.getAllBuses().filter(b => App.state.favBusIds.includes(String(b.id)));
    const perBusCandidates = favBuses.map(bus => {
      const arr = [];
      for (let off = 0; off <= 2; off++) {
        const d = App.addDays(dzToday, off);
        const sortedTimes = (bus.times || [])
          .map(t => ({ t, m: App.parseMinutes(t) }))
          .filter(x => x.m !== null)
          .sort((a, b) => a.m - b.m);
        for (const item of sortedTimes) {
          const eventStartMs = algeriaWallTimeToUtcMs(d, item.m);
          const triggerAtMs = eventStartMs - 10 * 60000;
          if (triggerAtMs > minFutureMs) {
            arr.push({ bus, t: item.t, triggerAtMs, eventStartMs });
          }
        }
      }
      return arr;
    });
    for (let round = 0; round < 8 && busItems.length < 24; round++) {
      let added = false;
      for (const list of perBusCandidates) {
        if (busItems.length >= 24) break;
        if (list[round]) {
          const { bus, t, triggerAtMs, eventStartMs } = list[round];
          busItems.push({
            id: nid++,
            triggerAtMs,
            eventStartMs,
            kind: 'bus',
            subject: bus.code || bus.name || '',
            title: `الحافلة ${bus.code || ''} بعد 10 دقائق`,
            body: `${bus.name} • الانطلاق ${t}`
          });
          added = true;
        }
      }
      if (!added) break;
    }

    // Schedule exam reminders (evening before at 19:00 + 1 hour before exam)
    const exams = (App.state.study && App.state.study.examSchedule) || [];
    for (const ex of exams) {
      if (examItems.length >= 16) break;
      const parsed = parseExamTriggerUtcMs(ex);
      if (!parsed) continue;
      const name = ex.mcLibelleAr || ex.mcLibelleFr || ex.libelle || 'امتحان';
      const room = ex.salle || ex.refLieuDesignation || '';
      if (parsed.dayBefore19UtcMs > minFutureMs && examItems.length < 16) {
        examItems.push({
          id: nid++,
          triggerAtMs: parsed.dayBefore19UtcMs,
          title: `امتحان غداً: ${name}`,
          body: `${parsed.hh}:${parsed.mm}${room ? ' • ' + room : ''}`
        });
      }
      const hourBeforeMs = parsed.examUtcMs - 3600000;
      if (hourBeforeMs > minFutureMs && examItems.length < 16) {
        examItems.push({
          id: nid++,
          triggerAtMs: hourBeforeMs,
          title: `امتحان بعد ساعة: ${name}`,
          body: `${parsed.hh}:${parsed.mm}${room ? ' • ' + room : ''}`
        });
      }
    }

    // Schedule anti-waste auto-meal reminders (08:00 - 10:00 Algeria time on upcoming renewal days, highlighting weekends)
    const antiWasteItems = [];
    if (App.state.autoMeals && App.state.autoMeals.enabled && App.state.session && App.state.session.uuid && typeof App.getAutoMealScheduleSlots === 'function') {
      const slots = App.getAutoMealScheduleSlots(App.state.session.uuid);
      const batchDays = Math.min(3, Math.max(1, Number(App.state.autoMeals.batchDays || 3)));
      const renewThreshold = Math.min(2, Math.max(0, Number(App.state.autoMeals.renewThreshold ?? 0)));
      const plan = App.state.autoMeals.plan || {};
      const lastAutoDate = String(App.state.autoMeals.lastAutoDate || '');
      const simBookedDates = new Set(
        (App.state.reservations || [])
          .map(r => String(r.date_reserve || r.date || '').slice(0, 10))
          .filter(Boolean)
      );

      for (let off = 0; off <= 6; off++) {
        const d = App.addDays(dzToday, off);
        const dayISO = App.formatDateISO(d);
        if (off === 0 && lastAutoDate === dayISO) continue;

        let futureCovered = 0;
        simBookedDates.forEach(dt => { if (dt > dayISO) futureCovered++; });
        if (futureCovered > renewThreshold) continue;

        const targetDayNames = [];
        const targetIsos = [];
        let hasWeekend = false;
        for (let k = 1; k <= batchDays; k++) {
          const td = App.addDays(d, k);
          const tIso = App.formatDateISO(td);
          if (simBookedDates.has(tIso)) continue;
          const dw = td.getDay();
          const dayPlan = plan[dw] || {};
          const hasAnyMeal = App.MEALS.some(m => dayPlan[m.id] && dayPlan[m.id].enabled);
          if (hasAnyMeal) {
            targetIsos.push(tIso);
            targetDayNames.push(App.DAYS_AR[dw]);
            if (dw === 5 || dw === 6) hasWeekend = true;
          }
        }

        if (!targetIsos.length) continue;

        const triggerAtMs = algeriaWallTimeToUtcMs(d, slots.antiWasteMin);
        if (triggerAtMs > minFutureMs) {
          const daysListStr = targetDayNames.join('، ');
          const batchText = batchDays === 1 ? 'يوم واحد' : (batchDays === 2 ? 'يومين متتاليين' : '3 أيام متتالية');
          antiWasteItems.push({
            id: 58000 + off,
            triggerAtMs,
            kind: 'anti_waste',
            title: hasWeekend
              ? 'تنبيه قبل الحجز التلقائي (بعد 15 دقيقة) • الويكند'
              : 'تنبيه قبل الحجز التلقائي (بعد 15 دقيقة)',
            body: `سيتم الحجز التلقائي لـ ${batchText} (${daysListStr}) الساعة ${slots.autoBookTime}، تأكد من إلغاء الحجز التلقائي إذا لم تكن ستستفيد من الحجوزات 😁`
          });
        }

        // Advance simulation assuming auto-booking runs at slots.autoBookTime on day d
        targetIsos.forEach(iso => simBookedDates.add(iso));
      }
    }

    return [...classItems, ...busItems, ...examItems, ...antiWasteItems];
  }

  async function _scheduleLocalRemindersInternal() {
    const plug = getLocalNotifPlugin();
    const nativeRem = getNativeReminderPlugin();
    if (!plug && !nativeRem) return 0;

    try {
      if (!App.state.localNotifEnabled) {
        await cancelManagedLocalNotifications();
        return 0;
      }
      const ok = await ensureNotifPermission();
      if (!ok) return 0;
      await ensureNotifChannel();

      const items = buildScheduledReminderList();

      // Primary path on Android: native AlarmManager + ReminderAlarmReceiver (no Capacitor Parcelable crash, survives reboots)
      if (nativeRem) {
        await cancelLegacyCapacitorAlarms(plug);
        const res = await nativeRem.scheduleReminders({ remindersJson: JSON.stringify(items) });
        const count = Number((res && res.count) ?? items.length);
        App.ui.scheduledNotifCount = count;
        App.ui.lastNotifError = '';
        return count;
      }

      // Fallback path when native reminder scheduler is unavailable
      await cancelLegacyCapacitorAlarms(plug);
      if (items.length) {
        const capNotifs = items.map(it => ({
          id: it.id,
          title: it.title,
          body: it.body,
          channelId: NOTIF_CHANNEL_ID,
          smallIcon: 'ic_stat_webetu',
          iconColor: '#10B981',
          schedule: { at: new Date(it.triggerAtMs), allowWhileIdle: true }
        }));
        await safeSchedulePluginNotifs(plug, capNotifs);
      }

      let realCount = items.length;
      try {
        const pending = await plug.getPending();
        if (pending && Array.isArray(pending.notifications)) {
          realCount = pending.notifications.filter(n => n.id >= 40000 && n.id < 60000).length;
        }
      } catch (_) {}
      App.ui.scheduledNotifCount = realCount;
      App.ui.lastNotifError = '';
      return realCount;
    } catch (err) {
      App.ui.lastNotifError = `reminders: ${errToStr(err)}`;
      return 0;
    }
  }

  // Serialized mutex queue so concurrent calls from init() & syncAllData() never cancel each other
  function scheduleLocalReminders() {
    scheduleChain = scheduleChain
      .catch(() => 0)
      .then(() => _scheduleLocalRemindersInternal());
    return scheduleChain;
  }

  async function collectNotifDiagnostics() {
    const plug = getLocalNotifPlugin();
    const nativeRem = getNativeReminderPlugin();
    let displayPerm = 'browser';
    let exactAlarm = 'unknown';
    let pendingCount = App.ui.scheduledNotifCount || 0;
    if (plug) {
      try {
        const p = await plug.checkPermissions();
        displayPerm = (p && p.display) || 'unknown';
      } catch (_) { displayPerm = 'error'; }
      exactAlarm = await checkExactAlarmStatus();
      if (nativeRem && typeof nativeRem.getReminderStatus === 'function') {
        try {
          const st = await nativeRem.getReminderStatus();
          if (st && typeof st.count === 'number') {
            pendingCount = st.count;
            App.ui.scheduledNotifCount = pendingCount;
          }
        } catch (_) {}
      } else {
        try {
          const pend = await plug.getPending();
          if (pend && Array.isArray(pend.notifications)) {
            pendingCount = pend.notifications.filter(n => n.id >= 40000 && n.id < 60000).length;
            App.ui.scheduledNotifCount = pendingCount;
          }
        } catch (_) {}
      }
    } else if (typeof Notification !== 'undefined') {
      displayPerm = Notification.permission || 'default';
    }
    const classTotal = [0, 1, 2, 3, 4, 5, 6].reduce((acc, d) => acc + App.getAllClassesForDay(d).length, 0);
    const favBusTotal = App.getAllBuses().filter(b => App.state.favBusIds.includes(String(b.id))).length;
    const examTotal = ((App.state.study && App.state.study.examSchedule) || []).length;
    App.ui.notifDiag = {
      isNative: Boolean(plug || nativeRem),
      displayPerm,
      exactAlarm,
      pendingCount,
      classTotal,
      favBusTotal,
      examTotal
    };
    return App.ui.notifDiag;
  }

  function updateNotifDot() {
    const unread = App.state.notifs.some(n => !n.read);
    const dot = App.$('notifDot');
    if (dot) dot.classList.toggle('hidden', !unread);
  }

  function pushNotif(title, body, { fireOs = true } = {}) {
    const now = App.getAlgeriaToday();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    App.state.notifs.unshift({
      id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      body,
      time: `${hh}:${mm}`,
      read: false
    });
    App.state.notifs = App.state.notifs.slice(0, 40);
    updateNotifDot();
    if (fireOs) fireInstantLocalNotif(title, body);
  }

  function emitGroupedChanges(changes, groupTitle) {
    if (!changes.length) return;
    if (changes.length <= 2) {
      changes.forEach(ch => pushNotif(ch.title, ch.body, { fireOs: true }));
    } else {
      changes.forEach(ch => pushNotif(ch.title, ch.body, { fireOs: false }));
      fireInstantLocalNotif(groupTitle, `تم رصد ${changes.length} تحديثات جديدة — افتح التطبيق للتفاصيل`);
    }
  }

  function buildHebergementSig(profile) {
    if (!profile) return null;
    const list = Array.isArray(profile.hebergements) ? profile.hebergements : [];
    const cur = [...list].reverse().find(x => x && x.idResidance != null)
      || list[list.length - 1]
      || profile.hebergement
      || null;
    if (!cur && !list.length) return '0||||||';
    const c = cur || {};
    return [
      list.length,
      c.idResidance ?? '',
      c.decisionAr ?? c.decision ?? c.accepte ?? '',
      c.situationAr ?? c.etatAr ?? c.etat ?? c.statut ?? '',
      c.llAffectation ?? '',
      c.pavillon ?? c.bloc ?? '',
      c.chambre ?? c.numeroChambre ?? ''
    ].map(v => String(v ?? '').trim()).join('|');
  }

  function buildTransportSig(profile) {
    if (!profile) return null;
    const t = profile.transport;
    if (!t || typeof t !== 'object') return 'none';
    return [
      t.id ?? '',
      t.decisionAr ?? t.decision ?? t.accepte ?? '',
      t.etatAr ?? t.etat ?? t.statut ?? '',
      t.valide ?? '',
      t.paye ?? ''
    ].map(v => String(v ?? '').trim()).join('|');
  }

  function detectNewGrades(newStudy, profile = null) {
    const prev = App.state.gradeFingerprints || {};
    const hadPrev = Object.keys(prev).length > 0;
    const nextMap = {};
    const gradeChanges = [];

    const scan = (arr, prefix) => {
      (arr || []).forEach(item => {
        const id = item.id || item.mcId || item.rattachementMcId || item.mcLibelleAr || item.mcLibelleFr;
        const val = item.noteExamen ?? item.note ?? item.moyenne;
        if (id == null || val == null || val === '') return;
        const key = `${prefix}:${id}`;
        const strVal = String(val);
        nextMap[key] = strVal;
        if (hadPrev && prev[key] !== strVal) {
          const label = item.mcLibelleAr || item.mcLibelleFr || item.rattachementMcMcLibelleAr || 'مقياس';
          gradeChanges.push({
            title: prefix === 'ex' ? 'نقطة امتحان جديدة' : 'نقطة مراقبة مستمرة',
            body: `${label}: ${strVal}/20`
          });
        }
      });
    };
    scan(newStudy.exams, 'ex');
    scan(newStudy.cc, 'cc');
    App.state.gradeFingerprints = nextMap;
    emitGroupedChanges(gradeChanges, 'نقاط جديدة في PROGRES');

    const prevApp = App.state.appealFingerprints || {};
    const hadPrevApp = Object.keys(prevApp).length > 0;
    const nextApp = {};
    (newStudy.exams || []).forEach(item => {
      const id = item.id || item.mcId || item.rattachementMcId || item.mcLibelleAr;
      if (id == null) return;
      const st = item.recoursAccorde ? 'accepted' : ((item.recoursDemande || item.recoursEtat) ? 'pending' : 'none');
      const key = `ex:${id}`;
      nextApp[key] = st;
      if (hadPrevApp && prevApp[key] && prevApp[key] !== st && st === 'accepted') {
        pushNotif('تم قبول الطعن', `تمت مراجعة نقطة ${item.mcLibelleAr || item.mcLibelleFr || 'مقياس'}`);
      }
    });
    (newStudy.cc || []).forEach(item => {
      const id = item.id || item.mcId || item.rattachementMcId || item.mcLibelleAr;
      if (id == null) return;
      const st = item.recoursAccorde ? 'accepted' : ((item.recoursDemande || item.recoursEtat) ? 'pending' : 'none');
      const key = `cc:${id}`;
      nextApp[key] = st;
      if (hadPrevApp && prevApp[key] && prevApp[key] !== st && st === 'accepted') {
        pushNotif('تم قبول الطعن', `تمت مراجعة نقطة المراقبة: ${item.mcLibelleAr || item.mcLibelleFr || 'مقياس'}`);
      }
    });
    App.state.appealFingerprints = nextApp;

    const prevCh = App.state.changeFingerprints || {};
    const hadPrevCh = Object.keys(prevCh).length > 0;
    const nextCh = { ...prevCh };

    const bilanChanges = [];
    (newStudy.bilans || []).forEach(b => {
      const id = b.id || b.periodeId || b.periodeLibelleAr || b.periodeLibelleFr;
      if (id == null) return;
      const sig = `${b.moyenne ?? b.moyenneSn ?? ''}|${b.creditAcquis ?? b.credit ?? ''}|${b.typeDecisionLibelleAr ?? ''}`;
      const key = `bilan:${id}`;
      nextCh[key] = sig;
      if (hadPrevCh && prevCh[key] !== sig) {
        const lbl = b.periodeLibelleAr || b.periodeLibelleFr || 'سداسي';
        const moy = (b.moyenne ?? b.moyenneSn) != null ? ` • المعدل ${Number(b.moyenne ?? b.moyenneSn).toFixed(2)}` : '';
        bilanChanges.push({ title: 'تحديث كشف النقاط', body: `${lbl}${moy}` });
      }
    });
    if (newStudy.bilanAnnuel && (newStudy.bilanAnnuel.moyenne != null || newStudy.bilanAnnuel.moyenneGenerale != null)) {
      const ann = newStudy.bilanAnnuel;
      const sig = `${ann.moyenne ?? ann.moyenneGenerale ?? ''}|${ann.creditAcquis ?? ann.credit ?? ''}|${ann.typeDecisionLibelleAr ?? ''}`;
      nextCh['bilanAnn'] = sig;
      if (hadPrevCh && prevCh['bilanAnn'] !== sig) {
        const moy = Number(ann.moyenne ?? ann.moyenneGenerale).toFixed(2);
        bilanChanges.push({ title: 'صدور/تحديث الكشف السنوي', body: `المعدل ${moy} • ${ann.typeDecisionLibelleAr || ''}`.trim() });
      }
    }
    emitGroupedChanges(bilanChanges, 'تحديث في كشوف النقاط');

    const examSchedSig = JSON.stringify((newStudy.examSchedule || []).map(ex => [
      ex.mcLibelleAr || ex.mcLibelleFr || ex.libelle || '',
      String(ex.dateExamen || ex.date || '').slice(0, 10),
      String(ex.heureDebut || ex.heure || '').slice(0, 5),
      ex.salle || ex.refLieuDesignation || ''
    ]));
    nextCh['examSched'] = examSchedSig;
    if (hadPrevCh && prevCh['examSched'] !== examSchedSig && (newStudy.examSchedule || []).length) {
      pushNotif('تحديث روزنامة الامتحانات', `تم نشر أو تعديل ${newStudy.examSchedule.length} موعد امتحان`);
    }

    const ttSig = JSON.stringify((newStudy.timetable || []).map(t => [
      t.jourId ?? t.jourLibelleFr ?? '',
      t.plageHoraireHeureDebut || t.heureDebut || '',
      t.matiereAr || t.mcLibelleAr || t.matiere || '',
      t.refLieuDesignation || t.salle || ''
    ]));
    nextCh['tt'] = ttSig;
    if (hadPrevCh && prevCh['tt'] !== ttSig && (newStudy.timetable || []).length) {
      pushNotif('تحديث جدول الحصص', 'طرأ تغيير على توقيت الحصص الرسمي وتم تحديث التذكيرات');
    }

    const absArr = newStudy.absences || [];
    const absSig = String(absArr.length);
    nextCh['absCount'] = absSig;
    if (hadPrevCh && prevCh['absCount'] !== undefined && Number(absSig) > Number(prevCh['absCount'] || 0)) {
      const latestAbs = absArr[absArr.length - 1];
      const modName = latestAbs && (latestAbs.mcLibelleAr || latestAbs.matiere || '');
      pushNotif('تسجيل غياب إداري جديد', modName ? `${modName} (الإجمالي: ${absSig})` : `إجمالي الغيابات المسجلة: ${absSig}`);
    }
    const excArr = newStudy.exclusions || [];
    const excSig = String(excArr.length);
    nextCh['excCount'] = excSig;
    if (hadPrevCh && prevCh['excCount'] !== undefined && Number(excSig) > Number(prevCh['excCount'] || 0)) {
      const latestExc = excArr[excArr.length - 1];
      const modName = latestExc && (latestExc.mcLibelleAr || latestExc.matiere || '');
      pushNotif('تنبيه إقصاء إداري', modName ? `تم تسجيل إقصاء في: ${modName}` : `تم تسجيل حالة إقصاء جديدة (${excSig})`);
    }

    const debtSig = String((newStudy.debts || []).length);
    nextCh['debtCount'] = debtSig;
    if (hadPrevCh && prevCh['debtCount'] !== undefined && prevCh['debtCount'] !== debtSig) {
      pushNotif('تحديث الديون الأكاديمية', `عدد المقاييس: ${debtSig}`);
    }
    if (newStudy.quitus) {
      const qSig = JSON.stringify(['sit_dep', 'sit_bf', 'sit_bc', 'sit_ru', 'sit_brs'].map(k => newStudy.quitus[k] ?? null));
      nextCh['quitus'] = qSig;
      if (hadPrevCh && prevCh['quitus'] !== undefined && prevCh['quitus'] !== qSig) {
        pushNotif('تحديث تبرئة الذمة (Quitus)', 'تم تغيير حالة إحدى مصالح تبرئة الذمة');
      }
    }

    const prof = profile || App.state.profile || null;
    if (prof) {
      const hebSig = buildHebergementSig(prof);
      if (hebSig !== null) {
        nextCh['hebSig'] = hebSig;
        if (hadPrevCh && prevCh['hebSig'] !== undefined && prevCh['hebSig'] !== hebSig) {
          const curH = prof.hebergement || (Array.isArray(prof.hebergements) && prof.hebergements[prof.hebergements.length - 1]) || {};
          const dec = curH.decisionAr || curH.situationAr || curH.etatAr || curH.decision || '';
          pushNotif('تحديث طلب الإيواء الجامعي', dec ? `الحالة الجديدة: ${dec}` : 'طرأ تحديث على وضعية الإيواء والإقامة الجامعية');
        }
      }
      const transSig = buildTransportSig(prof);
      if (transSig !== null) {
        nextCh['transSig'] = transSig;
        if (hadPrevCh && prevCh['transSig'] !== undefined && prevCh['transSig'] !== transSig) {
          const tr = prof.transport || {};
          const dec = tr.decisionAr || tr.etatAr || tr.decision || tr.etat || '';
          pushNotif('تحديث طلب النقل الجامعي', dec ? `الحالة الجديدة: ${dec}` : 'طرأ تحديث على وضعية اشتراك النقل الجامعي');
        }
      }
    }

    App.state.changeFingerprints = nextCh;
  }

  Object.assign(App, {
    getLocalNotifPlugin,
    errToStr,
    ensureNotifPermission,
    fireInstantLocalNotif,
    fireDelayedTestNotif,
    cancelManagedLocalNotifications,
    scheduleLocalReminders,
    collectNotifDiagnostics,
    pushNotif,
    updateNotifDot,
    detectNewGrades
  });
})(window);
