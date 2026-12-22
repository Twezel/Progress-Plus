(function (global) {
  'use strict';

  const App = global.WebetuApp;
  const EMINHA_PORTAL_URL = 'https://progres.mesrs.dz/';
  const EXPORT_FOLDER_REL = 'Progress-Plus/Dossier_Bourse';

  const PARENT_JOBS = [
    { id: 'salaried', label: 'أجير / موظف', sub: 'كشف الراتب السنوي (Fiche de paie)' },
    { id: 'merchant', label: 'تاجر / حرفي / مهنة حرة', sub: 'تصريح الدخل C20 + مستخرج الجداول (Extrait de rôle)' },
    { id: 'retired', label: 'متقاعد', sub: 'كشف المعاش السنوي (CNR / CASNOS)' },
    { id: 'unemployed', label: 'عاطل / ماكثة بالبيت', sub: 'شهادة عدم العمل مطبوعة بالحاسوب' },
    { id: 'mesrs', label: 'عامل بقطاع التعليم العالي', sub: 'شهادة عمل سارية (MESRS / ONOU)' },
    { id: 'farmer', label: 'فلاح', sub: 'بطاقة الفلاح + تصريح الدخل + مستخرج الجداول' },
    { id: 'abroad', label: 'عامل / مقيم بالخارج', sub: 'تصريح دخل قنصلي / كشف راتب بالخارج' }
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
    shareSm: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    external: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    back: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    edit: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    folder: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
    layers: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>'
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
      bacMode: 'regular',          // 'regular' | 'free' (for new students)
      priorUniReg: false,          // true if free candidate has a previous university registration
      over28: detectStudentOver28(),
      married: false,
      hasIncomeOrAnem: false,
      bornAbroad: false,
      spouseJob: 'unemployed',     // used when married === true
      parentsStatus: 'both_alive', // 'both_alive' | 'divorced' | 'father_deceased' | 'mother_deceased' | 'both_deceased'
      custodian: 'mother',         // 'mother' | 'father' (when divorced)
      fatherJob: 'salaried',
      motherJob: 'unemployed'
    };
  }

  const builderState = {
    mode: 'wizard',       // 'wizard' | 'builder' | 'done'
    step: 1,              // 1..4 inside wizard
    answers: defaultWizardAnswers(),
    answersInitialized: false,
    pages: [],            // [{ id, itemId, label, dataUrl, rotateDeg, origW, origH }]
    sizePreset: '1mb',    // '1mb' | '2mb' per PDF
    enhanceDoc: true,
    generating: false,
    generatingText: '',
    exportedFiles: [],    // [{ groupId, title, portalLabel, fileName, pageCount, sizeBytes, includedLabels, pdfBytes, cacheUri, savedToDocuments }]
    pendingItemId: 'extra_item',
    pendingItemLabel: 'وثيقة إضافية'
  };

  // ====== Rules Engine: Official Algerian PROGRES / E-MINHA PDF File Groups ======
  // Each "pdfGroup" = ONE separate exported PDF file matching an E-MINHA "+ Joindre" slot.
  // A pdfGroup can contain 1 item (single document) OR multiple items merged into ONE PDF
  // (e.g. Copie chèque barré + Certificat d'inscription + Relevé de notes Bac [+ CNAS + CASNOS + Arrêt bourse]).
  function roleMeta(prefixId) {
    if (prefixId === 'father') return { frOf: 'du père', fileSuffix: 'du_pere' };
    if (prefixId === 'mother') return { frOf: 'de la mère', fileSuffix: 'de_la_mere' };
    return { frOf: 'du conjoint', fileSuffix: 'du_conjoint' };
  }

  function makeSingleGroup({ id, title, portalLabel, pdfName, hint, required = true, itemId }) {
    const itId = itemId || id;
    return {
      id,
      title,
      portalLabel,
      pdfName,
      required,
      isBundle: false,
      bundleNote: '',
      items: [
        { id: itId, label: title, hint, required }
      ]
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
        hint: 'Relevé des émoluments من مؤسسة العمل (صفحة واحدة أو أكثر في نفس الملف)',
        required: true
      }));
    } else if (jobId === 'merchant') {
      out.push(makeSingleGroup({
        id: `${prefixId}_c20`,
        title: `تصريح الدخل الصافي السنوي C20 (${personRoleLabel})`,
        portalLabel: `Attestation de revenus ${rm.frOf} (originale C20)`,
        pdfName: `Attestation_de_revenus_${rm.fileSuffix}_C20.pdf`,
        hint: 'النسخة الأصلية C20 من مفتشية الضرائب',
        required: true
      }));
      out.push(makeSingleGroup({
        id: `${prefixId}_role`,
        title: `مستخرج الجداول الضريبية (${personRoleLabel})`,
        portalLabel: `Extrait de rôle ${rm.frOf}`,
        pdfName: `Extrait_de_role_${rm.fileSuffix}.pdf`,
        hint: 'خانة منفصلة في منحتي — مستخرج الجداول مصفّى من الضرائب',
        required: true
      }));
      out.push(makeSingleGroup({
        id: `${prefixId}_rc`,
        title: `نسخة السجل التجاري / بطاقة الحرفي (${personRoleLabel})`,
        portalLabel: `Registre de commerce / Carte artisan ${rm.frOf}`,
        pdfName: `Registre_commerce_ou_artisan_${rm.fileSuffix}.pdf`,
        hint: 'اختياري — احتياطي فقط إذا طلبته مديرية ولايتك',
        required: false
      }));
    } else if (jobId === 'retired') {
      out.push(makeSingleGroup({
        id: `${prefixId}_pension`,
        title: `كشف المعاش السنوي للتقاعد (${personRoleLabel})`,
        portalLabel: `Extrait de relevé de revenus annuel (CNR) ${rm.frOf}`,
        pdfName: `Extrait_releve_revenus_annuel_CNR_${rm.fileSuffix}.pdf`,
        hint: 'من الصندوق الوطني للتقاعد CNR أو CASNOS أو التقاعد العسكري',
        required: true
      }));
    } else if (jobId === 'unemployed') {
      out.push(makeSingleGroup({
        id: `${prefixId}_nonwork`,
        title: `شهادة عدم العمل مطبوعة بالحاسوب (${personRoleLabel})`,
        portalLabel: `Attestation non activité ${rm.frOf}`,
        pdfName: `Attestation_non_activite_${rm.fileSuffix}.pdf`,
        hint: 'من البلدية — يجب أن تكون مطبوعة بالحاسوب (تُرفض المكتوبة بخط اليد)',
        required: true
      }));
      out.push(makeSingleGroup({
        id: `${prefixId}_nonaffil`,
        title: `شهادة عدم الانتساب CNAS/CASNOS (${personRoleLabel})`,
        portalLabel: `Attestation non affiliation CNAS/CASNOS ${rm.frOf}`,
        pdfName: `Attestation_non_affiliation_${rm.fileSuffix}.pdf`,
        hint: 'اختياري — احتياطي فقط (تُطلب أحياناً في الطعون أو التحقق)',
        required: false
      }));
    } else if (jobId === 'mesrs') {
      const isSpouse = prefixId === 'spouse';
      out.push(makeSingleGroup({
        id: isSpouse ? 'spouse_mesrs_work' : 'parent_mesrs_work',
        title: `شهادة عمل بقطاع التعليم العالي (${personRoleLabel})`,
        portalLabel: isSpouse
          ? 'Attestation de travail du conjoint (MESRS)'
          : "Attestation de travail de l'un des parents",
        pdfName: isSpouse
          ? 'Attestation_de_travail_conjoint_MESRS.pdf'
          : 'Attestation_de_travail_de_l_un_des_parents.pdf',
        hint: 'شهادة عمل سارية المفعول من المؤسسة الجامعية أو المديرية',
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
        bundleNote: 'تُدمج بطاقة الفلاح مع تصريح الدخل C20 في ملف PDF واحد',
        items: [
          { id: `${prefixId}_farmer_card`, label: `بطاقة الفلاح (${personRoleLabel})`, hint: 'من الغرفة الفلاحية', required: true },
          { id: `${prefixId}_farmer_c20`, label: `تصريح الدخل C20 (${personRoleLabel})`, hint: 'من مفتشية الضرائب', required: true }
        ]
      });
      out.push(makeSingleGroup({
        id: `${prefixId}_role`,
        title: `مستخرج الجداول الضريبية (${personRoleLabel})`,
        portalLabel: `Extrait de rôle ${rm.frOf}`,
        pdfName: `Extrait_de_role_${rm.fileSuffix}.pdf`,
        hint: 'مستخرج الجداول من مفتشية الضرائب',
        required: true
      }));
    } else if (jobId === 'abroad') {
      out.push({
        id: `${prefixId}_abroad`,
        title: `ملف دخل المقيم بالخارج (${personRoleLabel})`,
        portalLabel: `Déclaration de revenus à l'étranger ${rm.frOf}`,
        pdfName: `Declaration_revenus_etranger_${rm.fileSuffix}.pdf`,
        required: true,
        isBundle: true,
        bundleNote: 'يُدمج تصريح الدخل القنصلي/الراتب مع بطاقة الإقامة في ملف PDF واحد',
        items: [
          { id: `${prefixId}_abroad_rev`, label: `تصريح الدخل القنصلي / كشف الراتب (${personRoleLabel})`, hint: 'وثيقة الدخل بالخارج', required: true },
          { id: `${prefixId}_abroad_res`, label: `بطاقة الإقامة بالخارج (${personRoleLabel})`, hint: 'نسخة واضحة من بطاقة الإقامة', required: false }
        ]
      });
    } else if (jobId === 'student') {
      out.push(makeSingleGroup({
        id: `${prefixId}_student_cert`,
        title: `شهادة التسجيل الجامعي (${personRoleLabel})`,
        portalLabel: "Certificat d'inscription du conjoint",
        pdfName: 'Certificat_inscription_du_conjoint.pdf',
        hint: 'تُثبت أن الزوج(ة) طالب(ة) أيضاً ولا يتقاضى أجراً',
        required: true
      }));
    }
    return out;
  }

  function buildStudentBaseBundle(ans) {
    const items = [];
    let title = 'ملف الطالب القاعدي المجمّع (PDF واحد)';
    let portalLabel = 'Copie chèque barré';
    let pdfName = 'Copie_cheque_barre.pdf';
    let bundleNote = '';

    if (ans.studentType === 'new') {
      items.push({
        id: 'ccp',
        label: 'صك بريدي مشطوب (Chèque CCP barré)',
        hint: 'باسم الطالب شخصياً حصراً (أو وصل فتح الحساب البريدي)',
        required: true
      });
      items.push({
        id: 'enrol_cert',
        label: 'شهادة التسجيل الجامعي للسنة الجارية',
        hint: 'بعد تأكيد التسجيل ودفع الحقوق في PROGRES',
        required: true
      });
      items.push({
        id: 'bac_notes',
        label: 'نسخة من كشف نقاط البكالوريا',
        hint: 'صورة واضحة لكشف نقاط شهادة البكالوريا',
        required: true
      });

      if (ans.bacMode === 'free') {
        items.push({
          id: 'cnas_free',
          label: 'شهادة عدم الانتساب CNAS (مترشح حر)',
          hint: 'تُستخرج إلكترونياً من فضاء الهناء elhanaa.cnas.dz',
          required: true
        });
        items.push({
          id: 'casnos_free',
          label: 'شهادة عدم الانتساب CASNOS (مترشح حر)',
          hint: 'تُستخرج إلكترونياً من ضمانكم damancom.casnos.dz',
          required: true
        });
        if (ans.priorUniReg) {
          items.push({
            id: 'bourse_stop',
            label: 'شهادة توقيف أو عدم تقاضي المنحة',
            hint: 'مطلوبة لأنك تملك تسجيلاً جامعياً سابقاً (من المديرية السابقة)',
            required: true
          });
          bundleNote = 'تُدمج هذه الوثائق الست (صك بريدي + شهادة التسجيل + كشف البكالوريا + CNAS + CASNOS + شهادة توقيف/عدم تقاضي المنحة) في ملف PDF واحد يُرفع في خانة Copie chèque barré.';
        } else {
          bundleNote = 'تُدمج هذه الوثائق الخمس (صك بريدي + شهادة التسجيل + كشف البكالوريا + CNAS + CASNOS) كلها في ملف PDF واحد يُرفع في خانة Copie chèque barré.';
        }
        items.push({
          id: 'free_honor',
          label: 'تصريح شرفي مصادق عليه (مترشح حر)',
          hint: 'اختياري — أضفه داخل نفس الملف إذا طلبته مديرية ولايتك',
          required: false
        });
      } else {
        bundleNote = 'تُدمج الوثائق الثلاث (صك بريدي مشطوب + شهادة التسجيل + كشف نقاط البكالوريا) في ملف PDF واحد فقط يُرفع في خانة Copie chèque barré.';
      }
    } else if (ans.studentType === 'returning') {
      title = 'ملف الطالب القاعدي للتجديد (PDF واحد)';
      bundleNote = 'تُدمج وثائق التسجيل والنجاح (والصك البريدي إن تغيّر) في ملف PDF واحد.';
      items.push({
        id: 'enrol_cert',
        label: 'شهادة التسجيل / إعادة التسجيل للسنة الجارية',
        hint: 'الشهادة المدرسية الجديدة بعد تأكيد التسجيل البيداغوجي',
        required: true
      });
      items.push({
        id: 'prev_success',
        label: 'شهادة النجاح / كشف نقاط السنة الماضية',
        hint: 'مطلوبة خاصةً عند الانتقال للماستر 1 أو بعد سنة إعادة',
        required: true
      });
      items.push({
        id: 'ccp',
        label: 'صك بريدي مشطوب (CCP) باسم الطالب',
        hint: 'اختياري — أرفقه إذا غيّرت حسابك البريدي أو عند الانتقال للماستر',
        required: false
      });
      items.push({
        id: 'bac_notes',
        label: 'نسخة من كشف نقاط البكالوريا',
        hint: 'اختياري — احتياطي عند إعادة تكوين الملف',
        required: false
      });
    } else if (ans.studentType === 'transfer') {
      title = 'ملف التحويل القاعدي (PDF واحد)';
      bundleNote = 'تُدمج وثائق الطالب الأساسية وطلب التحويل معاً في ملف PDF واحد.';
      items.push({
        id: 'ccp',
        label: 'صك بريدي مشطوب (Chèque CCP barré)',
        hint: 'باسم الطالب شخصياً لتفادي أي تأخر في صب المنحة',
        required: true
      });
      items.push({
        id: 'enrol_cert',
        label: 'شهادة التسجيل بالمؤسسة الجامعية الجديدة',
        hint: 'مستخرجة من PROGRES',
        required: true
      });
      items.push({
        id: 'transfer_req',
        label: 'طلب خطي لتحويل ملف المنحة',
        hint: 'موجّه إلى مصلحة المنح بمديرية الخدمات الجديدة',
        required: true
      });
      items.push({
        id: 'bac_notes',
        label: 'نسخة من كشف نقاط البكالوريا',
        hint: 'اختياري — احتياطي لملف التحويل في بعض الولايات',
        required: false
      });
    } else if (ans.studentType === 'appeal') {
      title = 'ملف الطعن الإلكتروني (PDF واحد)';
      portalLabel = 'Document corrigé (Recours E-MINHA)';
      pdfName = 'Document_corrige_Recours.pdf';
      bundleNote = 'أرفق الوثيقة المصحّحة سبب الرفض (ويمكن دمج أي وثيقة مكمّلة معها في نفس الملف).';
      items.push({
        id: 'appeal_reason',
        label: 'الوثيقة المصحّحة سبب الرفض في منحتي',
        hint: 'راجع سبب الرفض في «طلباتي» وأرفق النسخة الصحيحة والواضحة',
        required: true
      });
      items.push({
        id: 'ccp',
        label: 'صك بريدي مشطوب (CCP)',
        hint: 'اختياري — أضفه إذا كان سبب الرفض متعلقاً بالحساب البريدي',
        required: false
      });
      items.push({
        id: 'bac_notes',
        label: 'نسخة من كشف نقاط البكالوريا',
        hint: 'اختياري — أضفها إذا طُلبت في الطعن',
        required: false
      });
    }

    // Extra student-level docs merged cleanly into the student base PDF bundle
    if (ans.over28) {
      if (!items.some(it => it.id === 'cnas_free')) {
        items.push({
          id: 'student_cnas',
          label: 'شهادة عدم الانتساب للطالب (CNAS + CASNOS)',
          hint: 'مطلوبة للطلبة فوق 28 سنة — تُدمج مع ملف الطالب',
          required: true
        });
      }
      items.push({
        id: 'student_nonwork',
        label: 'شهادة عدم العمل للطالب (مطبوعة بالحاسوب)',
        hint: 'من البلدية — تُدمج مع ملف الطالب',
        required: true
      });
    }

    if (ans.bornAbroad) {
      items.push({
        id: 'nationality',
        label: 'شهادة الجنسية الجزائرية',
        hint: 'للمولودين بالخارج أو لأبوين مولودين بالخارج — تُدمج مع ملف الطالب',
        required: true
      });
    }

    return {
      id: 'student_base_bundle',
      title,
      portalLabel,
      pdfName,
      required: true,
      isBundle: items.length > 1,
      bundleNote,
      items
    };
  }

  function computePersonalizedDossier(ans) {
    const groups = [];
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

    // 2. Student base bundled PDF (1 single merged PDF for Copie chèque barré slot)
    groups.push(buildStudentBaseBundle(ans));

    // 3. Family & Income PDF groups (each matches its exact E-MINHA "+ Joindre" slot)
    if (ans.married) {
      groups.push(makeSingleGroup({
        id: 'marriage_cert',
        title: 'نسخة من عقد الزواج (أو الدفتر العائلي)',
        portalLabel: 'Acte de mariage',
        pdfName: 'Acte_de_mariage.pdf',
        hint: 'تثبت الحالة العائلية للطالب المتزوج/المتزوجة',
        required: true
      }));
      groups.push(...groupsForPersonJob(ans.spouseJob, 'الزوج/الزوجة', 'spouse'));
      if (ans.spouseJob === 'student') {
        alerts.push({
          tone: 'ok',
          title: 'استفادة الزوجين الطالبين معاً',
          text: 'يمكن للزوج والزوجة الطالبين الاستفادة من المنحة معاً بشرط عدم تقاضي أي منهما راتباً أو منحة بطالة.'
        });
      }
    } else if (ans.parentsStatus === 'both_deceased') {
      groups.push(makeSingleGroup({
        id: 'father_death',
        title: 'شهادة وفاة الأب',
        portalLabel: 'Acte de décès du père',
        pdfName: 'Acte_de_deces_du_pere.pdf',
        hint: 'من البلدية',
        required: true
      }));
      groups.push(makeSingleGroup({
        id: 'mother_death',
        title: 'شهادة وفاة الأم',
        portalLabel: 'Acte de décès de la mère',
        pdfName: 'Acte_de_deces_de_la_mere.pdf',
        hint: 'من البلدية',
        required: true
      }));
      alerts.push({
        tone: 'ok',
        title: 'استفادة كاملة 100% (يتيم الأبوين)',
        text: 'تكفي شهادتا الوفاة مع ملف الطالب القاعدي للاستفادة من القيمة الكاملة للمنحة.'
      });
    } else if (ans.parentsStatus === 'divorced') {
      groups.push(makeSingleGroup({
        id: 'divorce_judgment',
        title: 'نسخة من الحكم القضائي للطلاق (يبيّن الحاضن)',
        portalLabel: 'Copie de jugement',
        pdfName: 'Copie_de_jugement.pdf',
        hint: 'يمكنك إرفاق كل صفحات الحكم معاً لتُدمج تلقائياً في ملف PDF واحد',
        required: true
      }));
      const isMom = ans.custodian === 'mother';
      const job = isMom ? ans.motherJob : ans.fatherJob;
      const roleLbl = isMom ? 'الأم الحاضنة' : 'الأب الحاضن';
      groups.push(...groupsForPersonJob(job, roleLbl, isMom ? 'mother' : 'father'));
    } else if (ans.parentsStatus === 'father_deceased') {
      groups.push(makeSingleGroup({
        id: 'father_death',
        title: 'شهادة وفاة الأب',
        portalLabel: 'Acte de décès du père',
        pdfName: 'Acte_de_deces_du_pere.pdf',
        hint: 'من البلدية',
        required: true
      }));
      groups.push(...groupsForPersonJob(ans.motherJob, 'الأم', 'mother'));
    } else if (ans.parentsStatus === 'mother_deceased') {
      groups.push(makeSingleGroup({
        id: 'mother_death',
        title: 'شهادة وفاة الأم',
        portalLabel: 'Acte de décès de la mère',
        pdfName: 'Acte_de_deces_de_la_mere.pdf',
        hint: 'من البلدية',
        required: true
      }));
      groups.push(...groupsForPersonJob(ans.fatherJob, 'الأب', 'father'));
    } else {
      // Both alive & married
      const oneIsMesrs = ans.fatherJob === 'mesrs' || ans.motherJob === 'mesrs';
      if (oneIsMesrs) {
        alerts.push({
          tone: 'ok',
          title: 'أبناء عمال قطاع التعليم العالي',
          text: 'يكفي تقديم شهادة عمل سارية المفعول لأحد الوالدين العامل بقطاع التعليم العالي (MESRS/ONOU) في خانة Attestation de travail de l\'un des parents.'
        });
        const mesrsRole = (ans.fatherJob === 'mesrs' && ans.motherJob === 'mesrs')
          ? 'الأب أو الأم'
          : (ans.fatherJob === 'mesrs' ? 'الأب' : 'الأم');
        groups.push(...groupsForPersonJob('mesrs', mesrsRole, ans.fatherJob === 'mesrs' ? 'father' : 'mother'));
      } else {
        groups.push(...groupsForPersonJob(ans.fatherJob, 'الأب', 'father'));
        groups.push(...groupsForPersonJob(ans.motherJob, 'الأم', 'mother'));
      }
    }

    if (!alerts.some(a => a.tone === 'danger' || a.tone === 'ok')) {
      alerts.push({
        tone: 'info',
        title: 'سقف الدخل المعتمد (تحديث 2026)',
        text: 'قيمة المنحة 2000 دج/شهر (6000 دج كل ثلاثي) بشرط ألا يتجاوز صافي دخل الأولياء المجمّع 10 مرات الأجر الأدنى (240,000 دج/شهر حسب مرسوم 26-01).'
      });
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
          text: `عدد الملفات: ${uris.length} ملفات PDF منفصلة جاهزة لمنصة منحتي`,
          files: uris,
          dialogTitle: 'مشاركة جميع ملفات PDF (بدون ZIP)'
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
        title: 'وثائق إضافية أخرى',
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
      App.showToast(maxPerItem - currentItemCount <= 0 ? 'الحد الأقصى 10 صور لهذه الوثيقة' : 'تم بلوغ الحد الأقصى الإجمالي للصور (45 صورة)', 'danger');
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

  function movePageWithinItem(pageId, direction) {
    const idx = builderState.pages.findIndex(p => p.id === pageId);
    if (idx < 0) return;
    const itemId = builderState.pages[idx].itemId;
    const indices = [];
    for (let i = 0; i < builderState.pages.length; i++) {
      if (builderState.pages[i].itemId === itemId) indices.push(i);
    }
    const pos = indices.indexOf(idx);
    const targetPos = pos + direction;
    if (pos < 0 || targetPos < 0 || targetPos >= indices.length) return;
    const swapIdx = indices[targetPos];
    const tmp = builderState.pages[idx];
    builderState.pages[idx] = builderState.pages[swapIdx];
    builderState.pages[swapIdx] = tmp;
    builderState.exportedFiles = [];
  }

  // ====== Interactive Wizard Rendering ======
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

          ${a.bacMode === 'free' ? `
            <div class="bourse-q-block">
              <div class="sm bold" style="margin-bottom:8px">هل لديك تسجيل جامعي سابق (بكالوريا سابقة)؟</div>
              <div class="bourse-yn-row">
                <button type="button" class="bourse-yn-btn ${!a.priorUniReg ? 'is-selected' : ''}" data-action="bourse-ans" data-key="priorUniReg" data-val="false">لا (أول تسجيل جامعي)</button>
                <button type="button" class="bourse-yn-btn ${a.priorUniReg ? 'is-selected' : ''}" data-action="bourse-ans" data-key="priorUniReg" data-val="true">نعم (لدي تسجيل سابق)</button>
              </div>
              <div class="xs muted" style="margin-top:5px">في حال وجود تسجيل جامعي سابق تُضاف شهادة توقيف أو عدم تقاضي المنحة داخل نفس الملف المجمّع.</div>
            </div>
          ` : ''}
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
          <span>${isLastStep ? 'عرض ملفات PDF المطلوبة لحالتك' : 'التالي'}</span>
        </button>
      </div>
    `;
  }

  // ====== Builder Rendering (PDF Groups with Single or Bundled Sub-Items) ======
  function renderItemThumbs(itemPages) {
    const cnt = itemPages.length;
    if (!cnt) return '';
    return `
      <div class="bourse-slot-pages">
        ${itemPages.map((pg, idx) => `
          <div class="bourse-mini-page">
            <div class="bourse-mini-thumb-wrap">
              <img class="bourse-thumb" src="${pg.dataUrl}" alt="" style="transform:rotate(${pg.rotateDeg}deg)" />
              <span class="bourse-page-num">${idx + 1}</span>
            </div>
            <div class="bourse-mini-meta">
              <span class="xs bold">صورة ${idx + 1} من ${cnt}${pg.rotateDeg ? ` • ${pg.rotateDeg}°` : ''}</span>
              <div class="bourse-page-actions">
                <button type="button" class="btn btn-soft btn-xs" data-action="bourse-rotate" data-id="${pg.id}" aria-label="تدوير 90 درجة">${PDF_ICONS.rotate}</button>
                ${cnt > 1 ? `<button type="button" class="btn btn-soft btn-xs" data-action="bourse-move-up" data-id="${pg.id}" ${idx === 0 ? 'disabled' : ''} aria-label="تقديم">${PDF_ICONS.up}</button>` : ''}
                ${cnt > 1 ? `<button type="button" class="btn btn-soft btn-xs" data-action="bourse-move-down" data-id="${pg.id}" ${idx === cnt - 1 ? 'disabled' : ''} aria-label="تأخير">${PDF_ICONS.down}</button>` : ''}
                <button type="button" class="btn btn-danger-soft btn-xs" data-action="bourse-del-page" data-id="${pg.id}" aria-label="حذف">${PDF_ICONS.trash}</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderPdfGroupCard(group, orderNum) {
    const { escapeHtml } = App;
    const reqItems = group.items.filter(it => it.required);
    const reqDone = reqItems.filter(it => getPagesForItem(it.id).length > 0).length;
    const totalGroupPages = group.items.reduce((sum, it) => sum + getPagesForItem(it.id).length, 0);
    const groupComplete = group.required ? (reqDone === reqItems.length && totalGroupPages > 0) : (totalGroupPages > 0);

    // Single-document PDF card
    if (!group.isBundle && group.items.length === 1) {
      const it = group.items[0];
      const itemPages = getPagesForItem(it.id);
      const cnt = itemPages.length;
      const done = cnt > 0;
      const badgeHtml = done
        ? `<span class="tag tag-ok">${cnt} ${cnt === 1 ? 'صفحة' : 'صفحات'} ✓</span>`
        : (group.required ? `<span class="tag tag-req">أساسي</span>` : `<span class="tag">اختياري</span>`);

      return `
        <div class="bourse-slot-card ${done ? 'is-done' : (group.required ? 'is-missing' : '')}">
          <button type="button" class="bourse-slot-head" data-action="bourse-pick-item" data-item-id="${it.id}" data-item-label="${escapeHtml(it.label)}">
            <span class="bourse-slot-ico">${done ? PDF_ICONS.check : PDF_ICONS.plus}</span>
            <span class="bourse-slot-copy">
              <span class="sm bold">${orderNum ? `ملف ${orderNum}: ` : ''}${escapeHtml(group.title)}</span>
              <span class="bourse-portal-tag ltr">خانة منحتي: ${escapeHtml(group.portalLabel)}</span>
              <span class="xs muted">${escapeHtml(it.hint)}</span>
            </span>
            ${badgeHtml}
          </button>

          <div class="bourse-slot-foot">
            <span class="bourse-pdf-pill ltr">${escapeHtml(group.pdfName)}</span>
            <button type="button" class="btn btn-soft btn-xs" data-action="bourse-pick-item" data-item-id="${it.id}" data-item-label="${escapeHtml(it.label)}">
              ${PDF_ICONS.plus}<span>${done ? 'إضافة صفحة' : 'إرفاق صورة'}</span>
            </button>
          </div>

          ${renderItemThumbs(itemPages)}
        </div>
      `;
    }

    // Multi-document Bundled PDF card (e.g. CCP + Inscription + Bac [+ CNAS + CASNOS + Arrêt bourse] in ONE PDF!)
    const badgeHtml = groupComplete
      ? `<span class="tag tag-ok">جاهز (${totalGroupPages} ${totalGroupPages === 1 ? 'صفحة' : 'صفحات'}) ✓</span>`
      : `<span class="tag tag-req">${reqDone}/${reqItems.length} أساسي</span>`;

    return `
      <div class="bourse-slot-card bourse-bundle-card ${groupComplete ? 'is-done' : 'is-missing'}">
        <div class="bourse-bundle-head">
          <div class="bourse-bundle-title-row">
            <span class="bourse-slot-ico">${groupComplete ? PDF_ICONS.check : PDF_ICONS.layers}</span>
            <div class="bourse-slot-copy">
              <span class="sm bold">${orderNum ? `ملف ${orderNum}: ` : ''}${escapeHtml(group.title)}</span>
              <span class="bourse-portal-tag ltr">خانة منحتي: ${escapeHtml(group.portalLabel)}</span>
            </div>
            ${badgeHtml}
          </div>
          ${group.bundleNote ? `<div class="bourse-bundle-note">${escapeHtml(group.bundleNote)}</div>` : ''}
          <div class="bourse-bundle-filebar">
            <span class="xs muted">اسم ملف الـ PDF المجمّع:</span>
            <span class="bourse-pdf-pill ltr" style="text-align:left">${escapeHtml(group.pdfName)}</span>
          </div>
        </div>

        <div class="bourse-subitems">
          ${group.items.map((it, idx) => {
            const itemPages = getPagesForItem(it.id);
            const cnt = itemPages.length;
            const done = cnt > 0;
            return `
              <div class="bourse-subitem ${done ? 'is-done' : (it.required ? 'is-missing' : '')}">
                <div class="bourse-subitem-row">
                  <span class="bourse-sub-dot ${done ? 'is-done' : ''}">${done ? PDF_ICONS.check : (idx + 1)}</span>
                  <div class="bourse-slot-copy">
                    <span class="sm bold">${escapeHtml(it.label)}</span>
                    <span class="xs muted">${escapeHtml(it.hint)}</span>
                  </div>
                  <div class="bourse-subitem-right">
                    ${done
                      ? `<span class="tag tag-ok">${cnt} ✓</span>`
                      : (it.required ? `<span class="tag tag-req">أساسي</span>` : `<span class="tag">اختياري</span>`)}
                    <button type="button" class="btn btn-soft btn-xs" data-action="bourse-pick-item" data-item-id="${it.id}" data-item-label="${escapeHtml(it.label)}">
                      ${PDF_ICONS.plus}<span>${done ? 'إضافة' : 'تصوير/إرفاق'}</span>
                    </button>
                  </div>
                </div>
                ${renderItemThumbs(itemPages)}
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
    const allRequiredDone = missingRequiredItems.length === 0;

    const extraGroup = makeSingleGroup({
      id: 'extra',
      itemId: 'extra_item',
      title: 'وثائق إضافية أخرى',
      portalLabel: 'Documents supplémentaires',
      pdfName: 'Documents_supplementaires.pdf',
      hint: 'اختياري — أي وثيقة إضافية تطلبها مديرية ولايتك (ملف PDF مستقل)',
      required: false
    });

    const canExport = allRequiredDone && pdfJobs.length > 0 && !builderState.generating;
    const btnLabel = builderState.generating
      ? (builderState.generatingText || 'جاري إنشاء وحفظ ملفات PDF...')
      : (!allRequiredDone
          ? `أكمل الوثائق الأساسية أولاً (${completedRequiredItems}/${totalRequiredItems})`
          : `إنشاء وحفظ ${pdfJobs.length} ${pdfJobs.length === 1 ? 'ملف PDF' : 'ملفات PDF منفصلة'}`);

    return `
      <div class="hero-row" style="margin-bottom:8px">
        <div class="sheet-title" style="margin:0;text-align:right">ملفات منحتي المطلوبة (${requiredGroups.length} PDF)</div>
        <button type="button" class="btn btn-soft btn-xs" data-action="bourse-edit-quiz">${PDF_ICONS.edit}<span>تعديل الإجابات</span></button>
      </div>

      <div class="bourse-note-strip">
        سيُنشئ التطبيق <strong>${requiredGroups.length} ${requiredGroups.length === 1 ? 'ملف PDF أساسي' : 'ملفات PDF أساسية'}</strong> مطابقة تماماً لخانات منحتي (بدون ZIP): ملفات الطالب القاعدية تُدمج تلقائياً في <strong>PDF واحد</strong>، وكل وثيقة للوالدين في <strong>PDF مستقل</strong> باسم خانتها.
      </div>

      ${alerts.map(al => `
        <div class="bourse-alert bourse-alert-${al.tone}">
          <div class="sm bold">${escapeHtml(al.title)}</div>
          <div class="xs" style="margin-top:3px;line-height:1.55">${escapeHtml(al.text)}</div>
        </div>
      `).join('')}

      <div class="settings-section">
        <div class="hero-row" style="margin-bottom:8px">
          <div class="settings-sec-title" style="margin:0">1. ملفات PDF الأساسية لحالتك (${completedRequiredItems}/${totalRequiredItems} وثيقة)</div>
          ${allRequiredDone
            ? `<span class="tag tag-ok">مكتملة ✓</span>`
            : `<span class="tag tag-req">متبقي ${missingRequiredItems.length}</span>`}
        </div>
        <div class="bourse-checklist">
          ${requiredGroups.map((g, i) => renderPdfGroupCard(g, i + 1)).join('')}
        </div>
      </div>

      <div class="settings-section">
        <div class="hero-row" style="margin-bottom:8px">
          <div class="settings-sec-title" style="margin:0">2. ملفات اختيارية / احتياطية (لا تمنع التصدير)</div>
          ${builderState.pages.length ? `<button type="button" class="btn btn-danger-soft btn-xs" data-action="bourse-clear-all">مسح كل الصور</button>` : ''}
        </div>
        <div class="bourse-checklist">
          ${optionalGroups.map(g => renderPdfGroupCard(g, 0)).join('')}
          ${renderPdfGroupCard(extraGroup, 0)}
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-sec-title">إعدادات الضغط والجودة لكل ملف PDF</div>
        <div class="settings-group">
          <div class="settings-row">
            <span class="sm bold">الحد الأقصى لكل PDF</span>
            <div class="seg seg-subtle" style="width:186px">
              <button type="button" class="seg-btn ${builderState.sizePreset === '1mb' ? 'active' : ''}" data-action="bourse-set-size" data-val="1mb">≤ 1 MB</button>
              <button type="button" class="seg-btn ${builderState.sizePreset === '2mb' ? 'active' : ''}" data-action="bourse-set-size" data-val="2mb">≤ 2 MB</button>
            </div>
          </div>
          <div class="settings-divider"></div>
          <div class="settings-row">
            <div>
              <div class="sm bold">تحسين وضوح الوثائق</div>
              <div class="xs muted">تباين وإضاءة واضحة مثل الماسح الضوئي</div>
            </div>
            <label class="switch">
              <input id="bourseEnhanceToggle" type="checkbox" ${builderState.enhanceDoc ? 'checked' : ''} />
              <span class="switch-track"></span>
            </label>
          </div>
        </div>
      </div>

      ${!allRequiredDone ? `
        <div class="bourse-missing-box">
          <div class="sm bold">يجب إرفاق جميع الوثائق الأساسية قبل التصدير (متبقي ${missingRequiredItems.length})</div>
          <div class="xs" style="margin-top:4px;line-height:1.6">
            المتبقي: ${missingRequiredItems.map(m => escapeHtml(m.label)).join(' • ')}
          </div>
        </div>
      ` : ''}

      <button id="btnGenerateBoursePdf" type="button" class="btn btn-primary" data-action="bourse-generate-pdf" ${!canExport ? 'disabled' : ''}>
        ${PDF_ICONS.share}<span>${escapeHtml(btnLabel)}</span>
      </button>

      ${builderState.exportedFiles.length ? `
        <button type="button" class="btn btn-soft btn-sm" style="margin-top:8px" data-action="bourse-view-done">
          <span>عرض الملفات الجاهزة والتوجه لموقع منحتي (${builderState.exportedFiles.length})</span>
        </button>
      ` : ''}
    `;
  }

  function renderDoneHtml() {
    const { escapeHtml } = App;
    const files = builderState.exportedFiles || [];
    const savedCount = files.filter(f => f.savedToDocuments).length;

    return `
      <div class="hero-row" style="margin-bottom:8px">
        <div class="sheet-title" style="margin:0;text-align:right">ملفاتك جاهزة لمنصة منحتي ✓</div>
        <button type="button" class="btn btn-soft btn-xs" data-action="bourse-back-builder">${PDF_ICONS.back}<span>تعديل</span></button>
      </div>

      <div class="bourse-portal-card">
        <div class="sm bold">الخطوة الأخيرة: ارفع ملفاتك على موقع منحتي</div>
        <div class="xs" style="margin-top:4px;line-height:1.65">
          تم تجهيز <strong>${files.length}</strong> ${files.length === 1 ? 'ملف PDF مستقل' : 'ملفات PDF منفصلة'} (بدون ضغط ZIP) ومسمّاة حسب خانات البوابة.
          توجّه الآن إلى موقع منحتي الرسمي، افتح تبويب <strong class="ltr">Mes documents</strong> ثم اضغط <strong class="ltr">+ Joindre</strong> أمام كل خانة لإرفاق الملف المطابق لاسمها.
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

      <div class="settings-section">
        <div class="settings-sec-title">دليل مطابقة ملفات PDF مع خانات منحتي (${files.length})</div>
        <div class="bourse-done-list">
          ${files.map((f, idx) => `
            <div class="bourse-done-item">
              <div class="bourse-done-copy">
                <div class="bourse-done-fname ltr">${escapeHtml(f.fileName)}</div>
                <div class="xs bold" style="color:var(--accent)">← خانة: <span class="ltr">${escapeHtml(f.portalLabel)}</span></div>
                <div class="xs muted">${escapeHtml(f.title)} • ${f.pageCount} ${f.pageCount === 1 ? 'صفحة' : 'صفحات'} • <span class="ltr">${formatBytesAr(f.sizeBytes)}</span></div>
                ${f.includedLabels && f.includedLabels.length > 1 ? `
                  <div class="xs muted" style="margin-top:2px">يضم معاً: ${f.includedLabels.map(escapeHtml).join(' + ')}</div>
                ` : ''}
              </div>
              <button type="button" class="btn btn-soft btn-xs" data-action="bourse-share-one" data-idx="${idx}">
                ${PDF_ICONS.shareSm}<span>${f.savedToDocuments ? 'مشاركة' : 'تنزيل'}</span>
              </button>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="hero-row" style="margin-top:12px">
        <button type="button" class="btn btn-soft" style="flex:1" data-action="bourse-share-all">
          ${PDF_ICONS.shareSm}<span>${savedCount > 0 ? 'مشاركة كل ملفات PDF معاً' : 'تنزيل كل ملفات PDF منفردة'}</span>
        </button>
      </div>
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
        builderState.generatingText = `جاري تجهيز ملف ${i + 1} من ${pdfJobs.length}...`;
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
      if (savedDocsCount > 0) {
        App.showToast(`تم حفظ ${results.length} ملفات PDF منفصلة في المستندات ✓`, 'ok');
      } else {
        App.showToast(`تم تجهيز ${results.length} ملفات PDF منفصلة ✓`, 'ok');
      }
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
    if (action === 'bourse-move-up') {
      movePageWithinItem(el.dataset.id, -1);
      renderBoursePdfSheet();
      return true;
    }
    if (action === 'bourse-move-down') {
      movePageWithinItem(el.dataset.id, 1);
      renderBoursePdfSheet();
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
    if (!t) return;
    if (t.id === 'bourseFileInput') {
      handleFilesSelected(t.files);
    } else if (t.id === 'bourseEnhanceToggle') {
      builderState.enhanceDoc = Boolean(t.checked);
      builderState.exportedFiles = [];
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
