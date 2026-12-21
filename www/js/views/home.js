(function (global) {
  'use strict';

  const App = global.WebetuApp;

  const MONTHS_AR = [
    'جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان',
    'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];

  const HOME_ICONS = {
    card: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
    meal: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
    calc: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="8.01" y2="11"/><line x1="12" y1="11" x2="12.01" y2="11"/><line x1="16" y1="11" x2="16.01" y2="11"/><line x1="8" y1="15" x2="8.01" y2="15"/><line x1="12" y1="15" x2="12.01" y2="15"/><line x1="16" y1="15" x2="16.01" y2="15"/></svg>',
    grades: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    breakfast: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>',
    lunch: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
    dinner: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    clock: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    pin: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    check: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
  };

  function getGreeting(hour) {
    if (hour >= 5 && hour < 12) return 'صباح الخير';
    if (hour >= 12 && hour < 18) return 'مساء الخير';
    return 'طاب مساؤك';
  }

  function formatClassCountdown(nextClass, now) {
    if (!nextClass) return '';
    const startMin = App.parseMinutes(nextClass.start);
    const endMin = App.parseMinutes(nextClass.end);
    if (nextClass.dayOffset !== 0 || startMin === null) return nextClass.dayLabel;

    const curMin = now.getHours() * 60 + now.getMinutes();
    if (endMin !== null && curMin >= startMin && curMin < endMin) {
      return 'جارية الآن';
    }
    const diff = startMin - curMin;
    if (diff <= 0) return 'الآن';
    if (diff < 60) return `بعد ${diff} دقيقة`;
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    return m ? `بعد ${h} سا ${m} د` : `بعد ${h} ساعة`;
  }

  function renderTopbarAvatar() {
    const btn = App.$('btnAccount');
    const photo = App.state.profile && App.state.profile.photoBase64;
    if (App.isSafeImg(photo)) {
      btn.innerHTML = `<img src="${photo}" alt="" />`;
    } else {
      btn.textContent = App.getStudentDisplay().initial;
    }
  }

  function animateSvgRings(container) {
    if (!container) return;
    const rings = container.querySelectorAll('[data-ring-target]');
    if (!rings.length) return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        rings.forEach(el => {
          el.style.strokeDashoffset = el.dataset.ringTarget;
        });
      });
    });
  }

  function renderHome() {
    const { $, escapeHtml, ICONS, MEALS, DAYS_AR, getAlgeriaToday, formatDateISO, addDays } = App;
    const now = getAlgeriaToday();
    const info = App.getStudentDisplay();
    const todayClasses = App.getAllClassesForDay(now.getDay());
    const dateReadable = `${DAYS_AR[now.getDay()]}، ${now.getDate()} ${MONTHS_AR[now.getMonth()]}`;

    // 0. Personal Greeting Hero + Quick Actions
    const heroEl = $('homeHero');
    if (heroEl) {
      const subtitleParts = [dateReadable, info.niveau || info.filiere].filter(v => v && v !== '—');
      heroEl.innerHTML = `
        <div class="home-hero-top">
          <div class="home-hero-copy">
            <div class="home-greeting-kicker">${escapeHtml(getGreeting(now.getHours()))}</div>
            <h1 class="home-greeting-name">${escapeHtml(info.first)}</h1>
            <div class="home-greeting-meta">${escapeHtml(subtitleParts.join(' • '))}</div>
          </div>
          <div class="home-year-chip ltr">${escapeHtml(info.year)}</div>
        </div>
        <div class="quick-actions-grid">
          <button type="button" class="quick-action-btn" data-nav="cards">
            <span class="qa-icon qa-accent">${HOME_ICONS.card}</span>
            <span class="qa-label">بطاقاتي</span>
          </button>
          <button type="button" class="quick-action-btn" data-nav="meals">
            <span class="qa-icon qa-amber">${HOME_ICONS.meal}</span>
            <span class="qa-label">الإطعام</span>
          </button>
          <button type="button" class="quick-action-btn" data-action="open-gpa-calc">
            <span class="qa-icon qa-blue">${HOME_ICONS.calc}</span>
            <span class="qa-label">المحاكي</span>
          </button>
          <button type="button" class="quick-action-btn" data-nav="study" data-study-sub="grades">
            <span class="qa-icon qa-rose">${HOME_ICONS.grades}</span>
            <span class="qa-label">النقاط</span>
          </button>
        </div>
      `;
    }

    // 1. Featured Next Class Card
    const nextClass = App.getNextClassInfo();
    if (nextClass) {
      const countdown = formatClassCountdown(nextClass, now);
      const isLiveNow = countdown === 'جارية الآن' || countdown === 'الآن';
      const remainingToday = todayClasses.filter(c => {
        const sm = App.parseMinutes(c.start);
        return sm !== null && sm >= (now.getHours() * 60 + now.getMinutes());
      }).length;
      const timeRange = nextClass.end ? `${nextClass.start} — ${nextClass.end}` : nextClass.start;

      $('homeNextClass').innerHTML = `
        <div class="featured-head">
          <span class="hero-badge ${isLiveNow ? 'is-live' : ''}">
            ${isLiveNow ? '<span class="live-dot"></span>' : HOME_ICONS.clock}
            <span>${escapeHtml(countdown)}</span>
          </span>
          ${nextClass.type ? `<span class="tag">${escapeHtml(nextClass.type)}</span>` : ''}
        </div>
        <div class="featured-body">
          <div style="min-width:0;flex:1">
            <div class="featured-title">${escapeHtml(nextClass.title)}</div>
            <div class="featured-meta">
              <span class="meta-chip">${HOME_ICONS.pin}<span>${escapeHtml(nextClass.room || 'جدول الحصص')}</span></span>
              ${remainingToday > 1 ? `<span class="meta-sep">•</span><span>المتبقي اليوم: ${remainingToday} حصص</span>` : ''}
            </div>
          </div>
          <div class="time-pill time-pill-lg ltr">${escapeHtml(nextClass.start)}</div>
        </div>
        ${nextClass.end ? `<div class="featured-foot"><span>التوقيت الكامل</span><span class="ltr num">${escapeHtml(timeRange)}</span></div>` : ''}
      `;
    } else {
      $('homeNextClass').innerHTML = `
        <div class="hero-row">
          <div>
            <span class="hero-badge">${HOME_ICONS.clock}<span>التوقيت</span></span>
            <div class="hero-title">لا توجد حصص مسجلة بعد</div>
            <div class="hero-sub">اضغط لإضافة حصصك وتفعيل التذكير قبل 15 دقيقة</div>
          </div>
          <div class="time-pill">${ICONS.plus}</div>
        </div>`;
    }

    // 2. Next Saved Bus Card
    const nextBus = App.getNextSavedBus();
    if (nextBus) {
      const diff = nextBus.dep.diffMin;
      const pct = nextBus.dep.tomorrow ? 10 : Math.max(10, Math.min(100, Math.round((1 - Math.min(diff, 60) / 60) * 100)));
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
                <span class="xs muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(routeStop)}</span>
              </div>
              <div class="hero-title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(nextBus.bus.name)}</div>
            </div>
            <div class="time-pill bus-time-pill ltr num">${escapeHtml(nextBus.dep.time)}</div>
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
      $('homeNextBus').innerHTML = `
        <div class="hero-row">
          <div>
            <span class="hero-badge blue">النقل الجامعي</span>
            <div class="hero-title">احفظ خط الحافلة المفضل</div>
            <div class="hero-sub">ليظهر العد التنازلي والتذكير قبل الانطلاق هنا</div>
          </div>
          <div class="time-pill bus-time-pill">${ICONS.starFilled}</div>
        </div>`;
    }

    // 3. GPA Metric Ring Card
    const gpa = App.getLatestGpa();
    const radius = 31;
    const circ = 2 * Math.PI * radius;
    const gpaPct = gpa ? Math.max(0, Math.min(1, gpa.val / 20)) : 0;
    const gpaDashOff = circ * (1 - gpaPct);
    const gpaStatus = !gpa ? 'بانتظار النتائج' : (gpa.val >= 10 ? 'ناجح' : 'استدراك');
    const gpaStatusCls = !gpa ? '' : (gpa.val >= 10 ? 'tag-ok' : 'tag-danger');

    $('homeGpaCard').innerHTML = `
      <div class="gpa-ring-wrap">
        <svg viewBox="0 0 76 76">
          <circle class="gpa-ring-bg" cx="38" cy="38" r="${radius}"/>
          <circle class="gpa-ring-fg" cx="38" cy="38" r="${radius}"
            stroke-dasharray="${circ.toFixed(1)}"
            stroke-dashoffset="${circ.toFixed(1)}"
            data-ring-target="${gpaDashOff.toFixed(1)}"/>
        </svg>
        <div class="gpa-val num">${gpa ? gpa.val.toFixed(2) : '—'}</div>
      </div>
      <div class="metric-title">${escapeHtml(gpa ? gpa.label : 'المعدل الفصلي')}</div>
      <span class="tag ${gpaStatusCls}">${gpaStatus}</span>
    `;

    // 4. Meals Metric Ring Card (Balanced visual twin to GPA ring)
    const todayISO = formatDateISO(now);
    const upcoming = (App.state.reservations || []).filter(r => String(r.date_reserve || '').slice(0, 10) >= todayISO);
    const uniqueDays = Math.min(3, new Set(upcoming.map(r => String(r.date_reserve || '').slice(0, 10))).size);
    const mealsPct = uniqueDays / 3;
    const mealsDashOff = circ * (1 - mealsPct);

    $('homeMealsStat').innerHTML = `
      <div class="gpa-ring-wrap">
        <svg viewBox="0 0 76 76">
          <circle class="gpa-ring-bg" cx="38" cy="38" r="${radius}"/>
          <circle class="gpa-ring-fg meals-ring-fg" cx="38" cy="38" r="${radius}"
            stroke-dasharray="${circ.toFixed(1)}"
            stroke-dashoffset="${circ.toFixed(1)}"
            data-ring-target="${mealsDashOff.toFixed(1)}"/>
        </svg>
        <div class="gpa-val num">${uniqueDays}<span class="metric-denom">/3</span></div>
      </div>
      <div class="metric-title">أيام الإطعام</div>
      <span class="tag ${App.state.autoMeals.enabled ? 'tag-ok' : ''}">${App.state.autoMeals.enabled ? 'تلقائي مفعّل' : 'حجز يدوي'}</span>
    `;

    // 5. Tomorrow Meals Strip
    const tomorrow = addDays(now, 1);
    const tomorrowISO = formatDateISO(tomorrow);
    $('homeTomorrowDate').textContent = `${DAYS_AR[tomorrow.getDay()]} • ${tomorrowISO}`;
    const tomList = (App.state.reservations || []).filter(r => String(r.date_reserve || '').slice(0, 10) === tomorrowISO);
    const mealIcons = { 1: HOME_ICONS.breakfast, 2: HOME_ICONS.lunch, 3: HOME_ICONS.dinner };

    $('homeTomorrowMeals').innerHTML = MEALS.map(m => {
      const found = tomList.find(r => App.getReservationMealId(r) === m.id);
      const depot = found ? App.getReservationDepotName(found) : 'غير محجوز';
      return `<div class="meal-chip ${found ? 'booked' : ''}" data-nav="meals">
        <div class="meal-chip-icon">${found ? HOME_ICONS.check : mealIcons[m.id]}</div>
        <div class="m-name">${m.short}</div>
        <div class="m-st">${escapeHtml(depot)}</div>
      </div>`;
    }).join('');

    animateSvgRings($('view-home'));
  }

  Object.assign(App, { renderTopbarAvatar, renderHome });
})(window);
