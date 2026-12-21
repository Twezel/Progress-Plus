(function (global) {
  'use strict';

  const App = global.WebetuApp;

  function renderTopbarAvatar() {
    const btn = App.$('btnAccount');
    const photo = App.state.profile && App.state.profile.photoBase64;
    if (App.isSafeImg(photo)) {
      btn.innerHTML = `<img src="${photo}" alt="" />`;
    } else {
      btn.textContent = App.getStudentDisplay().initial;
    }
  }

  function renderHome() {
    const { $, escapeHtml, ICONS, MEALS, getAlgeriaToday, formatDateISO, addDays } = App;

    // 1. Next Class
    const nextClass = App.getNextClassInfo();
    $('homeNextClass').innerHTML = nextClass
      ? `<div class="hero-row">
          <div>
            <span class="hero-badge">${escapeHtml(nextClass.dayLabel)}${nextClass.type ? ` • ${escapeHtml(nextClass.type)}` : ''}</span>
            <div class="hero-title">${escapeHtml(nextClass.title)}</div>
            <div class="hero-sub">${escapeHtml(nextClass.room || 'جدول الحصص')}</div>
          </div>
          <div class="time-pill">${escapeHtml(nextClass.start)}</div>
        </div>`
      : `<div class="hero-row">
          <div>
            <span class="hero-badge">التوقيت</span>
            <div class="hero-title">لا توجد حصص مسجلة</div>
            <div class="hero-sub">اضغط لإضافة حصصك</div>
          </div>
          <div class="time-pill">${ICONS.plus}</div>
        </div>`;

    // 2. Next Saved Bus
    const nextBus = App.getNextSavedBus();
    if (nextBus) {
      const diff = nextBus.dep.diffMin;
      const pct = nextBus.dep.tomorrow ? 10 : Math.max(8, Math.min(100, Math.round((1 - Math.min(diff, 60) / 60) * 100)));
      const etaText = nextBus.dep.tomorrow
        ? 'أول رحلة غداً'
        : (diff === 0 ? 'الانطلاق الآن' : (diff < 60 ? `متبقي ${diff} د` : `بعد ${Math.floor(diff / 60)} سا ${diff % 60} د`));
      const routeStop = (nextBus.bus.stops && nextBus.bus.stops.length) ? nextBus.bus.stops[0] : 'المحطة الرئيسية';
      $('homeNextBus').innerHTML = `
        <div class="bus-hero-card">
          <div class="bus-hero-top">
            <div style="min-width:0;flex:1">
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:5px">
                <span class="bus-live-pill"><span class="bus-pulse"></span><span>${escapeHtml(nextBus.bus.code || 'BUS')}</span></span>
                <span class="xs muted">${escapeHtml(routeStop)}</span>
              </div>
              <div class="hero-title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(nextBus.bus.name)}</div>
            </div>
            <div class="time-pill" style="color:var(--blue)">${escapeHtml(nextBus.dep.time)}</div>
          </div>
          <div class="bus-progress-track">
            <div class="bus-progress-fill" style="width:${pct}%"></div>
          </div>
          <div class="bus-hero-foot">
            <span class="bus-eta-strong">${escapeHtml(etaText)}</span>
            <span>الرحلة القادمة</span>
          </div>
        </div>`;
    } else {
      $('homeNextBus').innerHTML = `<div class="hero-row">
          <div>
            <span class="hero-badge blue">النقل الجامعي</span>
            <div class="hero-title">احفظ خطك المفضل</div>
            <div class="hero-sub">ليظهر شريط العد التنازلي للحافلة هنا</div>
          </div>
          <div class="time-pill">${ICONS.starFilled}</div>
        </div>`;
    }

    // 3. GPA Bento Ring
    const gpa = App.getLatestGpa();
    const radius = 29;
    const circ = 2 * Math.PI * radius;
    const pct = gpa ? Math.max(0, Math.min(1, gpa.val / 20)) : 0;
    const dashOff = circ * (1 - pct);
    $('homeGpaCard').innerHTML = `
      <div class="gpa-ring-wrap">
        <svg viewBox="0 0 72 72">
          <circle class="gpa-ring-bg" cx="36" cy="36" r="${radius}"/>
          <circle class="gpa-ring-fg" cx="36" cy="36" r="${radius}" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOff.toFixed(1)}"/>
        </svg>
        <div class="gpa-val">${gpa ? gpa.val.toFixed(2) : '—'}</div>
      </div>
      <div class="xs muted">${escapeHtml(gpa ? gpa.label : 'المعدل')}</div>
    `;

    // 4. Meals Count Bento
    const todayISO = formatDateISO(getAlgeriaToday());
    const upcoming = (App.state.reservations || []).filter(r => String(r.date_reserve || '').slice(0, 10) >= todayISO);
    const uniqueDays = new Set(upcoming.map(r => String(r.date_reserve || '').slice(0, 10))).size;
    $('homeMealsStat').innerHTML = `
      <div class="gpa-ring-wrap" style="background:var(--accent-soft);border-radius:50%;color:var(--accent)">
        <div style="font-size:24px;font-weight:900">${uniqueDays}</div>
      </div>
      <div class="xs muted">${App.state.autoMeals.enabled ? 'تلقائي مفعّل' : 'أيام محجوزة'}</div>
    `;

    // 5. Tomorrow Meals Strip
    const tomorrowISO = formatDateISO(addDays(getAlgeriaToday(), 1));
    $('homeTomorrowDate').textContent = tomorrowISO;
    const tomList = (App.state.reservations || []).filter(r => String(r.date_reserve || '').slice(0, 10) === tomorrowISO);
    $('homeTomorrowMeals').innerHTML = MEALS.map(m => {
      const found = tomList.find(r => App.getReservationMealId(r) === m.id);
      const depot = found ? App.getReservationDepotName(found) : 'غير محجوز';
      return `<div class="meal-chip ${found ? 'booked' : ''}">
        <div class="m-name">${m.short}</div>
        <div class="m-st">${escapeHtml(depot)}</div>
      </div>`;
    }).join('');
  }

  Object.assign(App, { renderTopbarAvatar, renderHome });
})(window);
