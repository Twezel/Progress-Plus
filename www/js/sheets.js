(function (global) {
  'use strict';

  const App = global.WebetuApp;

  const TELEGRAM_CHANNEL_URL = 'https://t.me/Progress_plus12';
  const TELEGRAM_HANDLE = '@Progress_plus12';
  const TELEGRAM_SNOOZE_MS = 3 * 24 * 60 * 60 * 1000;
  const CLASS_REMIND_OPTIONS = [
    { val: 5, label: '5 د' },
    { val: 10, label: '10 د' },
    { val: 15, label: '15 د' },
    { val: 30, label: '30 د' },
    { val: 60, label: 'ساعة' }
  ];

  const SHEET_ICONS = {
    copy: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    update: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    logout: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    telegram: '<svg class="svg-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.46 4.19a1.2 1.2 0 0 0-1.26-.17L3.16 10.74a1.15 1.15 0 0 0 .06 2.16l4.18 1.38 1.63 5.06a1 1 0 0 0 1.64.43l2.36-2.18 4.28 3.16a1.2 1.2 0 0 0 1.88-.71l2.75-14.54a1.2 1.2 0 0 0-.48-1.31Zm-4.08 4.24-7.03 6.32-.28 2.68-1.15-3.57 8.46-5.43Z"/></svg>',
    backup: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
    save: '<svg class="svg-ico xs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    restore: '<svg class="svg-ico xs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
    battery: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="18" height="10" rx="2"/><line x1="22" y1="11" x2="22" y2="13"/><polyline points="11 9.5 8.5 12.5 11.5 12.5 9 15"/></svg>',
    checkCircle: '<svg class="svg-ico xs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    lock: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>'
  };

  const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);

  async function refreshNotifDiagUI() {
    const diag = await App.collectNotifDiagnostics();
    const box = App.$('notifDiagBox');
    if (!box) return;
    const permCls = diag.displayPerm === 'granted' ? 'tag-ok' : (diag.displayPerm === 'denied' ? 'tag-danger' : 'tag-warn');
    const permTxt = diag.displayPerm === 'granted' ? T('مسموح') : (diag.displayPerm === 'denied' ? T('مرفوض') : (diag.isNative ? T('غير محدد') : T('متصفح')));
    const exactRow = (diag.isNative && diag.exactAlarm === 'denied') ? `
      <div class="settings-divider"></div>
      <button type="button" class="settings-row settings-row-btn diag-row-rich" data-action="open-exact-alarm">
        <span class="settings-ico-wrap settings-ico-amber" aria-hidden="true">${SHEET_ICONS.checkCircle}</span>
        <span class="settings-row-copy">
          <span class="sm bold">${App.escapeHtml(T('تفعيل المنبّهات الدقيقة للتنبيهات'))}</span>
          <span class="xs muted">${App.escapeHtml(T('لإطلاق التذكيرات في الدقيقة المحددة'))}</span>
        </span>
        <span class="tag tag-warn">${App.escapeHtml(T('تفعيل'))}</span>
      </button>
    ` : '';
    const batRow = (diag.isNative && diag.batterySupported) ? `
      <div class="settings-divider"></div>
      <button type="button" class="settings-row settings-row-btn diag-row-rich" data-action="open-battery-opt">
        <span class="settings-ico-wrap ${diag.batteryIgnoring ? 'settings-ico-accent' : 'settings-ico-amber'}" aria-hidden="true">${SHEET_ICONS.battery}</span>
        <span class="settings-row-copy">
          <span class="sm bold">${App.escapeHtml(T('قيود البطارية في الخلفية'))}</span>
          <span class="xs muted">${App.escapeHtml(diag.batteryIgnoring ? T('التطبيق يعمل بحرية في الخلفية') : T('يُنصح بإطفائها لوصول التنبيهات والحجز'))}</span>
        </span>
        <span class="tag ${diag.batteryIgnoring ? 'tag-ok' : 'tag-warn'}">${App.escapeHtml(diag.batteryIgnoring ? T('مُستثنى') : T('إطفاء القيود'))}</span>
      </button>
    ` : '';
    box.innerHTML = `
      <div class="settings-row">
        <span class="xs muted">${App.escapeHtml(T('إذن الإشعارات'))}</span>
        <span class="tag ${permCls}">${App.escapeHtml(permTxt)}</span>
      </div>
      ${exactRow}
      ${batRow}
    `;
  }

  function openAccountSheet() {
    const { escapeHtml, isSafeImg, ICONS, state, openSheet } = App;
    const info = App.getStudentDisplay();
    const photo = state.profile && state.profile.photoBase64;
    const avatarHtml = isSafeImg(photo)
      ? `<img src="${photo}" alt="" />`
      : `<span>${escapeHtml(info.initial)}</span>`;

    const accents = [
      { id: 'emerald', hex: '#059669', label: T('أخضر زمردي') },
      { id: 'teal', hex: '#0D9488', label: T('تركواز') },
      { id: 'sky', hex: '#0284C7', label: T('أزرق سماوي') },
      { id: 'indigo', hex: '#4F46E5', label: T('نيلي') },
      { id: 'violet', hex: '#7C3AED', label: T('بنفسجي') },
      { id: 'rose', hex: '#E11D48', label: T('وردي قرمزي') },
      { id: 'amber', hex: '#D97706', label: T('عنبري') },
      { id: 'slate', hex: '#475569', label: T('رمادي فحمي') }
    ];
    const activeAccent = state.accent || 'emerald';
    const activeTheme = state.theme || 'light';
    const remindMin = Number(state.classRemindBeforeMin || 15);
    const notifOn = Boolean(state.localNotifEnabled);
    const curLang = global.I18n ? global.I18n.getLang() : 'ar';

    openSheet(`
      <div class="settings-profile">
        <div class="settings-avatar">${avatarHtml}</div>
        <div class="settings-profile-info">
          <div class="settings-name">${escapeHtml(info.displayName || info.fullAr)}</div>
          <div class="settings-etab">${escapeHtml(info.displayEtab || info.etabAr)}</div>
          ${info.matricule ? `<span class="settings-matricule ltr">${escapeHtml(info.matricule)}</span>` : ''}
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-sec-title">${escapeHtml(T('المظهر'))}</div>
        <div class="settings-group">
          <div class="settings-row">
            <span class="sm bold">${escapeHtml(T('اللغة'))}</span>
            <div class="seg seg-subtle lang-seg">
              <button type="button" class="seg-btn ${curLang === 'ar' ? 'active' : ''}" data-action="set-lang" data-val="ar">العربية</button>
              <button type="button" class="seg-btn ${curLang === 'fr' ? 'active' : ''}" data-action="set-lang" data-val="fr">FR</button>
              <button type="button" class="seg-btn ${curLang === 'en' ? 'active' : ''}" data-action="set-lang" data-val="en">EN</button>
            </div>
          </div>
          <div class="settings-divider"></div>
          <div class="settings-col">
            <div class="settings-row-tight">
              <span class="sm bold">${escapeHtml(T('الوضع'))}</span>
              ${activeTheme === 'system' ? `<span class="xs muted">${escapeHtml(T('يتبع نظام الجهاز'))}</span>` : ''}
            </div>
            <div class="seg seg-subtle theme-seg-3">
              <button type="button" class="seg-btn ${activeTheme === 'system' ? 'active' : ''}" data-action="set-theme" data-val="system">${escapeHtml(T('النظام'))}</button>
              <button type="button" class="seg-btn ${activeTheme === 'light' ? 'active' : ''}" data-action="set-theme" data-val="light">${escapeHtml(T('فاتح'))}</button>
              <button type="button" class="seg-btn ${activeTheme === 'dark' ? 'active' : ''}" data-action="set-theme" data-val="dark">${escapeHtml(T('داكن'))}</button>
            </div>
          </div>
          <div class="settings-divider"></div>
          <div class="settings-col">
            <div class="settings-row-tight">
              <span class="sm bold">${escapeHtml(T('لون التطبيق'))}</span>
              <span class="xs muted">${escapeHtml((accents.find(a => a.id === activeAccent) || accents[0]).label)}</span>
            </div>
            <div class="swatches swatches-grid">
              ${accents.map(a => `<button type="button" class="swatch ${activeAccent === a.id ? 'active' : ''}" style="background:${a.hex}" data-action="set-accent" data-val="${a.id}" aria-label="${escapeHtml(a.label)}" aria-pressed="${activeAccent === a.id ? 'true' : 'false'}"></button>`).join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-sec-title">${escapeHtml(T('الإشعارات'))}</div>
        <div class="settings-group">
          <div class="settings-row">
            <div>
              <div class="sm bold">${escapeHtml(T('تنبيهات الهاتف'))}</div>
              <div class="xs muted">${escapeHtml(T('تعمل في الخلفية للنقاط، الامتحانات، الحصص والإطعام'))}</div>
            </div>
            <label class="switch">
              <input id="localNotifToggle" type="checkbox" aria-label="${escapeHtml(T('تنبيهات الهاتف'))}" ${notifOn ? 'checked' : ''} />
              <span class="switch-track"></span>
            </label>
          </div>
          <div class="settings-divider"></div>
          <div id="classRemindRow" class="settings-col ${notifOn ? '' : 'is-dimmed'}">
            <div class="settings-row-tight">
              <span class="sm bold">${escapeHtml(T('تذكير قبل بداية الحصة'))}</span>
              <span class="xs muted">${escapeHtml(remindMin === 60 ? T('قبل ساعة') : T('قبل {n} دقيقة', { n: remindMin }))}</span>
            </div>
            <div class="remind-pills">
              ${CLASS_REMIND_OPTIONS.map(o => `
                <button type="button" class="remind-pill ${remindMin === o.val ? 'active' : ''}" data-action="set-class-remind" data-val="${o.val}" ${notifOn ? '' : 'disabled'}>${escapeHtml(T(o.label))}</button>
              `).join('')}
            </div>
          </div>
          <div class="settings-divider"></div>
          <div id="notifDiagBox">
            <div class="settings-row"><span class="xs muted">${escapeHtml(T('إذن الإشعارات'))}</span><span class="tag">${escapeHtml(T('جاري الفحص...'))}</span></div>
          </div>
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-sec-title">${escapeHtml(T('أدوات الطالب'))}</div>
        <div class="settings-group">
          <button type="button" class="settings-row settings-row-btn" data-action="open-bourse-pdf">
            <span class="settings-ico-wrap settings-ico-accent">
              <svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="15" x2="15" y2="15"/><line x1="9" y1="11" x2="13" y2="11"/></svg>
            </span>
            <span class="settings-row-copy">
              <span class="sm bold">${escapeHtml(T('مساعد ملف المنحة (PDF)'))}</span>
              <span class="xs muted">${escapeHtml(T('جمع وضغط صور الوثائق في ملف PDF واحد'))}</span>
            </span>
            <span class="muted dir-chev">${ICONS.chevronLeft}</span>
          </button>
          <div class="settings-divider"></div>
          <div class="backup-card-row">
            <div class="backup-card-head">
              <span class="settings-ico-wrap settings-ico-blue" aria-hidden="true">${SHEET_ICONS.backup}</span>
              <span class="settings-row-copy">
                <span class="sm bold">${escapeHtml(T('النسخ الاحتياطي للإعدادات'))}</span>
                <span class="xs muted">${escapeHtml(T('حفظ تلقائي لجداولك وتخصيصاتك على الهاتف'))}</span>
              </span>
              <span class="tag tag-ok">${escapeHtml(T('تلقائي'))}</span>
            </div>
            <div class="backup-action-grid">
              <button type="button" class="backup-act-btn" data-action="export-settings-backup">
                ${SHEET_ICONS.save}
                <span>${escapeHtml(T('حفظ نسخة الآن'))}</span>
              </button>
              <button type="button" class="backup-act-btn is-accent" data-action="import-settings-backup">
                ${SHEET_ICONS.restore}
                <span>${escapeHtml(T('استعادة نسخة'))}</span>
              </button>
            </div>
            <input id="settingsBackupFileInput" type="file" accept=".json,application/json" class="hidden" aria-label="${escapeHtml(T('اختيار ملف النسخة الاحتياطية'))}" />
          </div>
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-sec-title">${escapeHtml(T('الدعم والمعلومات'))}</div>
        <div class="settings-group">
          <div class="settings-action-wrap">
            <button type="button" class="settings-row settings-row-btn" data-action="contact-support">
              <span class="settings-ico-wrap settings-ico-tg">${SHEET_ICONS.telegram}</span>
              <span class="settings-row-copy">
                <span class="sm bold">${escapeHtml(T('التبليغ عن مشكلة أو اقتراح'))}</span>
                <span class="xs muted">${escapeHtml(T('عبر قناتنا على تلجرام'))} • <span class="ltr">${TELEGRAM_HANDLE}</span></span>
              </span>
              <span class="muted dir-chev">${ICONS.chevronLeft}</span>
            </button>
            <button type="button" class="settings-copy-btn" data-action="copy-telegram-link" aria-label="${escapeHtml(T('نسخ رابط قناة تلجرام'))}" title="${escapeHtml(T('نسخ الرابط'))}">${SHEET_ICONS.copy}</button>
          </div>
          <div class="settings-divider"></div>
          <button type="button" class="settings-row settings-row-btn" data-action="check-app-update">
            <span class="settings-ico-wrap settings-ico-blue">${SHEET_ICONS.update}</span>
            <span class="settings-row-copy">
              <span class="sm bold">${escapeHtml(T('التحقق من التحديثات'))}</span>
              <span class="xs muted ltr">${escapeHtml(T('الإصدار الحالي v{v}', { v: App.APP_VERSION }))}</span>
            </span>
            <span class="muted dir-chev">${ICONS.chevronLeft}</span>
          </button>
          <div class="settings-divider"></div>
          <button type="button" class="settings-row settings-row-btn" data-action="open-policy">
            <span class="settings-ico-wrap settings-ico-amber">${ICONS.shield}</span>
            <span class="settings-row-copy">
              <span class="sm bold">${escapeHtml(T('سياسة التطبيق وإخلاء المسؤولية'))}</span>
              <span class="xs muted">${escapeHtml(T('تطبيق مستقل (طرف ثالث)'))}</span>
            </span>
            <span class="muted dir-chev">${ICONS.chevronLeft}</span>
          </button>
        </div>
      </div>

      <button type="button" class="btn btn-danger-soft settings-logout-btn" data-action="logout">
        ${SHEET_ICONS.logout}<span>${escapeHtml(T('تسجيل الخروج'))}</span>
      </button>
      <div class="settings-version ltr">Progress Plus v${escapeHtml(App.APP_VERSION)}</div>
    `);
    refreshNotifDiagUI();
  }

  function openPolicySheet(requireAccept = false) {
    const { escapeHtml, ICONS, openSheet, ui } = App;
    ui.sheetLocked = Boolean(requireAccept);
    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('سياسة التطبيق وإخلاء المسؤولية'))}</span>
        <span class="tag tag-warn">${escapeHtml(T('طرف ثالث'))}</span>
      </div>
      <div class="policy-banner">
        <span style="flex-shrink:0;margin-top:1px">${ICONS.shield}</span>
        <div class="policy-banner-txt">
          ${escapeHtml(T('تطبيق Progress Plus مطوّر بشكل مستقل من قبل طرف ثالث، وليس تطبيقاً رسمياً ولا يتبع بأي شكل لوزارة التعليم العالي والبحث العلمي (MESRS) أو الديوان الوطني للخدمات الجامعية (ONOU).'))}
        </div>
      </div>
      <div class="stack" style="margin-bottom:16px">
        <div class="policy-item">
          <div class="policy-item-head">${ICONS.info}<span>${escapeHtml(T('طبيعة التطبيق'))}</span></div>
          <div class="policy-item-body">
            ${escapeHtml(T('يُعد هذا التطبيق واجهة بديلة مساعدة لتسهيل وصول الطالب إلى خدماته الجامعية اليومية، ولا يمثّل أي جهة حكومية أو رسمية.'))}
          </div>
        </div>
        <div class="policy-item">
          <div class="policy-item-head">${ICONS.lock}<span>${escapeHtml(T('الخصوصية وأمان البيانات'))}</span></div>
          <div class="policy-item-body">
            ${escapeHtml(T('يتصل التطبيق مباشرة وعبر اتصال مشفّر (HTTPS) بالخوادم الرسمية المعتمدة فقط (*.mesrs.dz و *.onou.dz). لا يتم إرسال أو جمع كلمة المرور أو بياناتك الشخصية على أي خادم خارجي، وتُحفظ الجلسة مشفّرة محلياً على جهازك فقط.'))}
          </div>
        </div>
        <div class="policy-item">
          <div class="policy-item-head">${ICONS.appeal}<span>${escapeHtml(T('إخلاء المسؤولية'))}</span></div>
          <div class="policy-item-body">
            ${escapeHtml(T('تبقى المعلومات والنتائج والقرارات المنشورة عبر المنصة الرسمية والمصالح الجامعية هي المرجع المعتمد وحده. استخدامك للتطبيق يعني تفهّمك وموافقتك على هذه السياسة.'))}
          </div>
        </div>
      </div>
      <button type="button" class="btn btn-primary" data-action="accept-policy">${escapeHtml(requireAccept ? T('أفهم وأوافق') : T('موافق'))}</button>
    `);
  }

  function openNotifsSheet() {
    const { escapeHtml, state, openSheet } = App;
    state.notifs.forEach(n => { n.read = true; });
    App.saveState();
    App.updateNotifDot();
    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('الإشعارات'))}</span>
        ${state.notifs.length ? `<button type="button" class="btn btn-soft btn-xs" data-action="clear-notifs">${escapeHtml(T('مسح'))}</button>` : ''}
      </div>
      ${state.notifs.length ? `<div class="stack">${state.notifs.map(n => `
        <div class="row-item" style="align-items:flex-start">
          <div>
            <div class="bold sm">${escapeHtml(n.title)}</div>
            <div class="xs muted">${escapeHtml(n.body)}</div>
          </div>
          <span class="xs muted ltr">${escapeHtml(n.time)}</span>
        </div>
      `).join('')}</div>` : `<div class="empty-state">${escapeHtml(T('لا توجد إشعارات جديدة'))}</div>`}
    `);
  }

  function openAppealSheet(kind, mcId, title) {
    const { escapeHtml, ICONS, openSheet, ui } = App;
    ui.appealTarget = { kind, mcId, title, motif: 1 };
    openSheet(`
      <div class="sheet-title">${escapeHtml(T('تقديم طعن'))}</div>
      <div class="row-item" style="margin-bottom:12px">
        <span class="bold sm">${escapeHtml(title)}</span>
        <span class="tag">${escapeHtml(kind === 'cc' ? T('مراقبة مستمرة') : T('امتحان'))}</span>
      </div>
      <div class="stack" style="margin-bottom:16px">
        <button type="button" class="motif-option selected" data-appeal-motif="1"><span>${escapeHtml(T('خطأ في رصد النقطة'))}</span><span>${ICONS.check}</span></button>
        <button type="button" class="motif-option" data-appeal-motif="2"><span>${escapeHtml(T('غياب النقطة'))}</span><span></span></button>
      </div>
      <button id="btnSubmitAppeal" type="button" class="btn btn-primary" data-action="submit-appeal">${escapeHtml(T('إرسال الطعن'))}</button>
    `);
  }

  function openAddClassSheet() {
    const { escapeHtml, DAYS_AR, openSheet, ui } = App;
    const dayLbl = (i) => (global.I18n ? global.I18n.dayName(i) : DAYS_AR[i]);
    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('إضافة حصة'))}</span>
        <button type="button" class="btn btn-accent-soft btn-xs" data-action="open-import-schedule" data-kind="classes">${escapeHtml(T('استيراد من صديق'))}</button>
      </div>
      <form id="addClassForm" class="stack">
        <div class="field"><label for="clsTitle">${escapeHtml(T('اسم المقياس'))}</label><input id="clsTitle" class="input" required /></div>
        <div class="bento-2">
          <div class="field">
            <label for="clsDay">${escapeHtml(T('اليوم'))}</label>
            <select id="clsDay" class="select">${DAYS_AR.map((_, i) => `<option value="${i}" ${i === ui.ttDay ? 'selected' : ''}>${escapeHtml(dayLbl(i))}</option>`).join('')}</select>
          </div>
          <div class="field">
            <label for="clsType">${escapeHtml(T('النوع'))}</label>
            <select id="clsType" class="select"><option value="محاضرة">${escapeHtml(T('محاضرة'))}</option><option value="TD">TD</option><option value="TP">TP</option></select>
          </div>
        </div>
        <div class="bento-2">
          <div class="field"><label for="clsStart">${escapeHtml(T('البداية'))}</label><input id="clsStart" class="input ltr" type="time" value="08:30" required /></div>
          <div class="field"><label for="clsRoom">${escapeHtml(T('القاعة'))}</label><input id="clsRoom" class="input" /></div>
        </div>
        <button type="submit" class="btn btn-primary">${escapeHtml(T('حفظ'))}</button>
      </form>
    `);
  }

  function openAddExamSheet() {
    const { escapeHtml, openSheet, getAlgeriaToday, formatDateISO, addDays } = App;
    const defDate = formatDateISO(addDays(getAlgeriaToday(), 7));
    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('إضافة امتحان'))}</span>
        <button type="button" class="btn btn-accent-soft btn-xs" data-action="open-import-schedule" data-kind="exams">${escapeHtml(T('استيراد من صديق'))}</button>
      </div>
      <form id="addExamForm" class="stack">
        <div class="field"><label for="exTitle">${escapeHtml(T('اسم المقياس'))}</label><input id="exTitle" class="input" required /></div>
        <div class="bento-2">
          <div class="field"><label for="exDate">${escapeHtml(T('التاريخ'))}</label><input id="exDate" class="input ltr" type="date" value="${escapeHtml(defDate)}" required /></div>
          <div class="field"><label for="exTime">${escapeHtml(T('التوقيت'))}</label><input id="exTime" class="input ltr" type="time" value="08:30" required /></div>
        </div>
        <div class="field"><label for="exRoom">${escapeHtml(T('القاعة / المدرج (اختياري)'))}</label><input id="exRoom" class="input" /></div>
        <button type="submit" class="btn btn-primary">${escapeHtml(T('حفظ الامتحان'))}</button>
      </form>
    `);
  }

  function openAddBusSheet() {
    const { escapeHtml } = App;
    App.openSheet(`
      <div class="sheet-title">${escapeHtml(T('إضافة خط نقل'))}</div>
      <form id="addBusForm" class="stack">
        <div class="bento-2">
          <div class="field"><label for="busCode">${escapeHtml(T('الرمز'))}</label><input id="busCode" class="input ltr" required /></div>
          <div class="field"><label for="busName">${escapeHtml(T('اسم الخط'))}</label><input id="busName" class="input" required /></div>
        </div>
        <div class="field"><label for="busStops">${escapeHtml(T('المحطات (مفصولة بفاصلة)'))}</label><input id="busStops" class="input" /></div>
        <div class="field"><label for="busTimes">${escapeHtml(T('الأوقات (مثال: 07:30, 08:15)'))}</label><input id="busTimes" class="input ltr" required /></div>
        <button type="submit" class="btn btn-primary">${escapeHtml(T('حفظ'))}</button>
      </form>
    `);
  }

  function openTelegramChannel() {
    try {
      const win = global.open(TELEGRAM_CHANNEL_URL, '_blank', 'noopener,noreferrer');
      if (!win) global.location.href = TELEGRAM_CHANNEL_URL;
    } catch (_) {
      global.location.href = TELEGRAM_CHANNEL_URL;
    }
  }

  function openTelegramPopup() {
    const { $, escapeHtml } = App;
    const ov = $('telegramOverlay');
    if (!ov) return;
    ov.innerHTML = `
      <div class="tg-modal" role="dialog" aria-modal="true" aria-labelledby="tgPopupTitle">
        <button type="button" class="tg-close" data-action="snooze-telegram-popup" aria-label="${escapeHtml(T('إغلاق'))}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>

        <div class="tg-hero" aria-hidden="true">
          <span class="tg-spark tg-spark-1"></span>
          <span class="tg-spark tg-spark-2"></span>
          <span class="tg-spark tg-spark-3"></span>
          <div class="tg-badge-3d">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.46 4.19a1.2 1.2 0 0 0-1.26-.17L3.16 10.74a1.15 1.15 0 0 0 .06 2.16l4.18 1.38 1.63 5.06a1 1 0 0 0 1.64.43l2.36-2.18 4.28 3.16a1.2 1.2 0 0 0 1.88-.71l2.75-14.54a1.2 1.2 0 0 0-.48-1.31Zm-4.08 4.24-7.03 6.32-.28 2.68-1.15-3.57 8.46-5.43Z"/></svg>
            <span class="tg-badge-ping">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </span>
          </div>
        </div>

        <span class="tg-handle-pill ltr">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm4.71 7.71-5.25 5.25a1 1 0 0 1-1.42 0l-2.75-2.75a1 1 0 1 1 1.42-1.42l2.04 2.05 4.54-4.55a1 1 0 1 1 1.42 1.42Z"/></svg>
          <span>${TELEGRAM_HANDLE}</span>
        </span>

        <h2 id="tgPopupTitle" class="tg-title">${escapeHtml(T('انضم لقناتنا على تلجرام'))}</h2>
        <p class="tg-sub">${escapeHtml(T('كن أول من يحصل على التحديثات الجديدة، الميزات الحصرية، وآخر أخبار Progress Plus.'))}</p>

        <div class="tg-perks">
          <div class="tg-perk">
            <span class="tg-perk-ico" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            </span>
            <span class="tg-perk-lbl">${escapeHtml(T('تحديثات فورية'))}</span>
          </div>
          <div class="tg-perk">
            <span class="tg-perk-ico" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>
            </span>
            <span class="tg-perk-lbl">${escapeHtml(T('ميزات جديدة'))}</span>
          </div>
          <div class="tg-perk">
            <span class="tg-perk-ico" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
            </span>
            <span class="tg-perk-lbl">${escapeHtml(T('دعم سريع'))}</span>
          </div>
        </div>

        <button type="button" class="btn btn-primary tg-cta" data-action="join-telegram-channel">
          ${SHEET_ICONS.telegram}
          <span>${escapeHtml(T('انضم للقناة الآن'))}</span>
        </button>

        <div class="tg-foot-actions">
          <button type="button" class="btn btn-soft btn-sm tg-later-btn" data-action="snooze-telegram-popup">${escapeHtml(T('لاحقاً'))}</button>
          <button type="button" class="tg-never-btn" data-action="dismiss-telegram-popup">${escapeHtml(T('لا تُظهر مجدداً'))}</button>
        </div>
      </div>
    `;
    ov.classList.remove('hidden');
  }

  function closeTelegramPopup() {
    const ov = App.$('telegramOverlay');
    if (!ov) return;
    ov.classList.add('hidden');
    ov.innerHTML = '';
  }

  let tgPromptTimer = null;
  function maybeShowTelegramPopup({ delayMs = 1500 } = {}) {
    clearTimeout(tgPromptTimer);
    tgPromptTimer = setTimeout(() => {
      const { $, state, ui } = App;
      if (!state || !state.session || !state.session.token) return;
      if (state.telegramJoined || state.telegramDismissed) return;
      if (Date.now() < Number(state.telegramSnoozeUntil || 0)) return;
      if (ui.forceUpdateActive || ui.sheetLocked) return;
      const sheet = $('sheetBackdrop');
      if (sheet && !sheet.classList.contains('hidden')) return;
      const upd = $('updateOverlay');
      if (upd && !upd.classList.contains('hidden')) return;
      openTelegramPopup();
    }, delayMs);
  }

  function openBatteryOptSheet() {
    const { escapeHtml, openSheet } = App;
    openSheet(`
      <div class="feature-sheet-hero is-amber" aria-hidden="true">${SHEET_ICONS.battery}</div>
      <div class="feature-sheet-title">${escapeHtml(T('إيقاف قيود البطارية في الخلفية'))}</div>
      <p class="feature-sheet-sub">${escapeHtml(T('لضمان عمل Progress Plus بكفاءة حتى عند قفل الهاتف، اختر «السماح / بدون قيود» في الخطوة التالية:'))}</p>
      <div class="feature-benefit-list">
        <div class="feature-benefit-item">
          <span class="feature-benefit-ico" aria-hidden="true">${SHEET_ICONS.checkCircle}</span>
          <span>${escapeHtml(T('وصول تنبيهات منع التبذير في وقتها الدقيق'))}</span>
        </div>
        <div class="feature-benefit-item">
          <span class="feature-benefit-ico" aria-hidden="true">${SHEET_ICONS.checkCircle}</span>
          <span>${escapeHtml(T('تنفيذ الحجز التلقائي للوجبات دون تأخير'))}</span>
        </div>
        <div class="feature-benefit-item">
          <span class="feature-benefit-ico" aria-hidden="true">${SHEET_ICONS.checkCircle}</span>
          <span>${escapeHtml(T('تذكيرات الحصص والامتحانات والحافلات بانتظام'))}</span>
        </div>
      </div>
      <div class="stack" style="gap:8px;margin-top:14px">
        <button type="button" class="btn btn-primary" data-action="open-battery-opt">${escapeHtml(T('إطفاء قيود البطارية الآن'))}</button>
        <div class="btn-row">
          <button type="button" class="btn btn-soft btn-sm" style="flex:1" data-action="snooze-battery-prompt">${escapeHtml(T('لاحقاً'))}</button>
          <button type="button" class="btn btn-soft btn-sm" style="flex:1" data-action="dismiss-battery-prompt">${escapeHtml(T('تم التفعيل مسبقاً'))}</button>
        </div>
      </div>
    `);
  }

  let batPromptTimer = null;
  function maybePromptBatteryOptimization({ delayMs = 2400, force = false } = {}) {
    clearTimeout(batPromptTimer);
    batPromptTimer = setTimeout(async () => {
      const { $, state, ui } = App;
      if (!state || !state.session || !state.session.token) return;
      if (!force) {
        if (state.batteryPromptDismissed) return;
        if (Date.now() < Number(state.batteryPromptSnoozeUntil || 0)) return;
        if (!state.localNotifEnabled && !(state.autoMeals && state.autoMeals.enabled)) return;
      }
      if (ui.forceUpdateActive || ui.sheetLocked) return;
      const sheet = $('sheetBackdrop');
      if (sheet && !sheet.classList.contains('hidden')) return;
      const tg = $('telegramOverlay');
      if (tg && !tg.classList.contains('hidden')) return;
      const upd = $('updateOverlay');
      if (upd && !upd.classList.contains('hidden')) return;

      const diag = await App.collectNotifDiagnostics();
      if (!force && (!diag.isNative || !diag.batterySupported || diag.batteryIgnoring)) return;
      openBatteryOptSheet();
    }, delayMs);
  }

  function openQuickRenewSessionSheet(needs2FA = false) {
    const { escapeHtml, state, openSheet } = App;
    const savedUser = (state.session && (state.session.username || state.session.userName || state.session.uuid)) || '';
    openSheet(`
      <div class="feature-sheet-hero is-accent" aria-hidden="true">${SHEET_ICONS.lock}</div>
      <div class="feature-sheet-title">${escapeHtml(T('تجديد الجلسة السريع'))}</div>
      <p class="feature-sheet-sub">${escapeHtml(T('انتهت صلاحية جلسة PROGRES — أعد إدخال كلمة المرور (ورمز 2FA إن كان مفعّلاً) لمتابعة عملك دون فقدان بياناتك.'))}</p>
      <form id="renewSessionForm" class="stack" style="margin-top:12px">
        <div class="field">
          <label for="renewUser">${escapeHtml(T('رقم التسجيل'))}</label>
          <input id="renewUser" class="input ltr" type="text" value="${escapeHtml(savedUser)}" required />
        </div>
        <div class="field">
          <label for="renewPass">${escapeHtml(T('كلمة المرور'))}</label>
          <input id="renewPass" class="input ltr" type="password" autocomplete="current-password" required />
        </div>
        <div id="renewOtpWrap" class="field ${needs2FA ? '' : 'hidden'}">
          <label for="renewOtp">${escapeHtml(T('رمز المصادقة الثنائية (2FA)'))}</label>
          <input id="renewOtp" class="input ltr" type="text" inputmode="numeric" maxlength="8" autocomplete="one-time-code" placeholder="000000" />
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-soft btn-sm" style="flex:1" data-action="close-sheet">${escapeHtml(T('لاحقاً'))}</button>
          <button id="btnRenewSubmit" type="submit" class="btn btn-primary btn-sm" style="flex:1.5">${escapeHtml(T('تجديد الجلسة'))}</button>
        </div>
      </form>
    `);
  }

  Object.assign(App, {
    TELEGRAM_CHANNEL_URL,
    TELEGRAM_SNOOZE_MS,
    refreshNotifDiagUI,
    openAccountSheet,
    openPolicySheet,
    openNotifsSheet,
    openAppealSheet,
    openAddClassSheet,
    openAddExamSheet,
    openAddBusSheet,
    openTelegramPopup,
    closeTelegramPopup,
    openTelegramChannel,
    maybeShowTelegramPopup,
    openBatteryOptSheet,
    maybePromptBatteryOptimization,
    openQuickRenewSessionSheet
  });
})(window);
