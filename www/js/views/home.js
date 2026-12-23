(function (global) {
  'use strict';

  const App = global.WebetuApp;

  const MONTHS_AR = [
    'جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان',
    'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];

  const HOME_ICONS = {
    card: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
    meal: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
    calc: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="8.01" y2="11"/><line x1="12" y1="11" x2="12.01" y2="11"/><line x1="16" y1="11" x2="16.01" y2="11"/><line x1="8" y1="15" x2="8.01" y2="15"/><line x1="12" y1="15" x2="12.01" y2="15"/><line x1="16" y1="15" x2="16.01" y2="15"/></svg>',
    grades: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    bourse: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="15" x2="15" y2="15"/><line x1="9" y1="11" x2="13" y2="11"/></svg>',
    book: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
    bus: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6v6"/><path d="M16 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/></svg>',
    clock: '<svg class="svg-ico xs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>',
    pin: '<svg class="svg-ico xs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>'
  };

  const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);
  const pick = (a, b) => (global.I18n ? global.I18n.pick(a, b) : (a || b || ''));

  function getGreeting(hour) {
    if (hour >= 5 && hour < 12) return T('صباح الخير!');
    if (hour >= 12 && hour < 18) return T('مساء الخير!');
    return T('طاب مساؤك!');
  }

  function formatClassCountdown(nextClass, now) {
    if (!nextClass) return '';
    const startMin = App.parseMinutes(nextClass.start);
    const endMin = App.parseMinutes(nextClass.end);
    if (nextClass.dayOffset !== 0 || startMin === null) return nextClass.dayLabel;

    const curMin = now.getHours() * 60 + now.getMinutes();
    if (endMin !== null && curMin >= startMin && curMin < endMin) return T('جارية الآن');
    const diff = startMin - curMin;
    if (diff <= 0) return T('الآن');
    if (diff < 60) return T('بعد {m} د', { m: diff });
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    return m ? T('بعد {h} سا {m} د', { h, m }) : T('بعد {h} سا', { h });
  }

  function computeTodayProgress(now) {
    const todayClasses = App.getAllClassesForDay(now.getDay());
    const total = todayClasses.length;
    if (!total) {
      const examsCount = (App.state.study && Array.isArray(App.state.study.exams)) ? App.state.study.exams.length : 0;
      const ccCount = (App.state.study && Array.isArray(App.state.study.cc)) ? App.state.study.cc.length : 0;
      const graded = examsCount + ccCount;
      return {
        mode: 'free',
        title: graded > 0 ? T('متابعة النقاط والمعدل') : T('يومك الدراسي جاهز'),
        sub: graded > 0 ? T('{n} نقطة منشورة في PROGRES حالياً', { n: graded }) : T('لا توجد حصص مجدولة اليوم — يوم مثالي للمراجعة'),
        pct: graded > 0 ? Math.min(100, Math.max(25, graded * 10)) : 100,
        ctaLabel: graded > 0 ? T('عرض النقاط') : T('إضافة حصص'),
        ctaNav: 'study',
        ctaSub: graded > 0 ? 'grades' : 'timetable'
      };
    }

    const curMin = now.getHours() * 60 + now.getMinutes();
    let done = 0;
    let activeNow = null;
    todayClasses.forEach(c => {
      const s = App.parseMinutes(c.start);
      const e = App.parseMinutes(c.end) ?? (s !== null ? s + 90 : null);
      if (e !== null && curMin >= e) done += 1;
      else if (s !== null && e !== null && curMin >= s && curMin < e) activeNow = c;
    });

    const pct = Math.max(8, Math.min(100, Math.round(((done + (activeNow ? 0.5 : 0)) / total) * 100)));
    return {
      mode: 'classes',
      title: activeNow ? activeNow.title : (done >= total ? T('أنهيت حصص اليوم!') : T('تركيز اليوم الدراسي')),
      sub: activeNow
        ? T('الحصة جارية الآن • أتممت {done} من {total} حصص', { done, total })
        : T('أتممت {done} من {total} حصص اليوم', { done, total }),
      pct,
      ctaLabel: T('عرض التوقيت'),
      ctaNav: 'study',
      ctaSub: 'timetable'
    };
  }

  function buildProgressRingSvg(pct, label, colorClass = '') {
    const r = 19;
    const circ = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const dashOff = circ * (1 - clamped / 100);
    return `<div class="plan-ring">
      <svg viewBox="0 0 46 46" aria-hidden="true">
        <circle class="plan-ring-bg" cx="23" cy="23" r="${r}"/>
        <circle class="plan-ring-fg ${colorClass}" cx="23" cy="23" r="${r}"
          stroke-dasharray="${circ.toFixed(1)}"
          stroke-dashoffset="${circ.toFixed(1)}"
          data-ring-target="${dashOff.toFixed(1)}"/>
      </svg>
      <span class="plan-ring-txt ltr num">${label}</span>
    </div>`;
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
    const bars = container.querySelectorAll('[data-bar-target]');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        rings.forEach(el => { el.style.strokeDashoffset = el.dataset.ringTarget; });
        bars.forEach(el => { el.style.width = el.dataset.barTarget; });
      });
    });
  }

  function renderHome() {
    const { $, escapeHtml, isSafeImg, DAYS_AR, getAlgeriaToday, formatDateISO } = App;
    const now = getAlgeriaToday();
    const info = App.getStudentDisplay();
    const photo = App.state.profile && App.state.profile.photoBase64;
    const dayStr = global.I18n ? global.I18n.dayName(now.getDay()) : DAYS_AR[now.getDay()];
    const monStr = global.I18n ? global.I18n.monthName(now.getMonth()) : MONTHS_AR[now.getMonth()];
    const dateReadable = `${dayStr} ${now.getDate()} ${monStr}`;

    // 1. Personal Greeting Header + Featured StudyZen Hero Banner
    const heroEl = $('homeHero');
    if (heroEl) {
      const avatarInner = isSafeImg(photo)
        ? `<img src="${photo}" alt="" />`
        : `<span>${escapeHtml(info.initial)}</span>`;
      const focus = computeTodayProgress(now);

      const focusR = 26;
      const focusCirc = 2 * Math.PI * focusR;
      const focusOff = focusCirc * (1 - Math.max(0, Math.min(100, focus.pct)) / 100);

      heroEl.innerHTML = `
        <div class="home-header-row">
          <div class="home-identity">
            <button type="button" class="home-avatar" data-action="open-account" aria-label="${escapeHtml(T('حساب الطالب'))}">${avatarInner}</button>
            <div class="home-header-copy">
              <div class="home-header-sub">${escapeHtml(getGreeting(now.getHours()))} • ${escapeHtml(dateReadable)}</div>
              <h2 class="home-header-name">${escapeHtml(info.first)}</h2>
            </div>
          </div>
          <span class="home-year-chip ltr num">${escapeHtml(info.year)}</span>
        </div>

        <div class="hero-focus-card" data-nav="${focus.ctaNav}" data-study-sub="${focus.ctaSub}">
          <div class="hero-focus-copy">
            <div class="hero-focus-title">${escapeHtml(focus.title)}</div>
            <div class="hero-focus-sub">${escapeHtml(focus.sub)}</div>
            <div class="hero-focus-track">
              <div class="hero-focus-fill" style="width:0%" data-bar-target="${focus.pct}%"></div>
            </div>
            <button type="button" class="hero-focus-cta" data-nav="${focus.ctaNav}" data-study-sub="${focus.ctaSub}">${escapeHtml(focus.ctaLabel)}</button>
          </div>
          <div class="hero-focus-gauge" aria-hidden="true">
            <svg viewBox="0 0 64 64">
              <circle class="hero-gauge-bg" cx="32" cy="32" r="${focusR}"/>
              <circle class="hero-gauge-fg" cx="32" cy="32" r="${focusR}"
                stroke-dasharray="${focusCirc.toFixed(1)}"
                stroke-dashoffset="${focusCirc.toFixed(1)}"
                data-ring-target="${focusOff.toFixed(1)}"/>
            </svg>
            <span class="hero-gauge-val ltr num">${focus.pct}%</span>
          </div>
        </div>
      `;
    }

    // 2. Today's Plan Cards — Card 1: Next Class (with animated ring)
    const nextClass = App.getNextClassInfo();
    if (nextClass) {
      const countdown = formatClassCountdown(nextClass, now);
      const isLiveNow = countdown === T('جارية الآن') || countdown === T('الآن');
      const startMin = App.parseMinutes(nextClass.start);
      const curMin = now.getHours() * 60 + now.getMinutes();
      let classPct = 25;
      if (isLiveNow) classPct = 100;
      else if (nextClass.dayOffset === 0 && startMin !== null) {
        const diff = Math.max(0, startMin - curMin);
        classPct = Math.max(15, Math.min(95, Math.round((1 - Math.min(diff, 180) / 180) * 100)));
      }
      $('homeNextClass').innerHTML = `
        <div class="plan-ico plan-ico-accent">${HOME_ICONS.book}</div>
        <div class="plan-body">
          <div class="plan-title">${escapeHtml(nextClass.title)}</div>
          <div class="plan-meta">
            <span class="plan-meta-item ${isLiveNow ? 'is-live-txt' : ''}">${HOME_ICONS.clock}<span>${escapeHtml(countdown)}</span></span>
            ${nextClass.room ? `<span class="plan-meta-item">${HOME_ICONS.pin}<span>${escapeHtml(nextClass.room)}</span></span>` : ''}
          </div>
        </div>
        ${buildProgressRingSvg(classPct, escapeHtml(nextClass.start), 'ring-accent')}
      `;
    } else {
      $('homeNextClass').innerHTML = `
        <div class="plan-ico plan-ico-accent">${HOME_ICONS.book}</div>
        <div class="plan-body">
          <div class="plan-title">${escapeHtml(T('جدول الحصص'))}</div>
          <div class="plan-meta"><span class="plan-meta-item">${escapeHtml(T('اضغط لإضافة حصصك الأسبوعية'))}</span></div>
        </div>
        ${buildProgressRingSvg(0, '0%', 'ring-accent')}
      `;
    }

    // 2. Today's Plan Cards — Card 2: Next Saved Bus (with animated ring)
    const nextBus = App.getNextSavedBus();
    if (nextBus) {
      const diff = nextBus.dep.diffMin;
      const pct = nextBus.dep.tomorrow ? 15 : Math.max(12, Math.min(100, Math.round((1 - Math.min(diff, 60) / 60) * 100)));
      const etaText = nextBus.dep.tomorrow
        ? T('أول رحلة غداً')
        : (diff === 0 ? T('الانطلاق الآن') : (diff < 60 ? T('متبقي {m} د', { m: diff }) : T('بعد {h} سا {m} د', { h: Math.floor(diff / 60), m: diff % 60 })));
      const bName = pick(nextBus.bus.name_ar, nextBus.bus.name_fr) || nextBus.bus.name || '';
      $('homeNextBus').innerHTML = `
        <div class="plan-ico plan-ico-sky">${HOME_ICONS.bus}</div>
        <div class="plan-body">
          <div class="plan-title">${escapeHtml(bName)}</div>
          <div class="plan-meta">
            <span class="bus-code-txt">${escapeHtml(nextBus.bus.code || 'BUS')}</span>
            <span class="plan-meta-item">${HOME_ICONS.clock}<span>${escapeHtml(etaText)}</span></span>
          </div>
        </div>
        ${buildProgressRingSvg(pct, escapeHtml(nextBus.dep.time), 'ring-sky')}
      `;
    } else {
      $('homeNextBus').innerHTML = `
        <div class="plan-ico plan-ico-sky">${HOME_ICONS.bus}</div>
        <div class="plan-body">
          <div class="plan-title">${escapeHtml(T('النقل الجامعي'))}</div>
          <div class="plan-meta"><span class="plan-meta-item">${escapeHtml(T('احفظ خطك المفضل لمتابعة الأوقات'))}</span></div>
        </div>
        ${buildProgressRingSvg(0, escapeHtml(T('تصفح')), 'ring-sky')}
      `;
    }

    // 3. Pastel Overview Stat Tiles (GPA with live projected fallback + Meals)
    let gpa = App.getLatestGpa();
    let isProjected = false;
    if (!gpa && typeof App.computeStudyProjection === 'function') {
      const proj = App.computeStudyProjection(App.state.study);
      if (proj && proj.projectedAvg !== null && proj.completeCount > 0) {
        gpa = { val: proj.projectedAvg, label: T('تقديري') };
        isProjected = true;
      } else if (proj && proj.ccOnlyAvg !== null && proj.ccCount > 0) {
        gpa = { val: proj.ccOnlyAvg, label: T('معدل CC') };
        isProjected = true;
      }
    }

    const gpaPct = gpa ? Math.max(0, Math.min(100, Math.round((gpa.val / 20) * 100))) : 0;
    $('homeGpaCard').innerHTML = `
      <div class="pastel-top">
        <span class="pastel-ico pastel-ico-mint">${HOME_ICONS.grades}</span>
        <span class="pastel-pct ltr num">${gpa ? `${gpaPct}%` : '—'}</span>
      </div>
      <div class="pastel-val ltr num">${gpa ? gpa.val.toFixed(2) : '—'}</div>
      <div class="pastel-lbl">${escapeHtml(gpa ? (isProjected ? T('المعدل ({lbl})', { lbl: gpa.label }) : gpa.label) : T('المعدل العام'))}</div>
      <div class="pastel-sub ${gpa ? (gpa.val >= 10 ? 'txt-ok' : 'txt-danger') : ''}">
        ${escapeHtml(!gpa ? T('بانتظار النقاط') : (gpa.val >= 10 ? T('في مسار النجاح') : T('يحتاج استدراك')))}
      </div>
    `;

    const todayISO = formatDateISO(now);
    const upcoming = (App.state.reservations || []).filter(r => String(r.date_reserve || '').slice(0, 10) >= todayISO);
    const uniqueDays = Math.min(3, new Set(upcoming.map(r => String(r.date_reserve || '').slice(0, 10))).size);
    const mealsPct = Math.round((uniqueDays / 3) * 100);

    $('homeMealsStat').innerHTML = `
      <div class="pastel-top">
        <span class="pastel-ico pastel-ico-sky">${HOME_ICONS.meal}</span>
        <span class="pastel-pct ltr num">${mealsPct}%</span>
      </div>
      <div class="pastel-val ltr num">${uniqueDays} / 3</div>
      <div class="pastel-lbl">${escapeHtml(T('حجز الوجبات'))}</div>
      <div class="pastel-sub ${App.state.autoMeals.enabled ? 'txt-ok' : ''}">
        ${escapeHtml(App.state.autoMeals.enabled ? T('حجز تلقائي مفعّل') : T('حجز يدوي'))}
      </div>
    `;

    // 4. Tactile 4-shortcut Dock
    const quickBar = $('homeQuickBar');
    if (quickBar) {
      quickBar.innerHTML = `
        <button type="button" class="quick-pill" data-nav="cards">
          ${HOME_ICONS.card}<span>${escapeHtml(T('بطاقاتي'))}</span>
        </button>
        <button type="button" class="quick-pill" data-action="open-gpa-calc">
          ${HOME_ICONS.calc}<span>${escapeHtml(T('المحاكي'))}</span>
        </button>
        <button type="button" class="quick-pill" data-action="open-bourse-pdf">
          ${HOME_ICONS.bourse}<span>${escapeHtml(T('المنحة'))}</span>
        </button>
        <button type="button" class="quick-pill" data-nav="study" data-study-sub="grades">
          ${HOME_ICONS.grades}<span>${escapeHtml(T('النقاط'))}</span>
        </button>
      `;
    }

    animateSvgRings($('view-home'));
  }

  Object.assign(App, { renderTopbarAvatar, renderHome });
})(window);
