(function (global) {
  'use strict';

  const App = global.WebetuApp;

  async function refreshNotifDiagUI() {
    const diag = await App.collectNotifDiagnostics();
    const box = App.$('notifDiagBox');
    if (!box) return;
    const permCls = diag.displayPerm === 'granted' ? 'tag-ok' : (diag.displayPerm === 'denied' ? 'tag-danger' : 'tag-warn');
    const permTxt = diag.displayPerm === 'granted' ? 'مسموح' : (diag.displayPerm === 'denied' ? 'مرفوض' : (diag.isNative ? 'غير محدد' : 'متصفح'));
    const exactKnown = diag.exactAlarm !== 'unknown';
    const exactOk = diag.exactAlarm === 'granted';
    box.innerHTML = `
      <div class="notif-diag-line">
        <span class="muted">إذن الإشعارات</span>
        <span class="tag ${permCls}">${permTxt}</span>
      </div>
      ${exactKnown ? `
        <div class="notif-diag-line">
          <span class="muted">المنبهات الدقيقة (Android 14)</span>
          ${exactOk
            ? `<span class="tag tag-ok">مفعّل</span>`
            : `<button type="button" class="btn btn-danger-soft btn-xs" data-action="open-exact-alarm">تفعيل الآن</button>`}
        </div>
      ` : ''}
      <div class="notif-diag-line">
        <span class="muted">المصادر الجاهزة</span>
        <span class="xs">${diag.classTotal} حصة • ${diag.favBusTotal} حافلة • ${diag.examTotal} امتحان</span>
      </div>
      <div class="notif-diag-line">
        <span class="muted">التذكيرات المجدولة بالنظام</span>
        <span class="tag ${diag.pendingCount > 0 ? 'tag-ok' : 'tag-warn'}">${diag.pendingCount}</span>
      </div>
      ${App.ui.lastNotifError ? `<div class="notif-diag-err">${App.escapeHtml(App.ui.lastNotifError)}</div>` : ''}
    `;
  }

  function openAccountSheet() {
    const { escapeHtml, ICONS, state, openSheet } = App;
    const info = App.getStudentDisplay();
    const accents = [
      { id: 'emerald', hex: '#10B981' },
      { id: 'sky', hex: '#0EA5E9' },
      { id: 'violet', hex: '#8B5CF6' },
      { id: 'amber', hex: '#F59E0B' },
      { id: 'rose', hex: '#F43F5E' }
    ];
    openSheet(`
      <div class="sheet-title">${escapeHtml(info.fullAr)}</div>
      <div class="stack" style="margin-bottom:16px">
        <div class="row-item"><span class="muted sm">المؤسسة</span><span class="sm bold">${escapeHtml(info.etabAr)}</span></div>
        <div class="row-item"><span class="muted sm">رقم التسجيل</span><span class="sm bold ltr">${escapeHtml(info.matricule)}</span></div>
        <div class="row-item">
          <span class="sm bold">المظهر</span>
          <div class="seg seg-subtle" style="width:140px">
            <button type="button" class="seg-btn ${state.theme === 'dark' ? 'active' : ''}" data-action="set-theme" data-val="dark">داكن</button>
            <button type="button" class="seg-btn ${state.theme === 'light' ? 'active' : ''}" data-action="set-theme" data-val="light">فاتح</button>
          </div>
        </div>
        <div class="row-item">
          <span class="sm bold">اللون</span>
          <div class="swatches">
            ${accents.map(a => `<button type="button" class="swatch ${state.accent === a.id ? 'active' : ''}" style="background:${a.hex}" data-action="set-accent" data-val="${a.id}" aria-label="${a.id}"></button>`).join('')}
          </div>
        </div>
        <div class="row-item">
          <div>
            <div class="sm bold">تنبيهات الهاتف المحلية</div>
            <div class="xs muted">حصص (-15 د)، حافلات (-10 د)، امتحانات، نقاط وكشوف</div>
          </div>
          <label class="switch">
            <input id="localNotifToggle" type="checkbox" ${state.localNotifEnabled ? 'checked' : ''} />
            <span class="switch-track"></span>
          </label>
        </div>
        <div id="notifDiagBox" class="notif-diag-box">
          <div class="notif-diag-line"><span class="muted">حالة الإذن</span><span class="tag">جاري الفحص...</span></div>
        </div>
        <div class="notif-btn-grid">
          <button type="button" class="btn btn-accent-soft btn-xs" style="height:34px" data-action="test-local-notif">اختبار فوري</button>
          <button type="button" class="btn btn-soft btn-xs" style="height:34px" data-action="test-delayed-notif">اختبار بعد 10 ثوانٍ</button>
        </div>
        <button type="button" class="btn btn-soft btn-xs" style="width:100%;height:32px" data-action="reschedule-notifs">إعادة جدولة التذكيرات الآن</button>
      </div>
      <div class="stack" style="margin-bottom:12px">
        <button type="button" class="row-item row-item-btn" data-action="open-policy">
          <span style="display:inline-flex;align-items:center;gap:8px;color:var(--amber)">
            ${ICONS.shield}
            <span class="sm bold" style="color:var(--text)">سياسة التطبيق وإخلاء المسؤولية</span>
          </span>
          <span style="display:inline-flex;align-items:center;gap:6px">
            <span class="tag tag-warn">طرف ثالث</span>
            <span class="muted">${ICONS.chevronLeft}</span>
          </span>
        </button>
      </div>
      <button type="button" class="btn btn-danger-soft" style="width:100%" data-action="logout">تسجيل الخروج</button>
    `);
    refreshNotifDiagUI();
  }

  function openPolicySheet(requireAccept = false) {
    const { ICONS, openSheet, ui } = App;
    ui.sheetLocked = Boolean(requireAccept);
    openSheet(`
      <div class="sheet-title">
        <span>سياسة التطبيق وإخلاء المسؤولية</span>
        <span class="tag tag-warn">طرف ثالث</span>
      </div>
      <div class="policy-banner">
        <span style="flex-shrink:0;margin-top:1px">${ICONS.shield}</span>
        <div class="policy-banner-txt">
          تطبيق Progress Plus مطوّر بشكل مستقل من قبل طرف ثالث، وليس تطبيقاً رسمياً ولا يتبع بأي شكل لوزارة التعليم العالي والبحث العلمي (MESRS) أو الديوان الوطني للخدمات الجامعية (ONOU).
        </div>
      </div>
      <div class="stack" style="margin-bottom:16px">
        <div class="policy-item">
          <div class="policy-item-head">${ICONS.info}<span>طبيعة التطبيق</span></div>
          <div class="policy-item-body">
            يُعد هذا التطبيق واجهة بديلة مساعدة لتسهيل وصول الطالب إلى خدماته الجامعية اليومية، ولا يمثّل أي جهة حكومية أو رسمية.
          </div>
        </div>
        <div class="policy-item">
          <div class="policy-item-head">${ICONS.lock}<span>الخصوصية وأمان البيانات</span></div>
          <div class="policy-item-body">
            يتصل التطبيق مباشرة وعبر اتصال مشفّر (HTTPS) بالخوادم الرسمية المعتمدة فقط (*.mesrs.dz و *.onou.dz). لا يتم إرسال أو جمع كلمة المرور أو بياناتك الشخصية على أي خادم خارجي، وتُحفظ الجلسة مشفّرة محلياً على جهازك فقط.
          </div>
        </div>
        <div class="policy-item">
          <div class="policy-item-head">${ICONS.appeal}<span>إخلاء المسؤولية</span></div>
          <div class="policy-item-body">
            تبقى المعلومات والنتائج والقرارات المنشورة عبر المنصة الرسمية والمصالح الجامعية هي المرجع المعتمد وحده. استخدامك للتطبيق يعني تفهّمك وموافقتك على هذه السياسة.
          </div>
        </div>
      </div>
      <button type="button" class="btn btn-primary" data-action="accept-policy">${requireAccept ? 'أفهم وأوافق' : 'موافق'}</button>
    `);
  }

  function openNotifsSheet() {
    const { escapeHtml, state, openSheet } = App;
    state.notifs.forEach(n => { n.read = true; });
    App.saveState();
    App.updateNotifDot();
    openSheet(`
      <div class="sheet-title">
        <span>الإشعارات</span>
        ${state.notifs.length ? `<button type="button" class="btn btn-soft btn-xs" data-action="clear-notifs">مسح</button>` : ''}
      </div>
      ${state.notifs.length ? `<div class="stack">${state.notifs.map(n => `
        <div class="row-item" style="align-items:flex-start">
          <div>
            <div class="bold sm">${escapeHtml(n.title)}</div>
            <div class="xs muted">${escapeHtml(n.body)}</div>
          </div>
          <span class="xs muted ltr">${escapeHtml(n.time)}</span>
        </div>
      `).join('')}</div>` : `<div class="empty-state">لا توجد إشعارات جديدة</div>`}
    `);
  }

  function openAppealSheet(kind, mcId, title) {
    const { escapeHtml, ICONS, openSheet, ui } = App;
    ui.appealTarget = { kind, mcId, title, motif: 1 };
    openSheet(`
      <div class="sheet-title">تقديم طعن</div>
      <div class="row-item" style="margin-bottom:12px">
        <span class="bold sm">${escapeHtml(title)}</span>
        <span class="tag">${kind === 'cc' ? 'مراقبة مستمرة' : 'امتحان'}</span>
      </div>
      <div class="stack" style="margin-bottom:16px">
        <button type="button" class="motif-option selected" data-appeal-motif="1"><span>خطأ في رصد النقطة</span><span>${ICONS.check}</span></button>
        <button type="button" class="motif-option" data-appeal-motif="2"><span>غياب النقطة</span><span></span></button>
      </div>
      <button id="btnSubmitAppeal" type="button" class="btn btn-primary" data-action="submit-appeal">إرسال الطعن</button>
    `);
  }

  function openAddClassSheet() {
    const { DAYS_AR, openSheet, ui } = App;
    openSheet(`
      <div class="sheet-title">إضافة حصة</div>
      <form id="addClassForm" class="stack">
        <div class="field"><label>اسم المقياس</label><input id="clsTitle" class="input" required /></div>
        <div class="bento-2">
          <div class="field">
            <label>اليوم</label>
            <select id="clsDay" class="select">${DAYS_AR.map((d, i) => `<option value="${i}" ${i === ui.ttDay ? 'selected' : ''}>${d}</option>`).join('')}</select>
          </div>
          <div class="field">
            <label>النوع</label>
            <select id="clsType" class="select"><option value="محاضرة">محاضرة</option><option value="TD">TD</option><option value="TP">TP</option></select>
          </div>
        </div>
        <div class="bento-2">
          <div class="field"><label>البداية</label><input id="clsStart" class="input ltr" type="time" value="08:30" required /></div>
          <div class="field"><label>القاعة</label><input id="clsRoom" class="input" /></div>
        </div>
        <button type="submit" class="btn btn-primary">حفظ</button>
      </form>
    `);
  }

  function openAddBusSheet() {
    App.openSheet(`
      <div class="sheet-title">إضافة خط نقل</div>
      <form id="addBusForm" class="stack">
        <div class="bento-2">
          <div class="field"><label>الرمز</label><input id="busCode" class="input ltr" required /></div>
          <div class="field"><label>اسم الخط</label><input id="busName" class="input" required /></div>
        </div>
        <div class="field"><label>المحطات (مفصولة بفاصلة)</label><input id="busStops" class="input" /></div>
        <div class="field"><label>الأوقات (مثال: 07:30, 08:15)</label><input id="busTimes" class="input ltr" required /></div>
        <button type="submit" class="btn btn-primary">حفظ</button>
      </form>
    `);
  }

  Object.assign(App, {
    refreshNotifDiagUI,
    openAccountSheet,
    openPolicySheet,
    openNotifsSheet,
    openAppealSheet,
    openAddClassSheet,
    openAddBusSheet
  });
})(window);
