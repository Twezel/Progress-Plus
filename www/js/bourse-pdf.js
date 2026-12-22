(function (global) {
  'use strict';

  const App = global.WebetuApp;

  const PARENT_JOBS = [
    { id: 'salaried', label: 'أجير / موظف', sub: 'كشف الراتب السنوي' },
    { id: 'merchant', label: 'تاجر / حرفي / مهنة حرة', sub: 'تصريح الدخل C20' },
    { id: 'retired', label: 'متقاعد', sub: 'كشف المعاش السنوي CNR/CASNOS' },
    { id: 'unemployed', label: 'عاطل / ماكثة بالبيت', sub: 'شهادة عدم العمل مطبوعة بالحاسوب' },
    { id: 'mesrs', label: 'عامل بقطاع التعليم العالي', sub: 'شهادة عمل سارية (MESRS/ONOU)' },
    { id: 'farmer', label: 'فلاح', sub: 'بطاقة الفلاح + وثيقة الدخل' },
    { id: 'abroad', label: 'عامل / مقيم بالخارج', sub: 'تصريح دخل قنصلي / كشف راتب' }
  ];

  const SPOUSE_JOBS = [
    { id: 'student', label: 'طالب(ة) جامعي(ة) أيضاً', sub: 'شهادة التسجيل الجامعي' },
    ...PARENT_JOBS
  ];

  const PDF_ICONS = {
    doc: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="15" x2="15" y2="15"/><line x1="9" y1="11" x2="13" y2="11"/></svg>',
    plus: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    rotate: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
    up: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
    down: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    trash: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
    check: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    share: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    back: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    edit: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>'
  };

  function detectStudentOver28() {
    try {
      const info = typeof App.getStudentDisplay === 'function' ? App.getStudentDisplay() : {};
      const raw = String(info.birth || '').trim();
      const m = raw.match(/(\d{4})-(\d{2})-(\d{2})/) || raw.match(/(\d{2})\/(\d{2})\/(\d{4})/);
      if (!m) return false;
      const year = m[1].length === 4 ? Number(m[1]) : Number(m[3]);
      const month = Number(m[2]) - 1;
      const day = m[1].length === 4 ? Number(m[3]) : Number(m[1]);
      if (!year || year < 1950) return false;
      const now = new Date();
      let age = now.getFullYear() - year;
      if (now.getMonth() < month || (now.getMonth() === month && now.getDate() < day)) age--;
      return age > 28;
    } catch (_) {
      return false;
    }
  }

  function defaultWizardAnswers() {
    return {
      studentType: 'new',       // 'new' | 'returning' | 'transfer' | 'appeal'
      bacMode: 'regular',       // 'regular' | 'free' (for new students)
      over28: detectStudentOver28(),
      married: false,
      hasIncomeOrAnem: false,
      bornAbroad: false,
      spouseJob: 'unemployed',  // used when married === true
      parentsStatus: 'both_alive', // 'both_alive' | 'divorced' | 'father_deceased' | 'mother_deceased' | 'both_deceased'
      custodian: 'mother',      // 'mother' | 'father' (when divorced)
      fatherJob: 'salaried',
      motherJob: 'unemployed'
    };
  }

  const builderState = {
    mode: 'wizard',       // 'wizard' | 'builder'
    step: 1,              // 1..4 inside wizard
    answers: defaultWizardAnswers(),
    answersInitialized: false,
    pages: [],            // [{ id, slotId, group, label, dataUrl, rotateDeg, origW, origH }]
    sizePreset: '1mb',    // '1mb' | '2mb'
    exportScope: 'all',   // 'all' | 'income_only'
    enhanceDoc: true,
    fileName: '',
    generating: false,
    lastPdfSizeBytes: 0,
    lastPdfPageCount: 0,
    pendingSlotId: 'extra',
    pendingSlotGroup: 'other',
    pendingSlotLabel: 'وثيقة إضافية'
  };

  // ====== Rules Engine: Official Algerian ONOU / E-MINHA Dossier Computation ======
  function docsForPersonJob(jobId, personRoleLabel, prefixId) {
    const out = [];
    if (jobId === 'salaried') {
      out.push({
        id: `${prefixId}_salary`,
        group: 'income',
        label: `كشف الراتب السنوي (${personRoleLabel})`,
        hint: 'Relevé des émoluments من مؤسسة العمل',
        required: true
      });
    } else if (jobId === 'merchant') {
      out.push({
        id: `${prefixId}_c20`,
        group: 'income',
        label: `تصريح الدخل الصافي السنوي C20 (${personRoleLabel})`,
        hint: 'من مفتشية الضرائب (مصفّى وحديث)',
        required: true
      });
      out.push({
        id: `${prefixId}_rc`,
        group: 'income',
        label: `نسخة السجل التجاري / بطاقة الحرفي (${personRoleLabel})`,
        hint: 'احتياطي حسب المديرية الولائية',
        required: false
      });
    } else if (jobId === 'retired') {
      out.push({
        id: `${prefixId}_pension`,
        group: 'income',
        label: `كشف المعاش السنوي (${personRoleLabel})`,
        hint: 'من الصندوق الوطني للتقاعد CNR أو CASNOS أو التقاعد العسكري',
        required: true
      });
    } else if (jobId === 'unemployed') {
      out.push({
        id: `${prefixId}_nonwork`,
        group: 'income',
        label: `شهادة عدم العمل مطبوعة بالحاسوب (${personRoleLabel})`,
        hint: 'من البلدية — تُرفض الشهادة المكتوبة بخط اليد!',
        required: true
      });
      out.push({
        id: `${prefixId}_nonaffil`,
        group: 'income',
        label: `شهادة عدم الانتساب CNAS/CASNOS أو عدم الخضوع للضريبة (${personRoleLabel})`,
        hint: 'احتياطي (بعض المديريات تطلبها في الطعون أو التحقق)',
        required: false
      });
    } else if (jobId === 'mesrs') {
      out.push({
        id: `${prefixId}_mesrs_work`,
        group: 'income',
        label: `شهادة عمل بقطاع التعليم العالي (${personRoleLabel})`,
        hint: 'سارية المفعول من المؤسسة الجامعية أو المديرية',
        required: true
      });
    } else if (jobId === 'farmer') {
      out.push({
        id: `${prefixId}_farmer_card`,
        group: 'income',
        label: `بطاقة الفلاح + وثيقة الدخل C20 (${personRoleLabel})`,
        hint: 'من الغرفة الفلاحية ومفتشية الضرائب',
        required: true
      });
    } else if (jobId === 'abroad') {
      out.push({
        id: `${prefixId}_abroad`,
        group: 'income',
        label: `تصريح بالدخل من القنصلية أو كشف راتب بالخارج (${personRoleLabel})`,
        hint: 'مرفق بنسخة من بطاقة الإقامة بالخارج',
        required: true
      });
    } else if (jobId === 'student') {
      out.push({
        id: `${prefixId}_student_cert`,
        group: 'income',
        label: `شهادة التسجيل الجامعي (${personRoleLabel})`,
        hint: 'تُثبت أن الزوج(ة) طالب(ة) أيضاً ولا يتقاضى أجراً',
        required: true
      });
    }
    return out;
  }

  function computePersonalizedDossier(ans) {
    const docs = [];
    const alerts = [];

    // 1. Critical eligibility alerts
    if (ans.hasIncomeOrAnem) {
      alerts.push({
        tone: 'danger',
        title: 'تنبيه مانع للاستفادة من المنحة',
        text: 'يُمنع قانوناً الجمع بين المنحة الجامعية وبين منصب عمل مأجور (CNAS/CASNOS) أو منحة البطالة (ANEM). بسبب الربط الرقمي الآلي يُرفض الملف إلا بعد توقيف الاشتراك/منحة البطالة.'
      });
    }
    if (ans.over28) {
      alerts.push({
        tone: 'warn',
        title: 'ملاحظة بخصوص السن فوق 28 سنة',
        text: 'تتشدد بعض مديريات الخدمات الجامعية في شرط السن (≤ 28 سنة عند التسجيل) أو تتطلب إثبات عدم العمل وعدم الانتساب للضمان الاجتماعي (CNAS/CASNOS). تأكد من شروط مديرية ولايتك.'
      });
    }

    // 2. Base student documents by registration status
    if (ans.studentType === 'new') {
      docs.push({
        id: 'ccp',
        group: 'base',
        label: 'صك بريدي مشطوب (Chèque CCP barré)',
        hint: 'باسم الطالب شخصياً حصراً (أو وصل فتح حساب CCP باسم الطالب)',
        required: true
      });
      docs.push({
        id: 'bac_notes',
        group: 'base',
        label: 'كشف نقاط شهادة البكالوريا',
        hint: 'نسخة واضحة من كشف النقاط الأصلي',
        required: true
      });
      docs.push({
        id: 'enrol_cert',
        group: 'base',
        label: 'شهادة التسجيل الجامعي للسنة الجارية',
        hint: 'بعد تأكيد التسجيل ودفع الحقوق في PROGRES',
        required: true
      });
      if (ans.bacMode === 'free') {
        docs.push({
          id: 'free_honor',
          group: 'base',
          label: 'تصريح شرفي مصادق عليه (مترشح حر)',
          hint: 'يثبت عدم الحصول على بكالوريا سابقة كمتمدرس أو التصريح بها',
          required: true
        });
        docs.push({
          id: 'student_nonaffil',
          group: 'base',
          label: 'شهادة عدم الانتساب للطالب (CNAS + CASNOS)',
          hint: 'تُستخرج إلكترونياً من elhanaa.cnas.dz و damancom.casnos.dz',
          required: true
        });
      }
    } else if (ans.studentType === 'returning') {
      docs.push({
        id: 'enrol_cert',
        group: 'base',
        label: 'شهادة التسجيل / إعادة التسجيل للسنة الجارية',
        hint: 'الشهادة المدرسية الجديدة بعد تأكيد التسجيل البيداغوجي',
        required: true
      });
      docs.push({
        id: 'prev_success',
        group: 'base',
        label: 'شهادة النجاح / كشف نقاط السنة الماضية',
        hint: 'مطلوبة خاصةً عند الانتقال للماستر 1 أو بعد سنة إعادة',
        required: true
      });
      docs.push({
        id: 'ccp',
        group: 'base',
        label: 'صك بريدي مشطوب (CCP) باسم الطالب',
        hint: 'مطلوب فقط إذا غيّرت حسابك البريدي أو عند الانتقال لطور جديد',
        required: false
      });
    } else if (ans.studentType === 'transfer') {
      docs.push({
        id: 'transfer_req',
        group: 'base',
        label: 'طلب خطي لتحويل ملف المنحة',
        hint: 'موجّه إلى مصلحة المنح بمديرية الخدمات الجامعية الجديدة',
        required: true
      });
      docs.push({
        id: 'enrol_cert',
        group: 'base',
        label: 'شهادة التسجيل بالمؤسسة الجامعية الجديدة',
        hint: 'نسخة مصادق عليها أو مستخرجة من PROGRES',
        required: true
      });
      docs.push({
        id: 'ccp',
        group: 'base',
        label: 'صك بريدي مشطوب (CCP) باسم الطالب',
        hint: 'لتفادي أي تأخر في صب المنحة بعد التحويل',
        required: true
      });
    } else if (ans.studentType === 'appeal') {
      docs.push({
        id: 'appeal_reason',
        group: 'base',
        label: 'الوثيقة المصحّحة سبب الرفض في E-MINHA',
        hint: 'راجع سبب الرفض في «طلباتي» وارفع الوثيقة الصحيحة بوضوح',
        required: true
      });
      docs.push({
        id: 'ccp',
        group: 'base',
        label: 'صك بريدي مشطوب (CCP) باسم الطالب',
        hint: 'أرفقه إذا كان سبب الرفض مرتبطاً برقم الحساب البريدي',
        required: false
      });
    }

    // Extra student-level docs
    if (ans.over28) {
      if (!docs.some(d => d.id === 'student_nonaffil')) {
        docs.push({
          id: 'student_nonaffil',
          group: 'base',
          label: 'شهادة عدم الانتساب للطالب (CNAS + CASNOS)',
          hint: 'مطلوبة للطلبة فوق 28 سنة لإثبات عدم ممارسة عمل مأجور',
          required: true
        });
      }
      docs.push({
        id: 'student_nonwork',
        group: 'base',
        label: 'شهادة عدم العمل للطالب (مطبوعة بالحاسوب)',
        hint: 'من البلدية — تُثبت عدم وجود دخل خاص للطالب',
        required: true
      });
    }

    if (ans.bornAbroad) {
      docs.push({
        id: 'nationality',
        group: 'base',
        label: 'شهادة الجنسية الجزائرية',
        hint: 'مطلوبة للمولودين بالخارج أو لأبوين مولودين بالخارج',
        required: true
      });
    }

    // 3. Family & Income documents
    if (ans.married) {
      docs.push({
        id: 'marriage_cert',
        group: 'income',
        label: 'نسخة من عقد الزواج (أو الدفتر العائلي)',
        hint: 'تثبت الحالة العائلية للطالب المتزوج/المتزوجة',
        required: true
      });
      docs.push(...docsForPersonJob(ans.spouseJob, 'الزوج/الزوجة', 'spouse'));
      if (ans.spouseJob === 'student') {
        alerts.push({
          tone: 'ok',
          title: 'استفادة الزوجين الطالبين معاً',
          text: 'يمكن للزوج والزوجة الطالبين الاستفادة من المنحة معاً بشرط عدم تقاضي أي منهما راتباً أو منحة بطالة.'
        });
      }
    } else if (ans.parentsStatus === 'both_deceased') {
      docs.push({
        id: 'father_death',
        group: 'income',
        label: 'شهادة وفاة الأب',
        hint: 'من البلدية',
        required: true
      });
      docs.push({
        id: 'mother_death',
        group: 'income',
        label: 'شهادة وفاة الأم',
        hint: 'من البلدية',
        required: true
      });
      alerts.push({
        tone: 'ok',
        title: 'استفادة كاملة 100% (يتيم الأبوين)',
        text: 'تكفي شهادتا الوفاة للاستفادة من القيمة الكاملة للمنحة دون الحاجة لوثائق دخل الأولياء.'
      });
    } else if (ans.parentsStatus === 'divorced') {
      docs.push({
        id: 'divorce_judgment',
        group: 'income',
        label: 'نسخة من الحكم القضائي للطلاق (يبيّن الحاضن)',
        hint: 'من المحكمة — تُقبل وثيقة دخل الولي الحاضن فقط',
        required: true
      });
      const isMom = ans.custodian === 'mother';
      const job = isMom ? ans.motherJob : ans.fatherJob;
      const roleLbl = isMom ? 'الأم الحاضنة' : 'الأب الحاضن';
      docs.push(...docsForPersonJob(job, roleLbl, isMom ? 'mother' : 'father'));
    } else if (ans.parentsStatus === 'father_deceased') {
      docs.push({
        id: 'father_death',
        group: 'income',
        label: 'شهادة وفاة الأب',
        hint: 'من البلدية',
        required: true
      });
      docs.push(...docsForPersonJob(ans.motherJob, 'الأم', 'mother'));
    } else if (ans.parentsStatus === 'mother_deceased') {
      docs.push({
        id: 'mother_death',
        group: 'income',
        label: 'شهادة وفاة الأم',
        hint: 'من البلدية',
        required: true
      });
      docs.push(...docsForPersonJob(ans.fatherJob, 'الأب', 'father'));
    } else {
      // Both alive & married
      const oneIsMesrs = ans.fatherJob === 'mesrs' || ans.motherJob === 'mesrs';
      if (oneIsMesrs) {
        alerts.push({
          tone: 'ok',
          title: 'أبناء عمال قطاع التعليم العالي',
          text: 'يكفي تقديم شهادة عمل سارية المفعول للولي العامل بقطاع التعليم العالي (MESRS/ONOU)، وتُعفى عادةً من باقي وثائق الدخل الأخرى.'
        });
        if (ans.fatherJob === 'mesrs') {
          docs.push(...docsForPersonJob('mesrs', 'الأب', 'father'));
        }
        if (ans.motherJob === 'mesrs') {
          docs.push(...docsForPersonJob('mesrs', 'الأم', 'mother'));
        }
      } else {
        docs.push(...docsForPersonJob(ans.fatherJob, 'الأب', 'father'));
        docs.push(...docsForPersonJob(ans.motherJob, 'الأم', 'mother'));
      }
    }

    // Always add a helpful reminder about the 2026 official income ceiling unless orphan/MESRS
    if (!alerts.some(a => a.tone === 'danger' || a.tone === 'ok')) {
      alerts.push({
        tone: 'info',
        title: 'سقف الدخل المعتمد (تحديث 2026)',
        text: 'قيمة المنحة 2000 دج/شهر (6000 دج كل ثلاثي) بشرط ألا يتجاوز صافي دخل الأولياء المجمّع 10 مرات الأجر الأدنى (240,000 دج/شهر حسب مرسوم 26-01).'
      });
    }

    return { docs, alerts };
  }

  function getDefaultFileName(scope = 'all') {
    const info = typeof App.getStudentDisplay === 'function' ? App.getStudentDisplay() : {};
    const mat = String(info.matricule || '').replace(/[^a-zA-Z0-9_-]/g, '');
    const prefix = scope === 'income_only' ? 'Revenus_Bourse' : 'Dossier_Bourse';
    return mat ? `${prefix}_${mat}.pdf` : `${prefix}.pdf`;
  }

  function sanitizePdfFileName(raw) {
    let name = String(raw || '').trim().replace(/[\\/:*?"<>|]+/g, '_');
    if (!name) name = getDefaultFileName(builderState.exportScope);
    if (!/\.pdf$/i.test(name)) name += '.pdf';
    return name;
  }

  function formatBytesAr(bytes) {
    if (!bytes || bytes <= 0) return '0 KB';
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  // ====== Pure-JS Zero-Dependency Standards-Compliant PDF 1.4 Generator ======
  function strToAsciiBytes(str) {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
    return out;
  }

  function concatUint8Arrays(chunks) {
    let total = 0;
    for (let i = 0; i < chunks.length; i++) total += chunks[i].length;
    const merged = new Uint8Array(total);
    let offset = 0;
    for (let i = 0; i < chunks.length; i++) {
      merged.set(chunks[i], offset);
      offset += chunks[i].length;
    }
    return merged;
  }

  function base64ToUint8Array(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function uint8ArrayToBase64(bytes) {
    let bin = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
      const slice = bytes.subarray(i, Math.min(i + step, bytes.length));
      bin += String.fromCharCode.apply(null, slice);
    }
    return btoa(bin);
  }

  function buildA4PdfBytes(jpegPages) {
    if (!Array.isArray(jpegPages) || !jpegPages.length) {
      throw new Error('لا توجد صور لإنشاء الملف');
    }

    const A4_W = 595.28;
    const A4_H = 841.89;
    const MARGIN = 24;
    const maxDrawW = A4_W - MARGIN * 2;
    const maxDrawH = A4_H - MARGIN * 2;

    const parts = [];
    let byteLen = 0;
    const pushBytes = (arr) => { parts.push(arr); byteLen += arr.length; };
    const pushStr = (s) => pushBytes(strToAsciiBytes(s));

    pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    const objOffsets = [0];
    const n = jpegPages.length;
    const pageObjIds = [];
    for (let i = 0; i < n; i++) pageObjIds.push(3 + i * 3);

    objOffsets[1] = byteLen;
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    objOffsets[2] = byteLen;
    pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map(id => `${id} 0 R`).join(' ')}] /Count ${n} >>\nendobj\n`);

    for (let i = 0; i < n; i++) {
      const pg = jpegPages[i];
      const pageId = 3 + i * 3;
      const imgId = pageId + 1;
      const contentId = pageId + 2;

      const imgW = Math.max(1, Number(pg.width) || 1);
      const imgH = Math.max(1, Number(pg.height) || 1);
      const scale = Math.min(maxDrawW / imgW, maxDrawH / imgH);
      const drawW = +(imgW * scale).toFixed(2);
      const drawH = +(imgH * scale).toFixed(2);
      const x = +((A4_W - drawW) / 2).toFixed(2);
      const y = +((A4_H - drawH) / 2).toFixed(2);

      objOffsets[pageId] = byteLen;
      pushStr(
        `${pageId} 0 obj\n` +
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_W} ${A4_H}] ` +
        `/Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\n` +
        `endobj\n`
      );

      objOffsets[imgId] = byteLen;
      pushStr(
        `${imgId} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.jpegBytes.length} >>\n` +
        `stream\n`
      );
      pushBytes(pg.jpegBytes);
      pushStr('\nendstream\nendobj\n');

      const streamCmd = `q\n${drawW} 0 0 ${drawH} ${x} ${y} cm\n/Im0 Do\nQ\n`;
      const streamBytes = strToAsciiBytes(streamCmd);
      objOffsets[contentId] = byteLen;
      pushStr(`${contentId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`);
      pushBytes(streamBytes);
      pushStr('endstream\nendobj\n');
    }

    const totalObjs = 3 + n * 3;
    const xrefOffset = byteLen;
    pushStr(`xref\n0 ${totalObjs}\n`);
    pushStr('0000000000 65535 f \n');
    for (let id = 1; id < totalObjs; id++) {
      const offStr = String(objOffsets[id] || 0).padStart(10, '0');
      pushStr(`${offStr} 00000 n \n`);
    }
    pushStr(
      `trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\n` +
      `startxref\n${xrefOffset}\n%%EOF\n`
    );

    return concatUint8Arrays(parts);
  }

  // ====== Image Loading, Rotation & Document Enhancement via Canvas ======
  function loadImageEl(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('تعذّر قراءة إحدى الصور'));
      img.src = src;
    });
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('تعذّر تحميل الملف'));
      reader.readAsDataURL(file);
    });
  }

  async function renderPageToJpeg(page, { maxDim = 1280, quality = 0.78, enhanceDoc = true } = {}) {
    const img = await loadImageEl(page.dataUrl);
    const deg = ((Number(page.rotateDeg) || 0) % 360 + 360) % 360;
    const swap = deg === 90 || deg === 270;
    const srcW = img.naturalWidth || img.width || 1000;
    const srcH = img.naturalHeight || img.height || 1400;
    const rotW = swap ? srcH : srcW;
    const rotH = swap ? srcW : srcH;

    const scale = Math.min(1, maxDim / Math.max(rotW, rotH));
    const outW = Math.max(1, Math.round(rotW * scale));
    const outH = Math.max(1, Math.round(rotH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, outW, outH);

    if (enhanceDoc && typeof ctx.filter === 'string') {
      ctx.filter = 'contrast(1.18) brightness(1.05) saturate(0.82)';
    }

    ctx.save();
    ctx.translate(outW / 2, outH / 2);
    if (deg) ctx.rotate((deg * Math.PI) / 180);
    const drawW = swap ? outH : outW;
    const drawH = swap ? outW : outH;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const b64 = dataUrl.split(',')[1] || '';
    return {
      jpegBytes: base64ToUint8Array(b64),
      width: outW,
      height: outH
    };
  }

  function getPagesForCurrentScope() {
    if (builderState.exportScope === 'income_only') {
      return builderState.pages.filter(p => p.group === 'income');
    }
    return builderState.pages;
  }

  async function buildOptimizedPdf(pagesToExport) {
    const targetBytes = builderState.sizePreset === '2mb'
      ? Math.floor(1.92 * 1024 * 1024)
      : Math.floor(0.95 * 1024 * 1024);

    const ladder = builderState.sizePreset === '2mb'
      ? [
          { maxDim: 1480, quality: 0.82 },
          { maxDim: 1280, quality: 0.72 },
          { maxDim: 1120, quality: 0.60 },
          { maxDim: 960, quality: 0.50 },
          { maxDim: 820, quality: 0.40 }
        ]
      : [
          { maxDim: 1240, quality: 0.74 },
          { maxDim: 1080, quality: 0.62 },
          { maxDim: 940, quality: 0.52 },
          { maxDim: 820, quality: 0.42 },
          { maxDim: 720, quality: 0.34 }
        ];

    let pdfBytes = null;
    for (let i = 0; i < ladder.length; i++) {
      const step = ladder[i];
      const rendered = [];
      for (let p = 0; p < pagesToExport.length; p++) {
        rendered.push(await renderPageToJpeg(pagesToExport[p], {
          maxDim: step.maxDim,
          quality: step.quality,
          enhanceDoc: builderState.enhanceDoc
        }));
      }
      pdfBytes = buildA4PdfBytes(rendered);
      if (pdfBytes.length <= targetBytes || i === ladder.length - 1) {
        break;
      }
    }
    return pdfBytes;
  }

  async function saveOrSharePdf(pdfBytes, fileName) {
    const { showToast } = App;
    const base64Data = uint8ArrayToBase64(pdfBytes);
    const cap = global.Capacitor;
    const plugins = cap && cap.Plugins;

    if (plugins && plugins.Filesystem && typeof plugins.Filesystem.writeFile === 'function') {
      try {
        try {
          await plugins.Filesystem.writeFile({
            path: `Progress-Plus/${fileName}`,
            data: base64Data,
            directory: 'DOCUMENTS',
            recursive: true
          });
        } catch (_) {}

        const cacheRes = await plugins.Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: 'CACHE'
        });
        const fileUri = cacheRes && cacheRes.uri;
        if (fileUri && plugins.Share && typeof plugins.Share.share === 'function') {
          await plugins.Share.share({
            title: fileName,
            text: 'ملف المنحة الجامعية PDF — Progress Plus',
            files: [fileUri],
            dialogTitle: 'حفظ أو مشاركة ملف PDF'
          });
          showToast(`تم تجهيز الملف (${formatBytesAr(pdfBytes.length)}) وحفظه في المستندات`, 'ok');
          return;
        }
        showToast(`تم حفظ الملف في Documents/Progress-Plus (${formatBytesAr(pdfBytes.length)})`, 'ok');
        return;
      } catch (err) {
        const msg = String((err && err.message) || '');
        if (/cancel/i.test(msg)) {
          showToast(`تم حفظ الملف في المستندات (${formatBytesAr(pdfBytes.length)})`, 'ok');
          return;
        }
      }
    }

    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    try {
      const file = new File([blob], fileName, { type: 'application/pdf' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: fileName });
        showToast(`تمت مشاركة ملف PDF (${formatBytesAr(pdfBytes.length)})`, 'ok');
        URL.revokeObjectURL(url);
        return;
      }
    } catch (_) {}

    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast(`تم تنزيل ${fileName} (${formatBytesAr(pdfBytes.length)})`, 'ok');
  }

  // ====== Interactive Wizard + Dossier Builder Rendering ======
  function triggerFilePicker(slotId, slotGroup, slotLabel) {
    const inp = App.$('bourseFileInput');
    if (!inp) return;
    builderState.pendingSlotId = slotId || 'extra';
    builderState.pendingSlotGroup = slotGroup || 'other';
    builderState.pendingSlotLabel = slotLabel || 'وثيقة إضافية';
    inp.value = '';
    inp.click();
  }

  async function handleFilesSelected(fileList) {
    const files = Array.from(fileList || []).filter(f => f && /^image\//i.test(f.type || 'image/jpeg'));
    if (!files.length) return;
    const maxTotal = 16;
    const remaining = maxTotal - builderState.pages.length;
    if (remaining <= 0) {
      App.showToast('الحد الأقصى 16 صفحة في ملف واحد', 'danger');
      return;
    }
    const toProcess = files.slice(0, remaining);
    for (const file of toProcess) {
      try {
        const rawUrl = await readFileAsDataUrl(file);
        const pre = await renderPageToJpeg({ dataUrl: rawUrl, rotateDeg: 0 }, { maxDim: 1600, quality: 0.86, enhanceDoc: false });
        const compactUrl = `data:image/jpeg;base64,${uint8ArrayToBase64(pre.jpegBytes)}`;
        builderState.pages.push({
          id: `pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          slotId: builderState.pendingSlotId,
          group: builderState.pendingSlotGroup,
          label: builderState.pendingSlotLabel,
          dataUrl: compactUrl,
          rotateDeg: 0,
          origW: pre.width,
          origH: pre.height
        });
      } catch (_) {
        App.showToast('تعذّر قراءة إحدى الصور المختارة', 'danger');
      }
    }
    builderState.lastPdfSizeBytes = 0;
    renderBoursePdfSheet();
  }

  function renderJobSelector(fieldKey, currentVal, jobsList, heading) {
    const { escapeHtml } = App;
    return `
      <div class="bourse-q-block">
        <div class="sm bold" style="margin-bottom:8px">${escapeHtml(heading)}</div>
        <div class="bourse-opt-grid">
          ${jobsList.map(j => `
            <button type="button" class="bourse-opt-card ${currentVal === j.id ? 'is-selected' : ''}" data-action="bourse-ans" data-key="${fieldKey}" data-val="${j.id}">
              <span class="sm bold">${escapeHtml(j.label)}</span>
              <span class="xs muted">${escapeHtml(j.sub)}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderWizardHtml() {
    const { escapeHtml } = App;
    const a = builderState.answers;
    const step = builderState.step;
    const totalSteps = a.married ? 3 : (a.parentsStatus === 'both_deceased' ? 3 : 4);
    const shownStep = Math.min(step, totalSteps);
    const pct = Math.round((shownStep / totalSteps) * 100);

    let bodyHtml = '';

    if (step === 1) {
      bodyHtml = `
        <div class="bourse-q-block">
          <div class="sm bold" style="margin-bottom:8px">ما هي وضعيتك الجامعية الحالية؟</div>
          <div class="bourse-opt-grid">
            <button type="button" class="bourse-opt-card ${a.studentType === 'new' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="studentType" data-val="new">
              <span class="sm bold">طالب جديد (بكالوريا جديدة)</span>
              <span class="xs muted">أول تسجيل للاستفادة من المنحة عبر E-MINHA</span>
            </button>
            <button type="button" class="bourse-opt-card ${a.studentType === 'returning' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="studentType" data-val="returning">
              <span class="sm bold">طالب قديم (تجديد / ماستر 1)</span>
              <span class="xs muted">تجديد المنحة السنوي أو انتقال لطور جديد</span>
            </button>
            <button type="button" class="bourse-opt-card ${a.studentType === 'transfer' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="studentType" data-val="transfer">
              <span class="sm bold">تحويل جامعي لولاية أخرى</span>
              <span class="xs muted">نقل ملف المنحة إلى مديرية خدمات جديدة</span>
            </button>
            <button type="button" class="bourse-opt-card ${a.studentType === 'appeal' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="studentType" data-val="appeal">
              <span class="sm bold">طعن إلكتروني (Recours)</span>
              <span class="xs muted">تصحيح ملف مرفوض أو ناقص في E-MINHA</span>
            </button>
          </div>
        </div>

        ${a.studentType === 'new' ? `
          <div class="bourse-q-block">
            <div class="sm bold" style="margin-bottom:8px">كيف تحصّلت على شهادة البكالوريا؟</div>
            <div class="bourse-yn-row">
              <button type="button" class="bourse-yn-btn ${a.bacMode === 'regular' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="bacMode" data-val="regular">طالب نظامي (متمدرس)</button>
              <button type="button" class="bourse-yn-btn ${a.bacMode === 'free' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="bacMode" data-val="free">مترشح حر / تعليم عن بُعد</button>
            </div>
          </div>
        ` : ''}
      `;
    } else if (step === 2) {
      bodyHtml = `
        <div class="bourse-q-block">
          <div class="sm bold" style="margin-bottom:8px">الحالة الاجتماعية للطالب</div>
          <div class="bourse-yn-row">
            <button type="button" class="bourse-yn-btn ${!a.married ? 'is-selected' : ''}" data-action="bourse-ans" data-key="married" data-val="false">أعزب / عزباء</button>
            <button type="button" class="bourse-yn-btn ${a.married ? 'is-selected' : ''}" data-action="bourse-ans" data-key="married" data-val="true">متزوج / متزوجة</button>
          </div>
        </div>

        <div class="bourse-q-block">
          <div class="sm bold" style="margin-bottom:8px">هل عمرك فوق 28 سنة؟</div>
          <div class="bourse-yn-row">
            <button type="button" class="bourse-yn-btn ${!a.over28 ? 'is-selected' : ''}" data-action="bourse-ans" data-key="over28" data-val="false">لا (28 سنة أو أقل)</button>
            <button type="button" class="bourse-yn-btn ${a.over28 ? 'is-selected' : ''}" data-action="bourse-ans" data-key="over28" data-val="true">نعم (فوق 28 سنة)</button>
          </div>
        </div>

        <div class="bourse-q-block">
          <div class="sm bold" style="margin-bottom:8px">هل تمارس عملاً مأجوراً أو تستفيد من منحة البطالة (ANEM)؟</div>
          <div class="bourse-yn-row">
            <button type="button" class="bourse-yn-btn ${!a.hasIncomeOrAnem ? 'is-selected' : ''}" data-action="bourse-ans" data-key="hasIncomeOrAnem" data-val="false">لا</button>
            <button type="button" class="bourse-yn-btn ${a.hasIncomeOrAnem ? 'is-selected' : ''}" data-action="bourse-ans" data-key="hasIncomeOrAnem" data-val="true">نعم</button>
          </div>
        </div>

        <div class="bourse-q-block">
          <div class="sm bold" style="margin-bottom:8px">هل أنت (أو أحد والديك) مولود خارج الجزائر؟</div>
          <div class="bourse-yn-row">
            <button type="button" class="bourse-yn-btn ${!a.bornAbroad ? 'is-selected' : ''}" data-action="bourse-ans" data-key="bornAbroad" data-val="false">لا</button>
            <button type="button" class="bourse-yn-btn ${a.bornAbroad ? 'is-selected' : ''}" data-action="bourse-ans" data-key="bornAbroad" data-val="true">نعم</button>
          </div>
        </div>
      `;
    } else if (step === 3) {
      if (a.married) {
        bodyHtml = renderJobSelector('spouseJob', a.spouseJob, SPOUSE_JOBS, 'ما هي الوضعية المهنية للزوج / الزوجة؟');
      } else {
        bodyHtml = `
          <div class="bourse-q-block">
            <div class="sm bold" style="margin-bottom:8px">الوضعية العائلية للوالدين</div>
            <div class="bourse-opt-grid">
              <button type="button" class="bourse-opt-card ${a.parentsStatus === 'both_alive' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="parentsStatus" data-val="both_alive">
                <span class="sm bold">الوالدان على قيد الحياة ومتزوجان</span>
                <span class="xs muted">تُرفق وثائق دخل الأب والأم معاً</span>
              </button>
              <button type="button" class="bourse-opt-card ${a.parentsStatus === 'divorced' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="parentsStatus" data-val="divorced">
                <span class="sm bold">الوالدان مطلّقان</span>
                <span class="xs muted">حكم الطلاق + وثيقة دخل الحاضن فقط</span>
              </button>
              <button type="button" class="bourse-opt-card ${a.parentsStatus === 'father_deceased' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="parentsStatus" data-val="father_deceased">
                <span class="sm bold">الأب متوفى (الأم على قيد الحياة)</span>
                <span class="xs muted">شهادة وفاة الأب + وثيقة دخل الأم</span>
              </button>
              <button type="button" class="bourse-opt-card ${a.parentsStatus === 'mother_deceased' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="parentsStatus" data-val="mother_deceased">
                <span class="sm bold">الأم متوفاة (الأب على قيد الحياة)</span>
                <span class="xs muted">شهادة وفاة الأم + وثيقة دخل الأب</span>
              </button>
              <button type="button" class="bourse-opt-card ${a.parentsStatus === 'both_deceased' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="parentsStatus" data-val="both_deceased">
                <span class="sm bold">الوالدان كلاهما متوفيان (يتيم الأبوين)</span>
                <span class="xs muted">شهادتا الوفاة فقط — منحة كاملة 100%</span>
              </button>
            </div>
          </div>

          ${a.parentsStatus === 'divorced' ? `
            <div class="bourse-q-block">
              <div class="sm bold" style="margin-bottom:8px">من هو الولي الحاضن في حكم الطلاق؟</div>
              <div class="bourse-yn-row">
                <button type="button" class="bourse-yn-btn ${a.custodian === 'mother' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="custodian" data-val="mother">الأم</button>
                <button type="button" class="bourse-yn-btn ${a.custodian === 'father' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="custodian" data-val="father">الأب</button>
              </div>
            </div>
          ` : ''}
        `;
      }
    } else if (step === 4) {
      if (a.parentsStatus === 'both_alive') {
        bodyHtml =
          renderJobSelector('fatherJob', a.fatherJob, PARENT_JOBS, 'الوضعية المهنية للأب') +
          renderJobSelector('motherJob', a.motherJob, PARENT_JOBS, 'الوضعية المهنية للأم');
      } else if (a.parentsStatus === 'divorced') {
        const isMom = a.custodian === 'mother';
        bodyHtml = renderJobSelector(
          isMom ? 'motherJob' : 'fatherJob',
          isMom ? a.motherJob : a.fatherJob,
          PARENT_JOBS,
          isMom ? 'الوضعية المهنية للأم الحاضنة' : 'الوضعية المهنية للأب الحاضن'
        );
      } else if (a.parentsStatus === 'father_deceased') {
        bodyHtml = renderJobSelector('motherJob', a.motherJob, PARENT_JOBS, 'الوضعية المهنية للأم');
      } else if (a.parentsStatus === 'mother_deceased') {
        bodyHtml = renderJobSelector('fatherJob', a.fatherJob, PARENT_JOBS, 'الوضعية المهنية للأب');
      }
    }

    const isLastStep = (step >= totalSteps);

    return `
      <div class="sheet-title">مساعد ملف المنحة الجامعية</div>
      <div class="bourse-progress-head">
        <span class="xs muted">الخطوة ${shownStep} من ${totalSteps} • تحديد وثائق حالتك بدقة</span>
        <span class="xs bold" style="color:var(--accent)">${pct}%</span>
      </div>
      <div class="bourse-progress-bar"><div class="bourse-progress-fill" style="width:${pct}%"></div></div>

      <div class="bourse-wiz-body">${bodyHtml}</div>

      <div class="hero-row" style="margin-top:16px">
        ${step > 1 ? `<button type="button" class="btn btn-soft" style="flex:0.42" data-action="bourse-wiz-prev">${PDF_ICONS.back}<span>السابق</span></button>` : ''}
        <button type="button" class="btn btn-primary" style="flex:1" data-action="${isLastStep ? 'bourse-wiz-finish' : 'bourse-wiz-next'}">
          <span>${isLastStep ? 'عرض وثائق ملفي وتجهيز PDF' : 'التالي'}</span>
        </button>
      </div>
    `;
  }

  function renderBuilderHtml() {
    const { escapeHtml } = App;
    const { docs, alerts } = computePersonalizedDossier(builderState.answers);
    const activePages = getPagesForCurrentScope();
    const totalPages = builderState.pages.length;
    const incomePagesCount = builderState.pages.filter(p => p.group === 'income').length;

    if (!builderState.fileName) builderState.fileName = getDefaultFileName(builderState.exportScope);

    const slotCounts = {};
    builderState.pages.forEach(p => { slotCounts[p.slotId] = (slotCounts[p.slotId] || 0) + 1; });

    const requiredDocs = docs.filter(d => d.required);
    const optionalDocs = docs.filter(d => !d.required);
    const reqCompleted = requiredDocs.filter(d => (slotCounts[d.id] || 0) > 0).length;
    const limitLabel = builderState.sizePreset === '2mb' ? '≤ 2 MB' : '≤ 1 MB';

    return `
      <div class="hero-row" style="margin-bottom:8px">
        <div class="sheet-title" style="margin:0;text-align:right">ملفك المخصّص (PDF)</div>
        <button type="button" class="btn btn-soft btn-xs" data-action="bourse-edit-quiz">${PDF_ICONS.edit}<span>تعديل الإجابات</span></button>
      </div>

      ${alerts.map(al => `
        <div class="bourse-alert bourse-alert-${al.tone}">
          <div class="sm bold">${escapeHtml(al.title)}</div>
          <div class="xs" style="margin-top:3px;line-height:1.55">${escapeHtml(al.text)}</div>
        </div>
      `).join('')}

      <div class="settings-section">
        <div class="hero-row" style="margin-bottom:8px">
          <div class="settings-sec-title" style="margin:0">1. الوثائق المطلوبة لحالتك (${reqCompleted}/${requiredDocs.length})</div>
          ${reqCompleted === requiredDocs.length && requiredDocs.length ? `<span class="tag tag-ok">مكتمل ✓</span>` : ''}
        </div>
        <div class="bourse-checklist">
          ${requiredDocs.map(doc => {
            const cnt = slotCounts[doc.id] || 0;
            const done = cnt > 0;
            return `
              <button type="button" class="bourse-slot ${done ? 'is-done' : ''}" data-action="bourse-pick-slot" data-slot-id="${doc.id}" data-slot-group="${doc.group}" data-slot-label="${escapeHtml(doc.label)}">
                <span class="bourse-slot-ico">${done ? PDF_ICONS.check : PDF_ICONS.plus}</span>
                <span class="bourse-slot-copy">
                  <span class="sm bold">${escapeHtml(doc.label)}</span>
                  <span class="xs muted">${escapeHtml(doc.hint)}</span>
                </span>
                ${done ? `<span class="tag tag-ok">${cnt}</span>` : `<span class="tag">إضافة</span>`}
              </button>
            `;
          }).join('')}
        </div>

        ${optionalDocs.length ? `
          <div class="settings-sec-title" style="margin-top:12px">وثائق احتياطية / اختيارية</div>
          <div class="bourse-checklist">
            ${optionalDocs.map(doc => {
              const cnt = slotCounts[doc.id] || 0;
              const done = cnt > 0;
              return `
                <button type="button" class="bourse-slot ${done ? 'is-done' : ''}" data-action="bourse-pick-slot" data-slot-id="${doc.id}" data-slot-group="${doc.group}" data-slot-label="${escapeHtml(doc.label)}">
                  <span class="bourse-slot-ico">${done ? PDF_ICONS.check : PDF_ICONS.plus}</span>
                  <span class="bourse-slot-copy">
                    <span class="sm bold">${escapeHtml(doc.label)}</span>
                    <span class="xs muted">${escapeHtml(doc.hint)}</span>
                  </span>
                  ${done ? `<span class="tag tag-ok">${cnt}</span>` : `<span class="tag">اختياري</span>`}
                </button>
              `;
            }).join('')}
          </div>
        ` : ''}

        <button type="button" class="btn btn-soft btn-sm" style="margin-top:8px" data-action="bourse-pick-slot" data-slot-id="extra" data-slot-group="other" data-slot-label="وثيقة إضافية">
          ${PDF_ICONS.plus}<span>إضافة وثيقة أخرى (أو عدة صور دفعة واحدة)</span>
        </button>
      </div>

      ${totalPages ? `
        <div class="settings-section">
          <div class="hero-row" style="margin-bottom:8px">
            <div class="settings-sec-title" style="margin:0">2. صفحات الملف (${totalPages})</div>
            <button type="button" class="btn btn-danger-soft btn-xs" data-action="bourse-clear-all">مسح الكل</button>
          </div>
          <div class="bourse-pages-list">
            ${builderState.pages.map((pg, idx) => `
              <div class="bourse-page-card">
                <div class="bourse-thumb-wrap">
                  <img class="bourse-thumb" src="${pg.dataUrl}" alt="" style="transform:rotate(${pg.rotateDeg}deg)" />
                  <span class="bourse-page-num">${idx + 1}</span>
                </div>
                <div class="bourse-page-meta">
                  <div class="sm bold" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(pg.label)}</div>
                  <div class="xs muted">صفحة A4 رقم ${idx + 1}${pg.rotateDeg ? ` • تدوير ${pg.rotateDeg}°` : ''}</div>
                  <div class="bourse-page-actions">
                    <button type="button" class="btn btn-soft btn-xs" data-action="bourse-rotate" data-id="${pg.id}" aria-label="تدوير 90 درجة">${PDF_ICONS.rotate}</button>
                    <button type="button" class="btn btn-soft btn-xs" data-action="bourse-move-up" data-id="${pg.id}" ${idx === 0 ? 'disabled' : ''} aria-label="تقديم">${PDF_ICONS.up}</button>
                    <button type="button" class="btn btn-soft btn-xs" data-action="bourse-move-down" data-id="${pg.id}" ${idx === totalPages - 1 ? 'disabled' : ''} aria-label="تأخير">${PDF_ICONS.down}</button>
                    <button type="button" class="btn btn-danger-soft btn-xs" data-action="bourse-del-page" data-id="${pg.id}" aria-label="حذف">${PDF_ICONS.trash}</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="settings-section">
        <div class="settings-sec-title">إعدادات ملف PDF</div>
        <div class="settings-group">
          ${incomePagesCount > 0 ? `
            <div class="settings-col">
              <span class="sm bold">محتوى ملف الـ PDF المُصدّر</span>
              <div class="seg seg-subtle">
                <button type="button" class="seg-btn ${builderState.exportScope === 'all' ? 'active' : ''}" data-action="bourse-set-scope" data-val="all">كل الوثائق (${totalPages})</button>
                <button type="button" class="seg-btn ${builderState.exportScope === 'income_only' ? 'active' : ''}" data-action="bourse-set-scope" data-val="income_only">مداخيل الأولياء فقط (${incomePagesCount})</button>
              </div>
            </div>
            <div class="settings-divider"></div>
          ` : ''}
          <div class="settings-row">
            <span class="sm bold">الضغط والحجم</span>
            <div class="seg seg-subtle" style="width:186px">
              <button type="button" class="seg-btn ${builderState.sizePreset === '1mb' ? 'active' : ''}" data-action="bourse-set-size" data-val="1mb">≤ 1 MB</button>
              <button type="button" class="seg-btn ${builderState.sizePreset === '2mb' ? 'active' : ''}" data-action="bourse-set-size" data-val="2mb">≤ 2 MB</button>
            </div>
          </div>
          <div class="settings-divider"></div>
          <div class="settings-row">
            <div>
              <div class="sm bold">تحسين وضوح الوثيقة</div>
              <div class="xs muted">تباين وإضاءة شبيهة بالماسح الضوئي</div>
            </div>
            <label class="switch">
              <input id="bourseEnhanceToggle" type="checkbox" ${builderState.enhanceDoc ? 'checked' : ''} />
              <span class="switch-track"></span>
            </label>
          </div>
          <div class="settings-divider"></div>
          <div class="settings-col">
            <span class="xs muted">اسم الملف النهائي</span>
            <input id="bourseFileNameInput" class="input ltr" type="text" value="${escapeHtml(builderState.fileName)}" />
          </div>
        </div>
      </div>

      ${builderState.lastPdfSizeBytes ? `
        <div class="bourse-ready-banner">
          <span>تم إنشاء الملف بنجاح (${builderState.lastPdfPageCount} صفحات)</span>
          <span class="tag tag-ok ltr">${formatBytesAr(builderState.lastPdfSizeBytes)} • ${limitLabel} ✓</span>
        </div>
      ` : ''}

      <button id="btnGenerateBoursePdf" type="button" class="btn btn-primary" data-action="bourse-generate-pdf" ${(!activePages.length || builderState.generating) ? 'disabled' : ''}>
        ${PDF_ICONS.share}<span>${builderState.generating ? 'جاري ضغط وإنشاء ملف PDF...' : (activePages.length ? `إنشاء ومشاركة PDF (${activePages.length} ${activePages.length === 1 ? 'صفحة' : 'صفحات'})` : 'أضف صورة واحدة على الأقل للبدء')}</span>
      </button>
    `;
  }

  function renderBoursePdfSheet() {
    if (!builderState.answersInitialized) {
      builderState.answers = defaultWizardAnswers();
      builderState.answersInitialized = true;
    }
    const html = builderState.mode === 'wizard' ? renderWizardHtml() : renderBuilderHtml();
    App.openSheet(html);
  }

  async function generateAndExportBoursePdf() {
    const pagesToExport = getPagesForCurrentScope();
    if (!pagesToExport.length || builderState.generating) return;
    builderState.generating = true;
    const nameInput = App.$('bourseFileNameInput');
    if (nameInput) builderState.fileName = sanitizePdfFileName(nameInput.value);
    renderBoursePdfSheet();

    try {
      const pdfBytes = await buildOptimizedPdf(pagesToExport);
      builderState.lastPdfSizeBytes = pdfBytes.length;
      builderState.lastPdfPageCount = pagesToExport.length;
      const fileName = sanitizePdfFileName(builderState.fileName);
      builderState.fileName = fileName;
      await saveOrSharePdf(pdfBytes, fileName);
    } catch (err) {
      App.showToast((err && err.message) || 'تعذّر إنشاء ملف PDF', 'danger');
    } finally {
      builderState.generating = false;
      renderBoursePdfSheet();
    }
  }

  function handleBourseAction(action, el) {
    if (action === 'open-bourse-pdf') {
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-ans') {
      const k = el.dataset.key;
      const raw = el.dataset.val;
      if (!k) return true;
      if (raw === 'true' || raw === 'false') builderState.answers[k] = (raw === 'true');
      else builderState.answers[k] = raw;
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-wiz-next') {
      const a = builderState.answers;
      const maxStep = a.married ? 3 : (a.parentsStatus === 'both_deceased' ? 3 : 4);
      if (builderState.step < maxStep) builderState.step++;
      else builderState.mode = 'builder';
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-wiz-prev') {
      if (builderState.step > 1) builderState.step--;
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-wiz-finish') {
      builderState.mode = 'builder';
      builderState.fileName = getDefaultFileName(builderState.exportScope);
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-edit-quiz') {
      builderState.mode = 'wizard';
      builderState.step = 1;
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-pick-slot') {
      triggerFilePicker(el.dataset.slotId, el.dataset.slotGroup, el.dataset.slotLabel);
      return true;
    }
    if (action === 'bourse-rotate') {
      const pg = builderState.pages.find(p => p.id === el.dataset.id);
      if (pg) {
        pg.rotateDeg = (pg.rotateDeg + 90) % 360;
        builderState.lastPdfSizeBytes = 0;
        renderBoursePdfSheet();
      }
      return true;
    }
    if (action === 'bourse-move-up' || action === 'bourse-move-down') {
      const idx = builderState.pages.findIndex(p => p.id === el.dataset.id);
      const target = action === 'bourse-move-up' ? idx - 1 : idx + 1;
      if (idx >= 0 && target >= 0 && target < builderState.pages.length) {
        const tmp = builderState.pages[idx];
        builderState.pages[idx] = builderState.pages[target];
        builderState.pages[target] = tmp;
        builderState.lastPdfSizeBytes = 0;
        renderBoursePdfSheet();
      }
      return true;
    }
    if (action === 'bourse-del-page') {
      builderState.pages = builderState.pages.filter(p => p.id !== el.dataset.id);
      builderState.lastPdfSizeBytes = 0;
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-clear-all') {
      builderState.pages = [];
      builderState.lastPdfSizeBytes = 0;
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-set-scope') {
      builderState.exportScope = el.dataset.val === 'income_only' ? 'income_only' : 'all';
      builderState.fileName = getDefaultFileName(builderState.exportScope);
      builderState.lastPdfSizeBytes = 0;
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-set-size') {
      builderState.sizePreset = el.dataset.val === '2mb' ? '2mb' : '1mb';
      builderState.lastPdfSizeBytes = 0;
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-generate-pdf') {
      generateAndExportBoursePdf();
      return true;
    }
    return false;
  }

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t) return;
    if (t.id === 'bourseFileInput') {
      handleFilesSelected(t.files);
    } else if (t.id === 'bourseEnhanceToggle') {
      builderState.enhanceDoc = Boolean(t.checked);
      builderState.lastPdfSizeBytes = 0;
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'bourseFileNameInput') {
      builderState.fileName = e.target.value;
    }
  });

  Object.assign(App, {
    openBoursePdfSheet: renderBoursePdfSheet,
    handleBourseAction,
    BoursePdfEngine: { buildA4PdfBytes, sanitizePdfFileName, formatBytesAr, computePersonalizedDossier }
  });
})(window);
