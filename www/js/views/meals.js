(function (global) {
  'use strict';

  const App = global.WebetuApp;

  function renderMeals() {
    const { $, escapeHtml, ICONS, DAYS_AR, DAYS_SHORT, MEALS, getAlgeriaToday, formatDateISO, addDays, ui, state } = App;
    document.querySelectorAll('[data-meal-mode]').forEach(b => b.classList.toggle('active', b.dataset.mealMode === ui.mealMode));
    $('meals-manual').classList.toggle('hidden', ui.mealMode !== 'manual');
    $('meals-auto').classList.toggle('hidden', ui.mealMode !== 'auto');

    const depots = state.depots || [];
    const defDepot = App.getDefaultDepotId();
    const depotOptions = (selectedId) => {
      if (!depots.length) return `<option value="">${ui.depotsLoading ? 'جاري تحميل المطاعم...' : 'لا توجد مطاعم متاحة — اضغط تحديث'}</option>`;
      const selStr = String(selectedId || defDepot);
      return depots.map(d => {
        const id = App.getDepotIdVal(d);
        const name = App.formatDepotLabel(d, id);
        return `<option value="${escapeHtml(id)}" ${id === selStr ? 'selected' : ''}>${escapeHtml(name)}</option>`;
      }).join('');
    };

    const banner = $('depotsStatusBanner');
    if (banner) {
      if (ui.depotsLoading) {
        banner.className = 'row-item';
        banner.innerHTML = `<span class="xs muted">جاري جلب قائمة المطاعم المتاحة (الإقامة والجامعة)...</span>`;
      } else if (!depots.length) {
        banner.className = 'row-item';
        banner.style.background = 'var(--amber-soft)';
        banner.innerHTML = `<span class="xs" style="color:var(--amber)">${escapeHtml(ui.depotsError || 'لم يتم تحميل أماكن الإطعام بعد — اضغط على «تحديث المطاعم»')}</span>`;
      } else {
        banner.className = 'hidden';
        banner.style.background = '';
        banner.innerHTML = '';
      }
    }

    if (ui.mealMode === 'manual') {
      const today = getAlgeriaToday();
      const selectedDays = Array.isArray(ui.manualDays) && ui.manualDays.length ? ui.manualDays : [1];
      $('manualDayPills').innerHTML = [1, 2, 3].map(off => {
        const d = addDays(today, off);
        const isSel = selectedDays.includes(off);
        return `<button type="button" class="day-pill ${isSel ? 'active' : ''}" data-manual-off="${off}">
          <span class="dp-day">${off === 1 ? 'غداً' : DAYS_AR[d.getDay()]}</span>
          <span class="dp-date">${formatDateISO(d).slice(5)}</span>
        </button>`;
      }).join('');

      $('manualSlots').innerHTML = MEALS.map(m => {
        const slot = ui.manualSelection[m.id] || { enabled: false, depotId: defDepot };
        return `<div class="meal-slot-row">
          <div class="meal-slot-top">
            <span class="bold sm">${m.name}</span>
            <label class="switch">
              <input type="checkbox" data-manual-toggle="${m.id}" ${slot.enabled ? 'checked' : ''} />
              <span class="switch-track"></span>
            </label>
          </div>
          ${slot.enabled ? `<select class="select" data-manual-depot="${m.id}">${depotOptions(slot.depotId)}</select>` : ''}
        </div>`;
      }).join('');
    } else {
      const safeBatch = Math.min(3, Math.max(1, Number(state.autoMeals.batchDays || 3)));
      const safeThresh = Math.min(2, Math.max(0, Number(state.autoMeals.renewThreshold ?? 0)));
      state.autoMeals.batchDays = safeBatch;
      state.autoMeals.renewThreshold = safeThresh;

      $('autoMealToggle').checked = Boolean(state.autoMeals.enabled);
      $('autoBatchDays').value = String(safeBatch);
      $('autoRenewThreshold').value = String(safeThresh);

      const schedBox = $('autoScheduleInfo');
      if (schedBox) {
        if (state.autoMeals.enabled && state.session && state.session.uuid && typeof App.getAutoMealScheduleSlots === 'function') {
          const slots = App.getAutoMealScheduleSlots(state.session.uuid);
          schedBox.className = 'row-item';
          schedBox.style.background = 'var(--accent-soft)';
          schedBox.innerHTML = `
            <span class="xs bold" style="color:var(--accent)">موعد حجزك التدريجي المخصّص: الساعة <span class="ltr">${escapeHtml(slots.autoBookTime)}</span> (خلال اليوم الأخير)</span>
            <span class="xs muted">سيصلك تنبيه منع التبذير قبل الحجز بـ 15 دقيقة (الساعة <span class="ltr">${escapeHtml(slots.antiWasteTime)}</span>) لتتمكن من إيقافه عند الحاجة.</span>
          `;
        } else {
          schedBox.className = 'row-item hidden';
          schedBox.style.background = '';
          schedBox.innerHTML = '';
        }
      }

      $('autoWeekStrip').innerHTML = DAYS_SHORT.map((lbl, idx) => {
        const dp = state.autoMeals.plan[idx] || {};
        const dots = MEALS.filter(m => dp[m.id] && dp[m.id].enabled).map(() => '<span class="week-dot"></span>').join('');
        return `<button type="button" class="week-day ${ui.autoEditDay === idx ? 'active' : ''}" data-auto-day="${idx}">
          <span>${lbl}</span>
          <div class="week-dots">${dots}</div>
        </button>`;
      }).join('');

      const dayPlan = state.autoMeals.plan[ui.autoEditDay] || {};
      $('autoDaySlots').innerHTML = MEALS.map(m => {
        const slot = dayPlan[m.id] || { enabled: false, depotId: defDepot };
        return `<div class="meal-slot-row">
          <div class="meal-slot-top">
            <span class="bold sm">${m.name}</span>
            <label class="switch">
              <input type="checkbox" data-auto-toggle="${m.id}" ${slot.enabled ? 'checked' : ''} />
              <span class="switch-track"></span>
            </label>
          </div>
          ${slot.enabled ? `<select class="select" data-auto-depot="${m.id}">${depotOptions(slot.depotId)}</select>` : ''}
        </div>`;
      }).join('');
    }

    const todayISO = formatDateISO(getAlgeriaToday());
    const upcoming = (state.reservations || [])
      .filter(r => String(r.date_reserve || r.date || '').slice(0, 10) >= todayISO)
      .sort((a, b) => String(a.date_reserve || a.date || '').localeCompare(String(b.date_reserve || b.date || '')) || App.getReservationMealId(a) - App.getReservationMealId(b));

    $('reservationsCount').textContent = String(upcoming.length);
    if (!upcoming.length) {
      $('reservationsList').innerHTML = `<div class="empty-state">لا توجد حجوزات قادمة</div>`;
      return;
    }

    const byDate = {};
    upcoming.forEach(r => {
      const dt = String(r.date_reserve || r.date || '').slice(0, 10);
      if (!byDate[dt]) byDate[dt] = [];
      byDate[dt].push(r);
    });

    $('reservationsList').innerHTML = Object.entries(byDate).map(([dt, list]) => `
      <div class="stack" style="gap:6px">
        <div class="xs muted ltr" style="text-align:right;margin-top:4px">${escapeHtml(dt)}</div>
        ${list.map(r => {
          const mId = App.getReservationMealId(r);
          const meal = MEALS.find(m => m.id === mId);
          const mealName = r.mealtype_ar || (meal ? meal.name : 'وجبة');
          const mealShort = meal ? meal.short : mealName;
          const depot = App.getReservationDepotName(r);
          const canDel = r.candelete !== false;
          return `<div class="row-item">
            <div style="min-width:0;flex:1">
              <div class="bold sm">${escapeHtml(mealName)}</div>
              <div class="xs muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(depot)}</div>
            </div>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn btn-soft btn-xs" data-action="show-meal-qr" data-id="${escapeHtml(r.id)}" data-label="${escapeHtml(mealShort + ' • ' + dt)}">${ICONS.qr}</button>
              ${canDel ? `<button type="button" class="btn btn-danger-soft btn-xs" data-action="cancel-meal" data-id="${escapeHtml(r.id)}">إلغاء</button>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>
    `).join('');
  }

  async function ensureOnouSession(forceRefresh = false) {
    const { state, api } = App;
    if (!state.session || !state.profile) throw new Error('يرجى تسجيل الدخول');
    if (!forceRefresh && state.session.onouToken) return state.session.onouToken;
    const tok = await api.loginOnou(state.session.uuid, state.profile.wilaya, state.profile.residence, state.session.token);
    state.session.onouToken = tok;
    App.saveState();
    return tok;
  }

  async function withOnouRetry(taskFn) {
    let tok = await ensureOnouSession(false);
    try {
      return await taskFn(tok);
    } catch (err) {
      if (err && (err.status === 401 || err.status === 403) && App.state.session) {
        App.state.session.onouToken = null;
        tok = await ensureOnouSession(true);
        return await taskFn(tok);
      }
      throw err;
    }
  }

  const DEPOTS_TTL_MS = 24 * 60 * 60 * 1000;
  const MEALS_MANUAL_COOLDOWN_MS = 20 * 1000;
  let lastMealsSyncAt = 0;

  async function syncMealsData({ silent = true, forceDepots = false } = {}) {
    const { state, ui, api, showToast } = App;
    if (!state.session || !state.profile) return;
    if (ui.depotsLoading) return;
    if (!silent && lastMealsSyncAt && (Date.now() - lastMealsSyncAt) < MEALS_MANUAL_COOLDOWN_MS) {
      showToast('تم تحديث المطاعم للتو، انتظر بضع ثوانٍ', '');
      return;
    }
    if (silent && api.isServerCoolingDown && api.isServerCoolingDown()) return;

    const wilaya = state.profile.wilaya;
    const residence = state.profile.residence ?? null;
    if (wilaya == null && residence == null) {
      ui.depotsError = 'تعذّر تحديد ولاية التسجيل لجلب المطاعم';
      if (!silent) showToast(ui.depotsError, 'danger');
      if (ui.activeTab === 'meals') renderMeals();
      return;
    }

    if (!state.syncMeta) state.syncMeta = { profileAt: 0, slowStudyAt: 0, depotsAt: 0, lastSyncAt: 0 };
    const needDepots = forceDepots
      || !Array.isArray(state.depots)
      || !state.depots.length
      || (Date.now() - Number(state.syncMeta.depotsAt || 0)) >= DEPOTS_TTL_MS;

    ui.depotsLoading = true;
    ui.depotsError = '';
    if (ui.activeTab === 'meals') renderMeals();

    try {
      let onouToken = state.session.onouToken || null;
      try {
        onouToken = await ensureOnouSession(false);
      } catch (_) {}

      const tasks = [
        needDepots
          ? api.fetchDepots(state.session.uuid, wilaya, residence, state.session.token, onouToken)
          : Promise.resolve(state.depots),
        api.fetchReservations(state.session.uuid, wilaya, residence, state.session.token, onouToken)
      ];
      const [depRes, resRes] = await Promise.allSettled(tasks);

      if (needDepots) {
        if (depRes.status === 'fulfilled' && Array.isArray(depRes.value)) {
          state.depots = depRes.value;
          if (depRes.value.length) state.syncMeta.depotsAt = Date.now();
          else ui.depotsError = 'لم ترجع خدمة ONOU مطاعم متاحة حالياً لولايتك';
        } else if (depRes.status === 'rejected') {
          ui.depotsError = (depRes.reason && depRes.reason.message) || 'تعذّر جلب قائمة المطاعم من خادم ONOU';
          if (!silent) showToast(ui.depotsError, 'danger');
        }
      }

      if (resRes.status === 'fulfilled' && Array.isArray(resRes.value)) {
        state.reservations = resRes.value;
      }

      lastMealsSyncAt = Date.now();
      App.saveState();
      if (!silent && state.depots.length) {
        showToast(`تم تحديث الإطعام (${state.depots.length} مطعم)`, 'ok');
      }
    } finally {
      ui.depotsLoading = false;
      App.renderActiveView();
    }
  }

  async function runAutoBooking(silent = false) {
    const { state, api, MEALS, getAlgeriaToday, formatDateISO, addDays, showToast } = App;
    if (!state.session || !state.profile || (state.profile.wilaya == null && state.profile.residence == null)) {
      if (!silent) showToast('خدمة الإطعام غير متاحة لهذا الحساب', 'danger');
      return;
    }
    if (!state.depots.length) {
      await syncMealsData({ silent: true });
    }
    const defDepot = App.getDefaultDepotId();
    if (!defDepot) {
      if (!silent) showToast('لا توجد مطاعم متاحة للحجز حالياً', 'danger');
      return;
    }

    const today = getAlgeriaToday();
    const todayISO = formatDateISO(today);
    const existingKeys = new Set(
      (state.reservations || []).map(r => `${String(r.date_reserve || r.date || '').slice(0, 10)}_${App.getReservationMealId(r)}`)
    );

    if (silent) {
      const futureDays = new Set(
        (state.reservations || [])
          .map(r => String(r.date_reserve || r.date || '').slice(0, 10))
          .filter(d => d > todayISO)
      ).size;
      if (futureDays > Number(state.autoMeals.renewThreshold ?? 0)) return;
      if (state.autoMeals.lastAutoDate === todayISO) return;

      // Respect staggered personal booking time (10:30 - 22:00) so:
      // 1) Users never hammer ONOU at the exact same minute.
      // 2) Opening the app after the 08:00-10:00 anti-waste alert won't prematurely book before they turn it off!
      if (typeof App.getAutoMealScheduleSlots === 'function' && typeof App.getAlgeriaNowMinutes === 'function') {
        const slots = App.getAutoMealScheduleSlots(state.session.uuid);
        if (App.getAlgeriaNowMinutes() < slots.autoBookMin) return;
      }
    }

    const batchDays = Math.min(3, Math.max(1, Number(state.autoMeals.batchDays || 3)));
    const groups = new Map();

    for (let off = 1; off <= batchDays; off++) {
      const d = addDays(today, off);
      const iso = formatDateISO(d);
      const dayPlan = state.autoMeals.plan[d.getDay()] || {};
      for (const m of MEALS) {
        const slot = dayPlan[m.id];
        if (!slot || !slot.enabled) continue;
        if (existingKeys.has(`${iso}_${m.id}`)) continue;
        const dep = slot.depotId || defDepot;
        if (!dep) continue;
        const gk = `${m.id}_${dep}`;
        if (!groups.has(gk)) groups.set(gk, { menuType: m.id, depotId: dep, dates: [] });
        groups.get(gk).dates.push(iso);
      }
    }

    if (!groups.size) {
      if (!silent) showToast('جميع الوجبات للأيام الـ 3 القادمة محجوزة مسبقاً', 'ok');
      return;
    }

    try {
      let bookedCount = 0;
      for (const grp of groups.values()) {
        await withOnouRetry(onouToken => api.reserveMealBatch({
          onouToken,
          uuid: state.session.uuid,
          wilaya: state.profile.wilaya,
          residence: state.profile.residence ?? null,
          progresToken: state.session.token,
          dates: grp.dates.slice(0, 3),
          menuType: grp.menuType,
          depotId: grp.depotId
        }));
        bookedCount += Math.min(3, grp.dates.length);
      }
      state.autoMeals.lastAutoDate = todayISO;
      const resList = await api.fetchReservations(
        state.session.uuid, state.profile.wilaya, state.profile.residence ?? null, state.session.token, state.session.onouToken
      );
      state.reservations = resList;
      App.saveState();
      if (typeof App.syncNativeBackgroundConfig === 'function') App.syncNativeBackgroundConfig();
      if (typeof App.scheduleLocalReminders === 'function') App.scheduleLocalReminders();
      App.renderActiveView();
      if (bookedCount > 0) {
        App.pushNotif('حجز الوجبات التلقائي', `تم حجز ${bookedCount} وجبة بنجاح`);
        if (!silent) showToast(`تم حجز ${bookedCount} وجبة`, 'ok');
      }
    } catch (err) {
      if (!silent) showToast(err.message || 'تعذّر حجز الوجبات', 'danger');
    }
  }

  Object.assign(App, {
    renderMeals,
    ensureOnouSession,
    withOnouRetry,
    syncMealsData,
    runAutoBooking
  });
})(window);
