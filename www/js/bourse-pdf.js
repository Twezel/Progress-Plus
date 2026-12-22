(function (global) {
  'use strict';

  const App = global.WebetuApp;
  const EMINHA_PORTAL_URL = 'https://progres.mesrs.dz/';
  const EXPORT_FOLDER_REL = 'Progress-Plus/Dossier_Bourse';

  const PARENT_JOBS = [
    { id: 'salaried', label: 'أجير / موظف', sub: 'كشف الراتب السنوي' },
    { id: 'merchant', label: 'تاجر / حرفي / مهنة حرة', sub: 'تصريح C20 + مستخرج الجداول' },
    { id: 'retired', label: 'متقاعد', sub: 'كشف المعاش السنوي CNR' },
    { id: 'unemployed', label: 'عاطل / ماكثة بالبيت', sub: 'شهادة عدم العمل بالحاسوب' },
    { id: 'mesrs', label: 'عامل بالتعليم العالي', sub: 'شهادة عمل MESRS / ONOU' },
    { id: 'farmer', label: 'فلاح', sub: 'بطاقة الفلاح + C20 + الجداول' },
    { id: 'abroad', label: 'مقيم / عامل بالخارج', sub: 'تصريح الدخل القنصلي' }
  ];

  const SPOUSE_JOBS = [
    { id: 'student', label: 'طالب(ة) جامعي(ة) أيضاً', sub: 'شهادة التسجيل الجامعي' },
    ...PARENT_JOBS
  ];

  const PDF_ICONS = {
    plus: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    rotate: '<svg class="svg-ico xs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
    close: '<svg class="svg-ico xs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    check: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    share: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    shareSm: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    external: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    back: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    edit: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    folder: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
    chevronDown: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>'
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
      studentType: 'new',          // 'new' | 'returning' | 'transfer' | 'appeal'
      bacMode: 'regular',          // 'regular' | 'free'
      priorUniReg: false,          // true if free candidate has a previous university registration
      over28: detectStudentOver28(),
      married: false,
      hasIncomeOrAnem: false,
      bornAbroad: false,
      spouseJob: 'unemployed',
      parentsStatus: 'both_alive', // 'both_alive' | 'divorced' | 'father_deceased' | 'mother_deceased' | 'both_deceased'
      custodian: 'mother',
      fatherJob: 'salaried',
      motherJob: 'unemployed'
    };
  }

  const builderState = {
    mode: 'wizard',       // 'wizard' | 'builder' | 'done'
    step: 1,
    answers: defaultWizardAnswers(),
    answersInitialized: false,
    pages: [],            // [{ id, itemId, label, dataUrl, rotateDeg, origW, origH }]
    sizePreset: '1mb',
    enhanceDoc: true,
    generating: false,
    generatingText: '',
    exportedFiles: [],
    pendingItemId: 'extra_item',
    pendingItemLabel: 'وثيقة إضافية'
  };

  // ====== Rules Engine: Official PROGRES / E-MINHA PDF File Groups ======
  function roleMeta(prefixId) {
    if (prefixId === 'father') return { frOf: 'du père', fileSuffix: 'du_pere' };
    if (prefixId === 'mother') return { frOf: 'de la mère', fileSuffix: 'de_la_mere' };
    return { frOf: 'du conjoint', fileSuffix: 'du_conjoint' };
  }

  function makeSingleGroup({ id, title, portalLabel, pdfName, hint = '', required = true, itemId }) {
    const itId = itemId || id;
    return {
      id,
      title,
      portalLabel,
      pdfName,
      required,
      isBundle: false,
      bundleNote: '',
      items: [{ id: itId, label: title, hint, required }]
    };
  }

  function groupsForPersonJob(jobId, personRoleLabel, prefixId) {
    const out = [];
    const rm = roleMeta(prefixId);

    if (jobId === 'salaried') {
      out.push(makeSingleGroup({
        id: `${prefixId}_salary`,
        title: `كشف الراتب السنوي (${personRoleLabel})`,
        portalLabel: `Fiche de paie annuelle ${rm.frOf}`,
        pdfName: `Fiche_de_paie_annuelle_${rm.fileSuffix}.pdf`,
        required: true
      }));
    } else if (jobId === 'merchant') {
      out.push(makeSingleGroup({
        id: `${prefixId}_c20`,
        title: `تصريح الدخل C20 (${personRoleLabel})`,
        portalLabel: `Attestation de revenus ${rm.frOf} (originale C20)`,
        pdfName: `Attestation_de_revenus_${rm.fileSuffix}_C20.pdf`,
        required: true
      }));
      out.push(makeSingleGroup({
        id: `${prefixId}_role`,
        title: `مستخرج الجداول (${personRoleLabel})`,
        portalLabel: `Extrait de rôle ${rm.frOf}`,
        pdfName: `Extrait_de_role_${rm.fileSuffix}.pdf`,
        required: true
      }));
      out.push(makeSingleGroup({
        id: `${prefixId}_rc`,
        title: `السجل التجاري / بطاقة الحرفي (${personRoleLabel})`,
        portalLabel: `Registre de commerce / Carte artisan ${rm.frOf}`,
        pdfName: `Registre_commerce_ou_artisan_${rm.fileSuffix}.pdf`,
        required: false
      }));
    } else if (jobId === 'retired') {
      out.push(makeSingleGroup({
        id: `${prefixId}_pension`,
        title: `كشف المعاش السنوي (${personRoleLabel})`,
        portalLabel: `Extrait de relevé de revenus annuel (CNR) ${rm.frOf}`,
        pdfName: `Extrait_releve_revenus_annuel_CNR_${rm.fileSuffix}.pdf`,
        required: true
      }));
    } else if (jobId === 'unemployed') {
      out.push(makeSingleGroup({
        id: `${prefixId}_nonwork`,
        title: `شهادة عدم العمل (${personRoleLabel})`,
        portalLabel: `Attestation non activité ${rm.frOf}`,
        pdfName: `Attestation_non_activite_${rm.fileSuffix}.pdf`,
        hint: 'مطبوعة بالحاسوب من البلدية',
        required: true
      }));
      out.push(makeSingleGroup({
        id: `${prefixId}_nonaffil`,
        title: `عدم الانتساب CNAS/CASNOS (${personRoleLabel})`,
        portalLabel: `Attestation non affiliation CNAS/CASNOS ${rm.frOf}`,
        pdfName: `Attestation_non_affiliation_${rm.fileSuffix}.pdf`,
        required: false
      }));
    } else if (jobId === 'mesrs') {
      const isSpouse = prefixId === 'spouse';
      out.push(makeSingleGroup({
        id: isSpouse ? 'spouse_mesrs_work' : 'parent_mesrs_work',
        title: `شهادة عمل بالتعليم العالي (${personRoleLabel})`,
        portalLabel: isSpouse
          ? 'Attestation de travail du conjoint (MESRS)'
          : "Attestation de travail de l'un des parents",
        pdfName: isSpouse
          ? 'Attestation_de_travail_conjoint_MESRS.pdf'
          : 'Attestation_de_travail_de_l_un_des_parents.pdf',
        required: true
      }));
    } else if (jobId === 'farmer') {
      out.push({
        id: `${prefixId}_farmer_bundle`,
        title: `ملف دخل الفلاح (${personRoleLabel})`,
        portalLabel: `Attestation de revenus ${rm.frOf} (C20 / Carte fellah)`,
        pdfName: `Attestation_de_revenus_fellah_${rm.fileSuffix}.pdf`,
        required: true,
        isBundle: true,
        bundleNote: 'تُدمج في PDF واحد',
        items: [
          { id: `${prefixId}_farmer_card`, label: `بطاقة الفلاح (${personRoleLabel})`, hint: '', required: true },
          { id: `${prefixId}_farmer_c20`, label: `تصريح الدخل C20 (${personRoleLabel})`, hint: '', required: true }
        ]
      });
      out.push(makeSingleGroup({
        id: `${prefixId}_role`,
        title: `مستخرج الجداول (${personRoleLabel})`,
        portalLabel: `Extrait de rôle ${rm.frOf}`,
        pdfName: `Extrait_de_role_${rm.fileSuffix}.pdf`,
        required: true
      }));
    } else if (jobId === 'abroad') {
      out.push({
        id: `${prefixId}_abroad`,
        title: `دخل المقيم بالخارج (${personRoleLabel})`,
        portalLabel: `Déclaration de revenus à l'étranger ${rm.frOf}`,
        pdfName: `Declaration_revenus_etranger_${rm.fileSuffix}.pdf`,
        required: true,
        isBundle: true,
        bundleNote: 'تُدمج في PDF واحد',
        items: [
          { id: `${prefixId}_abroad_rev`, label: `تصريح الدخل القنصلي / الراتب`, hint: '', required: true },
          { id: `${prefixId}_abroad_res`, label: `بطاقة الإقامة بالخارج`, hint: '', required: false }
        ]
      });
    } else if (jobId === 'student') {
      out.push(makeSingleGroup({
        id: `${prefixId}_student_cert`,
        title: `شهادة التسجيل الجامعي (${personRoleLabel})`,
        portalLabel: "Certificat d'inscription du conjoint",
        pdfName: 'Certificat_inscription_du_conjoint.pdf',
        required: true
      }));
    }
    return out;
  }

  function buildStudentBaseBundle(ans) {
    const items = [];
    let title = 'ملف الطالب المجمّع';
    const portalLabel = ans.studentType === 'appeal' ? 'Document corrigé (Recours E-MINHA)' : 'Autre document';
    const pdfName = ans.studentType === 'appeal' ? 'Document_corrige_Recours.pdf' : 'Autre_document.pdf';

    if (ans.studentType === 'new') {
      items.push(
        { id: 'ccp', label: 'صك بريدي مشطوب (CCP)', hint: 'باسم الطالب شخصياً', required: true },
        { id: 'enrol_cert', label: 'شهادة التسجيل الجامعي', hint: '', required: true },
        { id: 'bac_notes', label: 'نسخة كشف نقاط البكالوريا', hint: '', required: true }
      );
      if (ans.bacMode === 'free') {
        items.push(
          { id: 'cnas_free', label: 'شهادة عدم الانتساب CNAS', hint: '', required: true },
          { id: 'casnos_free', label: 'شهادة عدم الانتساب CASNOS', hint: '', required: true }
        );
        if (ans.priorUniReg) {
          items.push({ id: 'bourse_stop', label: 'شهادة توقيف أو عدم تقاضي المنحة', hint: '', required: true });
        }
        items.push({ id: 'free_honor', label: 'تصريح شرفي مصادق عليه', hint: '', required: false });
      }
    } else if (ans.studentType === 'returning') {
      title = 'ملف التجديد المجمّع';
      items.push(
        { id: 'enrol_cert', label: 'شهادة التسجيل للسنة الجارية', hint: '', required: true },
        { id: 'prev_success', label: 'شهادة النجاح / كشف نقاط السنة الماضية', hint: '', required: true },
        { id: 'ccp', label: 'صك بريدي مشطوب (CCP)', hint: '', required: false },
        { id: 'bac_notes', label: 'نسخة كشف نقاط البكالوريا', hint: '', required: false }
      );
    } else if (ans.studentType === 'transfer') {
      title = 'ملف التحويل المجمّع';
      items.push(
        { id: 'ccp', label: 'صك بريدي مشطوب (CCP)', hint: '', required: true },
        { id: 'enrol_cert', label: 'شهادة التسجيل بالمؤسسة الجديدة', hint: '', required: true },
        { id: 'transfer_req', label: 'طلب خطي لتحويل ملف المنحة', hint: '', required: true },
        { id: 'bac_notes', label: 'نسخة كشف نقاط البكالوريا', hint: '', required: false }
      );
    } else if (ans.studentType === 'appeal') {
      title = 'ملف الطعن الإلكتروني';
      items.push(
        { id: 'appeal_reason', label: 'الوثيقة المصحّحة سبب الرفض', hint: '', required: true },
        { id: 'ccp', label: 'صك بريدي مشطوب (CCP)', hint: '', required: false },
        { id: 'bac_notes', label: 'نسخة كشف نقاط البكالوريا', hint: '', required: false }
      );
    }

    if (ans.over28) {
      if (!items.some(it => it.id === 'cnas_free')) {
        items.push({ id: 'student_cnas', label: 'عدم الانتساب للطالب (CNAS + CASNOS)', hint: '', required: true });
      }
      items.push({ id: 'student_nonwork', label: 'شهادة عدم العمل للطالب (بالحاسوب)', hint: '', required: true });
    }

    if (ans.bornAbroad) {
      items.push({ id: 'nationality', label: 'شهادة الجنسية الجزائرية', hint: '', required: true });
    }

    return {
      id: 'student_base_bundle',
      title,
      portalLabel,
      pdfName,
      required: true,
      isBundle: items.length > 1,
      bundleNote: portalLabel === 'Autre document' ? 'تُدمج معاً في ملف PDF واحد لخانة Autre document' : 'تُدمج معاً في ملف PDF واحد',
      items
    };
  }

  function computePersonalizedDossier(ans) {
    const groups = [];
    const alerts = [];

    if (ans.hasIncomeOrAnem) {
      alerts.push({
        tone: 'danger',
        title: 'تنبيه: تعارض مع العمل أو منحة البطالة',
        text: 'يُمنع الجمع بين المنحة ومنصب عمل (CNAS/CASNOS) أو منحة البطالة (ANEM).'
      });
    }
    if (ans.over28) {
      alerts.push({
        tone: 'warn',
        title: 'السن فوق 28 سنة',
        text: 'تمت إضافة شهادة عدم العمل وعدم الانتساب للطالب ضمن ملفك.'
      });
    }

    // 1. Bundled Student PDF (Autre document -> Autre_document.pdf)
    groups.push(buildStudentBaseBundle(ans));

    // 2. Family & Income PDFs
    if (ans.married) {
      groups.push(makeSingleGroup({
        id: 'marriage_cert',
        title: 'نسخة عقد الزواج / الدفتر العائلي',
        portalLabel: 'Acte de mariage',
        pdfName: 'Acte_de_mariage.pdf',
        required: true
      }));
      groups.push(...groupsForPersonJob(ans.spouseJob, 'الزوج/الزوجة', 'spouse'));
    } else if (ans.parentsStatus === 'both_deceased') {
      groups.push(makeSingleGroup({
        id: 'father_death',
        title: 'شهادة وفاة الأب',
        portalLabel: 'Acte de décès du père',
        pdfName: 'Acte_de_deces_du_pere.pdf',
        required: true
      }));
      groups.push(makeSingleGroup({
        id: 'mother_death',
        title: 'شهادة وفاة الأم',
        portalLabel: 'Acte de décès de la mère',
        pdfName: 'Acte_de_deces_de_la_mere.pdf',
        required: true
      }));
    } else if (ans.parentsStatus === 'divorced') {
      groups.push(makeSingleGroup({
        id: 'divorce_judgment',
        title: 'نسخة حكم الطلاق (يبيّن الحاضن)',
        portalLabel: 'Copie de jugement',
        pdfName: 'Copie_de_jugement.pdf',
        required: true
      }));
      const isMom = ans.custodian === 'mother';
      groups.push(...groupsForPersonJob(isMom ? ans.motherJob : ans.fatherJob, isMom ? 'الأم الحاضنة' : 'الأب الحاضن', isMom ? 'mother' : 'father'));
    } else if (ans.parentsStatus === 'father_deceased') {
      groups.push(makeSingleGroup({
        id: 'father_death',
        title: 'شهادة وفاة الأب',
        portalLabel: 'Acte de décès du père',
        pdfName: 'Acte_de_deces_du_pere.pdf',
        required: true
      }));
      groups.push(...groupsForPersonJob(ans.motherJob, 'الأم', 'mother'));
    } else if (ans.parentsStatus === 'mother_deceased') {
      groups.push(makeSingleGroup({
        id: 'mother_death',
        title: 'شهادة وفاة الأم',
        portalLabel: 'Acte de décès de la mère',
        pdfName: 'Acte_de_deces_de_la_mere.pdf',
        required: true
      }));
      groups.push(...groupsForPersonJob(ans.fatherJob, 'الأب', 'father'));
    } else {
      const oneIsMesrs = ans.fatherJob === 'mesrs' || ans.motherJob === 'mesrs';
      if (oneIsMesrs) {
        const mesrsRole = (ans.fatherJob === 'mesrs' && ans.motherJob === 'mesrs')
          ? 'الأب أو الأم'
          : (ans.fatherJob === 'mesrs' ? 'الأب' : 'الأم');
        groups.push(...groupsForPersonJob('mesrs', mesrsRole, ans.fatherJob === 'mesrs' ? 'father' : 'mother'));
      } else {
        groups.push(...groupsForPersonJob(ans.fatherJob, 'الأب', 'father'));
        groups.push(...groupsForPersonJob(ans.motherJob, 'الأم', 'mother'));
      }
    }

    return { groups, alerts };
  }

  function formatBytesAr(bytes) {
    if (!bytes || bytes <= 0) return '0 KB';
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function sanitizePdfFileName(raw) {
    let name = String(raw || '').trim().replace(/[\\/:*?"<>|]+/g, '_');
    if (!name) name = 'Document_Bourse.pdf';
    if (!/\.pdf$/i.test(name)) name += '.pdf';
    return name;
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

  // ====== Image Loading, Rotation & Document Enhancement ======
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
          { maxDim: 820, quality: 0.40 },
          { maxDim: 700, quality: 0.32 }
        ]
      : [
          { maxDim: 1240, quality: 0.74 },
          { maxDim: 1080, quality: 0.62 },
          { maxDim: 940, quality: 0.52 },
          { maxDim: 820, quality: 0.42 },
          { maxDim: 720, quality: 0.34 },
          { maxDim: 620, quality: 0.28 }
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

  function downloadPdfInBrowser(pdfBytes, fileName) {
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 6000);
  }

  async function saveSinglePdfToDevice(pdfBytes, fileName) {
    const cap = global.Capacitor;
    const plugins = cap && cap.Plugins;
    let savedToDocuments = false;
    let cacheUri = '';

    if (plugins && plugins.Filesystem && typeof plugins.Filesystem.writeFile === 'function') {
      const base64Data = uint8ArrayToBase64(pdfBytes);
      try {
        await plugins.Filesystem.writeFile({
          path: `${EXPORT_FOLDER_REL}/${fileName}`,
          data: base64Data,
          directory: 'DOCUMENTS',
          recursive: true
        });
        savedToDocuments = true;
      } catch (_) {}

      try {
        const cacheRes = await plugins.Filesystem.writeFile({
          path: `bourse/${fileName}`,
          data: base64Data,
          directory: 'CACHE',
          recursive: true
        });
        cacheUri = (cacheRes && cacheRes.uri) || '';
      } catch (_) {}
    }

    return { savedToDocuments, cacheUri };
  }

  async function shareSingleExportedPdf(item) {
    if (!item) return;
    const { showToast } = App;
    const cap = global.Capacitor;
    const plugins = cap && cap.Plugins;

    if (item.cacheUri && plugins && plugins.Share && typeof plugins.Share.share === 'function') {
      try {
        await plugins.Share.share({
          title: item.fileName,
          text: `${item.portalLabel} — Progress Plus`,
          files: [item.cacheUri],
          dialogTitle: `مشاركة ${item.fileName}`
        });
        return;
      } catch (err) {
        if (/cancel/i.test(String((err && err.message) || ''))) return;
      }
    }

    if (item.pdfBytes) {
      try {
        const blob = new Blob([item.pdfBytes], { type: 'application/pdf' });
        const file = new File([blob], item.fileName, { type: 'application/pdf' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: item.fileName });
          return;
        }
      } catch (_) {}
      downloadPdfInBrowser(item.pdfBytes, item.fileName);
      showToast(`تم تنزيل ${item.fileName}`, 'ok');
    }
  }

  async function shareAllExportedPdfs() {
    const files = builderState.exportedFiles || [];
    if (!files.length) return;
    const { showToast } = App;
    const cap = global.Capacitor;
    const plugins = cap && cap.Plugins;

    const uris = files.map(f => f.cacheUri).filter(Boolean);
    if (uris.length && plugins && plugins.Share && typeof plugins.Share.share === 'function') {
      try {
        await plugins.Share.share({
          title: 'ملفات المنحة الجامعية PDF',
          text: `عدد الملفات: ${uris.length} ملفات PDF منفصلة`,
          files: uris,
          dialogTitle: 'مشاركة جميع ملفات PDF'
        });
        return;
      } catch (err) {
        if (/cancel/i.test(String((err && err.message) || ''))) return;
      }
    }

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (f.pdfBytes) {
        setTimeout(() => downloadPdfInBrowser(f.pdfBytes, f.fileName), i * 260);
      }
    }
    showToast(`جاري تنزيل ${files.length} ملفات PDF منفصلة...`, 'ok');
  }

  function openEminhaPortal() {
    try {
      const win = global.open(EMINHA_PORTAL_URL, '_blank', 'noopener,noreferrer');
      if (!win) global.location.href = EMINHA_PORTAL_URL;
    } catch (_) {
      global.location.href = EMINHA_PORTAL_URL;
    }
  }

  // ====== Item/Group Helpers & Required Enforcement ======
  function getPagesForItem(itemId, pagesList = builderState.pages) {
    return pagesList.filter(p => p.itemId === itemId);
  }

  function getExportPlan(groups, pagesList = builderState.pages) {
    const pdfJobs = [];
    const missingRequiredItems = [];

    groups.forEach(group => {
      const mergedPages = [];
      const includedLabels = [];

      group.items.forEach(it => {
        const itemPages = getPagesForItem(it.id, pagesList);
        if (it.required && itemPages.length === 0) {
          missingRequiredItems.push({
            groupId: group.id,
            groupTitle: group.title,
            itemId: it.id,
            label: it.label
          });
        }
        if (itemPages.length > 0) {
          mergedPages.push(...itemPages);
          includedLabels.push(it.label);
        }
      });

      if (mergedPages.length > 0) {
        pdfJobs.push({
          groupId: group.id,
          title: group.title,
          portalLabel: group.portalLabel,
          fileName: sanitizePdfFileName(group.pdfName),
          required: Boolean(group.required),
          isBundle: Boolean(group.isBundle),
          includedLabels,
          pages: mergedPages
        });
      }
    });

    const extraPages = getPagesForItem('extra_item', pagesList);
    if (extraPages.length > 0) {
      pdfJobs.push({
        groupId: 'extra',
        title: 'وثائق إضافية',
        portalLabel: 'Documents supplémentaires',
        fileName: 'Documents_supplementaires.pdf',
        required: false,
        isBundle: false,
        includedLabels: ['وثائق إضافية'],
        pages: extraPages
      });
    }

    return { pdfJobs, missingRequiredItems };
  }

  // ====== File Picker & Page Operations ======
  function triggerFilePicker(itemId, itemLabel) {
    const inp = App.$('bourseFileInput');
    if (!inp) return;
    builderState.pendingItemId = itemId || 'extra_item';
    builderState.pendingItemLabel = itemLabel || 'وثيقة إضافية';
    inp.value = '';
    inp.click();
  }

  async function handleFilesSelected(fileList) {
    const files = Array.from(fileList || []).filter(f => f && /^image\//i.test(f.type || 'image/jpeg'));
    if (!files.length) return;

    const maxTotal = 45;
    const maxPerItem = 10;
    const currentItemCount = getPagesForItem(builderState.pendingItemId).length;
    const allowed = Math.min(maxTotal - builderState.pages.length, maxPerItem - currentItemCount);

    if (allowed <= 0) {
      App.showToast(maxPerItem - currentItemCount <= 0 ? 'الحد الأقصى 10 صور لهذه الوثيقة' : 'تم بلوغ الحد الأقصى الإجمالي للصور', 'danger');
      return;
    }

    const toProcess = files.slice(0, allowed);
    for (const file of toProcess) {
      try {
        const rawUrl = await readFileAsDataUrl(file);
        const pre = await renderPageToJpeg({ dataUrl: rawUrl, rotateDeg: 0 }, { maxDim: 1600, quality: 0.86, enhanceDoc: false });
        const compactUrl = `data:image/jpeg;base64,${uint8ArrayToBase64(pre.jpegBytes)}`;
        builderState.pages.push({
          id: `pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          itemId: builderState.pendingItemId,
          label: builderState.pendingItemLabel,
          dataUrl: compactUrl,
          rotateDeg: 0,
          origW: pre.width,
          origH: pre.height
        });
      } catch (_) {
        App.showToast('تعذّر قراءة إحدى الصور المختارة', 'danger');
      }
    }
    builderState.exportedFiles = [];
    renderBoursePdfSheet();
  }

  // ====== Clean Wizard Rendering ======
  function renderJobSelector(fieldKey, currentVal, jobsList, heading) {
    const { escapeHtml } = App;
    return `
      <div class="bourse-q-block">
        <div class="sm bold" style="margin-bottom:7px">${escapeHtml(heading)}</div>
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
          <div class="sm bold" style="margin-bottom:7px">وضعيتك الجامعية</div>
          <div class="bourse-opt-grid">
            <button type="button" class="bourse-opt-card ${a.studentType === 'new' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="studentType" data-val="new">
              <span class="sm bold">طالب جديد (بكالوريا جديدة)</span>
            </button>
            <button type="button" class="bourse-opt-card ${a.studentType === 'returning' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="studentType" data-val="returning">
              <span class="sm bold">طالب قديم (تجديد / ماستر 1)</span>
            </button>
            <button type="button" class="bourse-opt-card ${a.studentType === 'transfer' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="studentType" data-val="transfer">
              <span class="sm bold">تحويل جامعي لولاية أخرى</span>
            </button>
            <button type="button" class="bourse-opt-card ${a.studentType === 'appeal' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="studentType" data-val="appeal">
              <span class="sm bold">طعن إلكتروني (Recours)</span>
            </button>
          </div>
        </div>

        ${a.studentType === 'new' ? `
          <div class="bourse-q-block">
            <div class="sm bold" style="margin-bottom:7px">نوع البكالوريا</div>
            <div class="bourse-yn-row">
              <button type="button" class="bourse-yn-btn ${a.bacMode === 'regular' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="bacMode" data-val="regular">نظامي (متمدرس)</button>
              <button type="button" class="bourse-yn-btn ${a.bacMode === 'free' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="bacMode" data-val="free">مترشح حر</button>
            </div>
          </div>

          ${a.bacMode === 'free' ? `
            <div class="bourse-q-block">
              <div class="sm bold" style="margin-bottom:7px">هل لديك تسجيل جامعي سابق؟</div>
              <div class="bourse-yn-row">
                <button type="button" class="bourse-yn-btn ${!a.priorUniReg ? 'is-selected' : ''}" data-action="bourse-ans" data-key="priorUniReg" data-val="false">لا</button>
                <button type="button" class="bourse-yn-btn ${a.priorUniReg ? 'is-selected' : ''}" data-action="bourse-ans" data-key="priorUniReg" data-val="true">نعم</button>
              </div>
            </div>
          ` : ''}
        ` : ''}
      `;
    } else if (step === 2) {
      bodyHtml = `
        <div class="bourse-q-block">
          <div class="sm bold" style="margin-bottom:7px">الحالة الاجتماعية</div>
          <div class="bourse-yn-row">
            <button type="button" class="bourse-yn-btn ${!a.married ? 'is-selected' : ''}" data-action="bourse-ans" data-key="married" data-val="false">أعزب / عزباء</button>
            <button type="button" class="bourse-yn-btn ${a.married ? 'is-selected' : ''}" data-action="bourse-ans" data-key="married" data-val="true">متزوج / متزوجة</button>
          </div>
        </div>

        <div class="bourse-q-block">
          <div class="sm bold" style="margin-bottom:7px">هل عمرك فوق 28 سنة؟</div>
          <div class="bourse-yn-row">
            <button type="button" class="bourse-yn-btn ${!a.over28 ? 'is-selected' : ''}" data-action="bourse-ans" data-key="over28" data-val="false">لا</button>
            <button type="button" class="bourse-yn-btn ${a.over28 ? 'is-selected' : ''}" data-action="bourse-ans" data-key="over28" data-val="true">نعم</button>
          </div>
        </div>

        <div class="bourse-q-block">
          <div class="sm bold" style="margin-bottom:7px">هل لديك عمل مأجور أو منحة البطالة (ANEM)؟</div>
          <div class="bourse-yn-row">
            <button type="button" class="bourse-yn-btn ${!a.hasIncomeOrAnem ? 'is-selected' : ''}" data-action="bourse-ans" data-key="hasIncomeOrAnem" data-val="false">لا</button>
            <button type="button" class="bourse-yn-btn ${a.hasIncomeOrAnem ? 'is-selected' : ''}" data-action="bourse-ans" data-key="hasIncomeOrAnem" data-val="true">نعم</button>
          </div>
        </div>

        <div class="bourse-q-block">
          <div class="sm bold" style="margin-bottom:7px">هل أنت أو أحد والديك مولود بالخارج؟</div>
          <div class="bourse-yn-row">
            <button type="button" class="bourse-yn-btn ${!a.bornAbroad ? 'is-selected' : ''}" data-action="bourse-ans" data-key="bornAbroad" data-val="false">لا</button>
            <button type="button" class="bourse-yn-btn ${a.bornAbroad ? 'is-selected' : ''}" data-action="bourse-ans" data-key="bornAbroad" data-val="true">نعم</button>
          </div>
        </div>
      `;
    } else if (step === 3) {
      if (a.married) {
        bodyHtml = renderJobSelector('spouseJob', a.spouseJob, SPOUSE_JOBS, 'مهنة الزوج / الزوجة');
      } else {
        bodyHtml = `
          <div class="bourse-q-block">
            <div class="sm bold" style="margin-bottom:7px">وضعية الوالدين</div>
            <div class="bourse-opt-grid">
              <button type="button" class="bourse-opt-card ${a.parentsStatus === 'both_alive' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="parentsStatus" data-val="both_alive">
                <span class="sm bold">على قيد الحياة ومتزوجان</span>
              </button>
              <button type="button" class="bourse-opt-card ${a.parentsStatus === 'divorced' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="parentsStatus" data-val="divorced">
                <span class="sm bold">مطلّقان</span>
              </button>
              <button type="button" class="bourse-opt-card ${a.parentsStatus === 'father_deceased' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="parentsStatus" data-val="father_deceased">
                <span class="sm bold">الأب متوفى</span>
              </button>
              <button type="button" class="bourse-opt-card ${a.parentsStatus === 'mother_deceased' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="parentsStatus" data-val="mother_deceased">
                <span class="sm bold">الأم متوفاة</span>
              </button>
              <button type="button" class="bourse-opt-card ${a.parentsStatus === 'both_deceased' ? 'is-selected' : ''}" data-action="bourse-ans" data-key="parentsStatus" data-val="both_deceased">
                <span class="sm bold">الوالدان كلاهما متوفيان</span>
              </button>
            </div>
          </div>

          ${a.parentsStatus === 'divorced' ? `
            <div class="bourse-q-block">
              <div class="sm bold" style="margin-bottom:7px">الولي الحاضن في حكم الطلاق</div>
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
          renderJobSelector('fatherJob', a.fatherJob, PARENT_JOBS, 'مهنة الأب') +
          renderJobSelector('motherJob', a.motherJob, PARENT_JOBS, 'مهنة الأم');
      } else if (a.parentsStatus === 'divorced') {
        const isMom = a.custodian === 'mother';
        bodyHtml = renderJobSelector(
          isMom ? 'motherJob' : 'fatherJob',
          isMom ? a.motherJob : a.fatherJob,
          PARENT_JOBS,
          isMom ? 'مهنة الأم الحاضنة' : 'مهنة الأب الحاضن'
        );
      } else if (a.parentsStatus === 'father_deceased') {
        bodyHtml = renderJobSelector('motherJob', a.motherJob, PARENT_JOBS, 'مهنة الأم');
      } else if (a.parentsStatus === 'mother_deceased') {
        bodyHtml = renderJobSelector('fatherJob', a.fatherJob, PARENT_JOBS, 'مهنة الأب');
      }
    }

    const isLastStep = (step >= totalSteps);

    return `
      <div class="sheet-title">مساعد المنحة الجامعية</div>
      <div class="bourse-progress-head">
        <span class="xs muted">الخطوة ${shownStep} من ${totalSteps}</span>
        <span class="xs bold" style="color:var(--accent)">${pct}%</span>
      </div>
      <div class="bourse-progress-bar"><div class="bourse-progress-fill" style="width:${pct}%"></div></div>

      <div class="bourse-wiz-body">${bodyHtml}</div>

      <div class="hero-row" style="margin-top:16px">
        ${step > 1 ? `<button type="button" class="btn btn-soft" style="flex:0.42" data-action="bourse-wiz-prev">${PDF_ICONS.back}<span>السابق</span></button>` : ''}
        <button type="button" class="btn btn-primary" style="flex:1" data-action="${isLastStep ? 'bourse-wiz-finish' : 'bourse-wiz-next'}">
          <span>${isLastStep ? 'عرض ملفاتي المطلوبة' : 'التالي'}</span>
        </button>
      </div>
    `;
  }

  // ====== Ultra-Clean, Organized Builder Rendering ======
  function renderThumbStrip(itemPages) {
    if (!itemPages.length) return '';
    return `
      <div class="bourse-thumb-strip">
        ${itemPages.map((pg, idx) => `
          <div class="bourse-chip-thumb">
            <img class="bourse-thumb" src="${pg.dataUrl}" alt="" style="transform:rotate(${pg.rotateDeg}deg)" />
            <span class="bourse-chip-num">${idx + 1}</span>
            <button type="button" class="bourse-chip-btn bourse-chip-rot" data-action="bourse-rotate" data-id="${pg.id}" aria-label="تدوير">${PDF_ICONS.rotate}</button>
            <button type="button" class="bourse-chip-btn bourse-chip-del" data-action="bourse-del-page" data-id="${pg.id}" aria-label="حذف">${PDF_ICONS.close}</button>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderCleanPdfCard(group, orderNum) {
    const { escapeHtml } = App;
    const reqItems = group.items.filter(it => it.required);
    const reqDone = reqItems.filter(it => getPagesForItem(it.id).length > 0).length;
    const totalPages = group.items.reduce((sum, it) => sum + getPagesForItem(it.id).length, 0);
    const isComplete = group.required ? (reqDone === reqItems.length && totalPages > 0) : (totalPages > 0);

    // Single-document PDF card (minimal, single row + horizontal thumbnails)
    if (!group.isBundle && group.items.length === 1) {
      const it = group.items[0];
      const itemPages = getPagesForItem(it.id);
      const cnt = itemPages.length;
      const done = cnt > 0;
      return `
        <div class="bourse-clean-card ${done ? 'is-done' : ''}">
          <div class="bourse-clean-row">
            <span class="bourse-num-badge ${done ? 'is-done' : ''}">${done ? PDF_ICONS.check : (orderNum || '•')}</span>
            <div class="bourse-clean-copy">
              <div class="sm bold">${escapeHtml(group.title)}</div>
              <div class="bourse-clean-sub ltr">${escapeHtml(group.pdfName)}${it.hint ? ` • <span dir="rtl">${escapeHtml(it.hint)}</span>` : ''}</div>
            </div>
            <button type="button" class="btn ${done ? 'btn-soft' : 'btn-primary-soft'} btn-xs" data-action="bourse-pick-item" data-item-id="${it.id}" data-item-label="${escapeHtml(it.label)}">
              ${PDF_ICONS.plus}<span>${done ? `${cnt} ✓` : 'إرفاق'}</span>
            </button>
          </div>
          ${renderThumbStrip(itemPages)}
        </div>
      `;
    }

    // Bundled PDF card (Autre_document.pdf)
    return `
      <div class="bourse-clean-card bourse-clean-bundle ${isComplete ? 'is-done' : ''}">
        <div class="bourse-clean-bundle-top">
          <span class="bourse-num-badge ${isComplete ? 'is-done' : ''}">${isComplete ? PDF_ICONS.check : (orderNum || '1')}</span>
          <div class="bourse-clean-copy">
            <div class="sm bold">${escapeHtml(group.title)}</div>
            <div class="bourse-clean-sub ltr">${escapeHtml(group.pdfName)} • <span dir="rtl">ملف PDF واحد</span></div>
          </div>
          <span class="tag ${isComplete ? 'tag-ok' : 'tag-req'}">${isComplete ? 'جاهز ✓' : `${reqDone}/${reqItems.length}`}</span>
        </div>

        <div class="bourse-clean-sublist">
          ${group.items.map(it => {
            const itemPages = getPagesForItem(it.id);
            const cnt = itemPages.length;
            const done = cnt > 0;
            return `
              <div class="bourse-clean-subitem">
                <div class="bourse-clean-subrow">
                  <span class="bourse-dot-mini ${done ? 'is-done' : (it.required ? 'is-req' : '')}"></span>
                  <div class="bourse-clean-copy">
                    <span class="sm ${done ? 'bold' : ''}">${escapeHtml(it.label)}</span>
                    ${!it.required ? `<span class="xs muted">اختياري</span>` : (it.hint ? `<span class="xs muted">${escapeHtml(it.hint)}</span>` : '')}
                  </div>
                  <button type="button" class="btn ${done ? 'btn-soft' : 'btn-primary-soft'} btn-xs" data-action="bourse-pick-item" data-item-id="${it.id}" data-item-label="${escapeHtml(it.label)}">
                    ${PDF_ICONS.plus}<span>${done ? `${cnt} ✓` : 'إرفاق'}</span>
                  </button>
                </div>
                ${renderThumbStrip(itemPages)}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderBuilderHtml() {
    const { escapeHtml } = App;
    const { groups, alerts } = computePersonalizedDossier(builderState.answers);
    const requiredGroups = groups.filter(g => g.required);
    const optionalGroups = groups.filter(g => !g.required);
    const { pdfJobs, missingRequiredItems } = getExportPlan(groups);

    const totalRequiredItems = groups.reduce((acc, g) => acc + g.items.filter(i => i.required).length, 0);
    const completedRequiredItems = totalRequiredItems - missingRequiredItems.length;
    const pct = totalRequiredItems ? Math.round((completedRequiredItems / totalRequiredItems) * 100) : 100;
    const allRequiredDone = missingRequiredItems.length === 0;

    const extraGroup = makeSingleGroup({
      id: 'extra',
      itemId: 'extra_item',
      title: 'وثائق إضافية',
      portalLabel: 'Documents supplémentaires',
      pdfName: 'Documents_supplementaires.pdf',
      required: false
    });

    const optHasPages = optionalGroups.some(g => g.items.some(it => getPagesForItem(it.id).length > 0))
      || getPagesForItem('extra_item').length > 0;

    const canExport = allRequiredDone && pdfJobs.length > 0 && !builderState.generating;
    const btnLabel = builderState.generating
      ? (builderState.generatingText || 'جاري تجهيز الملفات...')
      : (!allRequiredDone
          ? `أكمل الوثائق الأساسية (${completedRequiredItems}/${totalRequiredItems})`
          : `إنشاء وحفظ ${pdfJobs.length} ${pdfJobs.length === 1 ? 'ملف PDF' : 'ملفات PDF'}`);

    return `
      <div class="hero-row" style="margin-bottom:8px">
        <div class="sheet-title" style="margin:0;text-align:right">ملف المنحة (${requiredGroups.length} PDF)</div>
        <button type="button" class="btn btn-soft btn-xs" data-action="bourse-edit-quiz">${PDF_ICONS.edit}<span>تعديل</span></button>
      </div>

      <div class="bourse-progress-head">
        <span class="xs muted">${allRequiredDone ? 'جميع الوثائق الأساسية مكتملة ✓' : `اكتملت ${completedRequiredItems} من ${totalRequiredItems} وثائق أساسية`}</span>
        <span class="xs bold" style="color:var(--accent)">${pct}%</span>
      </div>
      <div class="bourse-progress-bar"><div class="bourse-progress-fill" style="width:${pct}%"></div></div>

      ${alerts.map(al => `
        <div class="bourse-alert bourse-alert-${al.tone}">
          <div class="xs bold">${escapeHtml(al.title)}</div>
          <div class="xs muted" style="margin-top:2px;line-height:1.5">${escapeHtml(al.text)}</div>
        </div>
      `).join('')}

      <div class="bourse-clean-list">
        ${requiredGroups.map((g, i) => renderCleanPdfCard(g, i + 1)).join('')}
      </div>

      <details class="bourse-opt-collapse" ${optHasPages ? 'open' : ''}>
        <summary class="bourse-opt-summary">
          <span class="xs bold muted">وثائق اختيارية (${optionalGroups.length + 1})</span>
          ${PDF_ICONS.chevronDown}
        </summary>
        <div class="bourse-clean-list" style="margin-top:8px">
          ${optionalGroups.map(g => renderCleanPdfCard(g, 0)).join('')}
          ${renderCleanPdfCard(extraGroup, 0)}
        </div>
      </details>

      <div class="bourse-toolbar-row">
        <div class="seg seg-subtle" style="width:148px">
          <button type="button" class="seg-btn ${builderState.sizePreset === '1mb' ? 'active' : ''}" data-action="bourse-set-size" data-val="1mb">≤ 1 MB</button>
          <button type="button" class="seg-btn ${builderState.sizePreset === '2mb' ? 'active' : ''}" data-action="bourse-set-size" data-val="2mb">≤ 2 MB</button>
        </div>
        <button type="button" class="bourse-pill-toggle ${builderState.enhanceDoc ? 'is-on' : ''}" data-action="bourse-toggle-enhance">
          <span>تحسين الوضوح</span>
          <span class="bourse-pill-dot"></span>
        </button>
        ${builderState.pages.length ? `<button type="button" class="btn btn-danger-soft btn-xs" data-action="bourse-clear-all">مسح</button>` : ''}
      </div>

      <button id="btnGenerateBoursePdf" type="button" class="btn btn-primary" data-action="bourse-generate-pdf" ${!canExport ? 'disabled' : ''}>
        ${PDF_ICONS.share}<span>${escapeHtml(btnLabel)}</span>
      </button>

      ${!allRequiredDone ? `
        <div class="xs muted" style="text-align:center;margin-top:7px;line-height:1.5">
          متبقي: ${escapeHtml(missingRequiredItems[0].label)}${missingRequiredItems.length > 1 ? ` و${missingRequiredItems.length - 1} أخرى` : ''}
        </div>
      ` : ''}

      ${builderState.exportedFiles.length ? `
        <button type="button" class="btn btn-soft btn-sm" style="margin-top:8px" data-action="bourse-view-done">
          <span>عرض الملفات الجاهزة (${builderState.exportedFiles.length})</span>
        </button>
      ` : ''}
    `;
  }

  function renderDoneHtml() {
    const { escapeHtml } = App;
    const files = builderState.exportedFiles || [];
    const savedCount = files.filter(f => f.savedToDocuments).length;

    return `
      <div class="hero-row" style="margin-bottom:10px">
        <div class="sheet-title" style="margin:0;text-align:right">ملفاتك جاهزة ✓</div>
        <button type="button" class="btn btn-soft btn-xs" data-action="bourse-back-builder">${PDF_ICONS.back}<span>تعديل</span></button>
      </div>

      <div class="bourse-portal-card">
        <div class="sm bold">ارفع ملفاتك الآن على موقع منحتي</div>
        <div class="xs muted" style="margin-top:3px;line-height:1.55">
          تم حفظ ${files.length} ${files.length === 1 ? 'ملف PDF' : 'ملفات PDF منفصلة'} (بدون ZIP). افتح تبويب <span class="ltr">Mes documents</span> وارفع كل ملف في خانته المطابقة.
        </div>
        ${savedCount > 0 ? `
          <div class="bourse-folder-pill">
            ${PDF_ICONS.folder}
            <span class="ltr">Documents/${EXPORT_FOLDER_REL}</span>
          </div>
        ` : ''}
        <button type="button" class="btn btn-primary" style="margin-top:10px" data-action="bourse-open-portal">
          ${PDF_ICONS.external}<span>التوجه لموقع منحتي (progres.mesrs.dz)</span>
        </button>
      </div>

      <div class="bourse-done-list">
        ${files.map((f, idx) => `
          <div class="bourse-done-item">
            <div class="bourse-done-copy">
              <div class="bourse-done-fname ltr">${escapeHtml(f.fileName)}</div>
              <div class="xs" style="color:var(--accent)">خانة: <span class="ltr">${escapeHtml(f.portalLabel)}</span></div>
              <div class="xs muted">${f.pageCount} ${f.pageCount === 1 ? 'صفحة' : 'صفحات'} • <span class="ltr">${formatBytesAr(f.sizeBytes)}</span></div>
            </div>
            <button type="button" class="btn btn-soft btn-xs" data-action="bourse-share-one" data-idx="${idx}">
              ${PDF_ICONS.shareSm}<span>${f.savedToDocuments ? 'مشاركة' : 'تنزيل'}</span>
            </button>
          </div>
        `).join('')}
      </div>

      <button type="button" class="btn btn-soft" style="margin-top:10px" data-action="bourse-share-all">
        ${PDF_ICONS.shareSm}<span>${savedCount > 0 ? 'مشاركة كل ملفات PDF معاً' : 'تنزيل كل ملفات PDF'}</span>
      </button>
    `;
  }

  function renderBoursePdfSheet() {
    if (!builderState.answersInitialized) {
      builderState.answers = defaultWizardAnswers();
      builderState.answersInitialized = true;
    }
    let html = '';
    if (builderState.mode === 'wizard') html = renderWizardHtml();
    else if (builderState.mode === 'done' && builderState.exportedFiles.length) html = renderDoneHtml();
    else html = renderBuilderHtml();
    App.openSheet(html);
  }

  async function generateAndExportAllPdfs() {
    if (builderState.generating) return;
    const { groups } = computePersonalizedDossier(builderState.answers);
    const { pdfJobs, missingRequiredItems } = getExportPlan(groups);

    if (missingRequiredItems.length > 0) {
      App.showToast(`يجب إرفاق: ${missingRequiredItems[0].label} أولاً`, 'danger');
      return;
    }
    if (!pdfJobs.length) {
      App.showToast('أضف صورة واحدة على الأقل للبدء', 'danger');
      return;
    }

    builderState.generating = true;
    builderState.exportedFiles = [];

    try {
      const results = [];
      for (let i = 0; i < pdfJobs.length; i++) {
        const job = pdfJobs[i];
        builderState.generatingText = `جاري تجهيز ${i + 1} من ${pdfJobs.length}...`;
        renderBoursePdfSheet();

        const pdfBytes = await buildOptimizedPdf(job.pages);
        const { savedToDocuments, cacheUri } = await saveSinglePdfToDevice(pdfBytes, job.fileName);

        results.push({
          groupId: job.groupId,
          title: job.title,
          portalLabel: job.portalLabel,
          fileName: job.fileName,
          pageCount: job.pages.length,
          sizeBytes: pdfBytes.length,
          includedLabels: job.includedLabels,
          pdfBytes,
          cacheUri,
          savedToDocuments
        });
      }

      builderState.exportedFiles = results;
      builderState.mode = 'done';

      const savedDocsCount = results.filter(r => r.savedToDocuments).length;
      App.showToast(
        savedDocsCount > 0
          ? `تم حفظ ${results.length} ملفات PDF منفصلة في المستندات ✓`
          : `تم تجهيز ${results.length} ملفات PDF منفصلة ✓`,
        'ok'
      );
    } catch (err) {
      App.showToast((err && err.message) || 'تعذّر إنشاء ملفات PDF', 'danger');
    } finally {
      builderState.generating = false;
      builderState.generatingText = '';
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
      builderState.exportedFiles = [];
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
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-edit-quiz') {
      builderState.mode = 'wizard';
      builderState.step = 1;
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-back-builder') {
      builderState.mode = 'builder';
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-view-done') {
      if (builderState.exportedFiles.length) {
        builderState.mode = 'done';
        renderBoursePdfSheet();
      }
      return true;
    }
    if (action === 'bourse-pick-item') {
      triggerFilePicker(el.dataset.itemId, el.dataset.itemLabel);
      return true;
    }
    if (action === 'bourse-rotate') {
      const pg = builderState.pages.find(p => p.id === el.dataset.id);
      if (pg) {
        pg.rotateDeg = (pg.rotateDeg + 90) % 360;
        builderState.exportedFiles = [];
        renderBoursePdfSheet();
      }
      return true;
    }
    if (action === 'bourse-del-page') {
      builderState.pages = builderState.pages.filter(p => p.id !== el.dataset.id);
      builderState.exportedFiles = [];
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-clear-all') {
      builderState.pages = [];
      builderState.exportedFiles = [];
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-set-size') {
      builderState.sizePreset = el.dataset.val === '2mb' ? '2mb' : '1mb';
      builderState.exportedFiles = [];
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-toggle-enhance') {
      builderState.enhanceDoc = !builderState.enhanceDoc;
      builderState.exportedFiles = [];
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-generate-pdf') {
      generateAndExportAllPdfs();
      return true;
    }
    if (action === 'bourse-share-one') {
      const idx = Number(el.dataset.idx);
      if (Number.isInteger(idx) && builderState.exportedFiles[idx]) {
        shareSingleExportedPdf(builderState.exportedFiles[idx]);
      }
      return true;
    }
    if (action === 'bourse-share-all') {
      shareAllExportedPdfs();
      return true;
    }
    if (action === 'bourse-open-portal') {
      openEminhaPortal();
      return true;
    }
    return false;
  }

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t && t.id === 'bourseFileInput') {
      handleFilesSelected(t.files);
    }
  });

  Object.assign(App, {
    openBoursePdfSheet: renderBoursePdfSheet,
    handleBourseAction,
    BoursePdfEngine: {
      EMINHA_PORTAL_URL,
      buildA4PdfBytes,
      sanitizePdfFileName,
      formatBytesAr,
      computePersonalizedDossier,
      getExportPlan
    }
  });
})(window);
