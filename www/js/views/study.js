(function (global) {
  'use strict';

  const App = global.WebetuApp;
  const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);
  const pick = (a, b) => (global.I18n ? global.I18n.pick(a, b) : (a || b || ''));

  function renderStudy() {
    if (App.ui.studyTab === 'grades') renderGrades();
    else if (App.ui.studyTab === 'bilan') renderBilans();
    else if (App.ui.studyTab === 'timetable') renderTimetable();
    else if (App.ui.studyTab === 'status') renderStatus();
  }

  function normModKey(item) {
    const id = item && (item.mcId ?? item.rattachementMcId);
    if (id != null && id !== '') return `id:${String(id)}`;
    const ar = String((item && (item.mcLibelleAr || item.rattachementMcMcLibelleAr)) || '').trim().toLowerCase();
    if (ar) return `ar:${ar}`;
    const fr = String((item && (item.mcLibelleFr || item.rattachementMcMcLibelleFr)) || '').trim().toLowerCase();
    if (fr) return `fr:${fr}`;
    return '';
  }

  function findCoefEntry(coefs, item) {
    if (!Array.isArray(coefs) || !coefs.length || !item) return null;
    const id = item.mcId ?? item.rattachementMcId;
    const ar = String(item.mcLibelleAr || item.rattachementMcMcLibelleAr || '').trim();
    const fr = String(item.mcLibelleFr || item.rattachementMcMcLibelleFr || '').trim();
    return coefs.find(c =>
      (id != null && id !== '' && String(c.mcId ?? c.rattachementMcId ?? '') === String(id)) ||
      (ar && c.mcLibelleAr && c.mcLibelleAr.trim() === ar) ||
      (fr && c.mcLibelleFr && c.mcLibelleFr.trim() === fr)
    ) || null;
  }

  const GPA_WEIGHT_PRESETS = [
    { id: 'auto', label: 'تلقائي', wEx: null, wCc: null },
    { id: '60_40', label: '60/40', wEx: 0.6, wCc: 0.4 },
    { id: '50_50', label: '50/50', wEx: 0.5, wCc: 0.5 },
    { id: '67_33', label: '67/33', wEx: 2 / 3, wCc: 1 / 3 },
    { id: '100_0', label: '100/0', wEx: 1, wCc: 0 }
  ];

  function getGpaPreset(mode) {
    return GPA_WEIGHT_PRESETS.find(p => p.id === mode) || GPA_WEIGHT_PRESETS[0];
  }

  function resolveModuleWeights(cf, hasCc) {
    const mode = (App.state && App.state.gpaWeightMode) || 'auto';
    const preset = getGpaPreset(mode);
    if (preset && preset.wEx !== null && preset.wCc !== null) {
      return { wEx: preset.wEx, wCc: preset.wCc };
    }
    let wEx = cf && cf.coefficientExamen != null ? Number(cf.coefficientExamen) : (hasCc ? 0.6 : 1);
    let wCc = cf && cf.coefficientControleContinu != null ? Number(cf.coefficientControleContinu) : (hasCc ? 0.4 : 0);
    if (!Number.isFinite(wEx) || wEx < 0) wEx = hasCc ? 0.6 : 1;
    if (!Number.isFinite(wCc) || wCc < 0) wCc = hasCc ? 0.4 : 0;
    const sum = wEx + wCc;
    if (sum <= 0) return { wEx: 1, wCc: 0 };
    return { wEx: wEx / sum, wCc: wCc / sum };
  }

  function parseNumericGrade(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    const n = Number(String(raw).replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }

  function computeStudyProjection(study) {
    const exams = (study && Array.isArray(study.exams)) ? study.exams : [];
    const ccs = (study && Array.isArray(study.cc)) ? study.cc : [];
    const coefs = (study && Array.isArray(study.coefficients)) ? study.coefficients : [];

    const modMap = new Map();
    const ensureMod = (item, fallbackKey) => {
      const k = normModKey(item) || fallbackKey;
      if (!modMap.has(k)) {
        modMap.set(k, {
          key: k,
          title: pick(item.mcLibelleAr || item.rattachementMcMcLibelleAr, item.mcLibelleFr || item.rattachementMcMcLibelleFr) || T('مقياس'),
          coef: null,
          examNum: null,
          ccNum: null,
          ccSum: 0,
          ccEntries: 0,
          cf: null
        });
      }
      const m = modMap.get(k);
      if (!m.cf) m.cf = findCoefEntry(coefs, item);
      const rawCoef = item.rattachementMcCoefficient ?? item.coefficient ?? (m.cf && (m.cf.coefficient ?? m.cf.rattachementMcCoefficient));
      if (m.coef === null && rawCoef != null && rawCoef !== '' && Number(rawCoef) > 0) {
        m.coef = Number(rawCoef);
      }
      return m;
    };

    const examKeys = exams.map((g, idx) => {
      const m = ensureMod(g, `ex_${idx}`);
      const n = parseNumericGrade(g.noteExamen ?? g.note);
      if (n !== null) m.examNum = n;
      return m.key;
    });

    const ccKeys = ccs.map((g, idx) => {
      const m = ensureMod(g, `cc_${idx}`);
      const n = parseNumericGrade(g.note ?? g.noteCC);
      if (n !== null) {
        m.ccSum += n;
        m.ccEntries += 1;
        m.ccNum = m.ccSum / m.ccEntries;
      }
      return m.key;
    });

    let completeWeighted = 0;
    let completeCoef = 0;
    let completeCount = 0;
    let pendingExamCount = 0;
    let ccWeighted = 0;
    let ccCoef = 0;
    let ccCount = 0;

    modMap.forEach(m => {
      const hasCc = m.ccNum !== null || m.ccEntries > 0;
      const { wEx, wCc } = resolveModuleWeights(m.cf, hasCc);
      m.wEx = wEx;
      m.wCc = wCc;
      const coef = (m.coef && m.coef > 0) ? m.coef : 1;
      m.coef = coef;

      if (m.ccNum !== null) {
        ccWeighted += m.ccNum * coef;
        ccCoef += coef;
        ccCount += 1;
        m.neededExam = (wEx > 0 && wCc > 0) ? ((10 - m.ccNum * wCc) / wEx) : null;
      } else {
        m.neededExam = null;
      }

      if (m.examNum !== null && (wCc === 0 || m.ccNum !== null)) {
        m.modAvg = m.examNum * wEx + (m.ccNum ?? 0) * wCc;
        m.complete = true;
        completeWeighted += m.modAvg * coef;
        completeCoef += coef;
        completeCount += 1;
      } else if (wEx === 0 && m.ccNum !== null) {
        m.modAvg = m.ccNum;
        m.complete = true;
        completeWeighted += m.modAvg * coef;
        completeCoef += coef;
        completeCount += 1;
      } else {
        m.modAvg = null;
        m.complete = false;
        if (m.ccNum !== null && m.examNum === null && wEx > 0) {
          pendingExamCount += 1;
        }
      }
    });

    return {
      projectedAvg: completeCoef > 0 ? (completeWeighted / completeCoef) : null,
      completeCount,
      completeCoef,
      pendingExamCount,
      ccOnlyAvg: ccCoef > 0 ? (ccWeighted / ccCoef) : null,
      ccCount,
      totalModules: modMap.size,
      modMap,
      examKeys,
      ccKeys
    };
  }

  function renderProjectionBannerHtml(proj, { compact = false } = {}) {
    const { escapeHtml } = App;
    if (!proj) return '';
    if (proj.projectedAvg !== null && proj.completeCount > 0) {
      const avg = proj.projectedAvg;
      const pass = avg >= 10;
      const pendingTxt = proj.pendingExamCount > 0 ? T(' • بانتظار {n} امتحان', { n: proj.pendingExamCount }) : '';
      return `<div class="card proj-card ${pass ? 'is-pass' : 'is-warn'}"${compact ? ' style="padding:12px 14px"' : ''}>
        <div class="hero-row">
          <div style="min-width:0;flex:1">
            <span class="hero-badge">${escapeHtml(T('المعدل التقديري قبل الكشف'))}</span>
            <div class="bold sm" style="margin-top:4px">${escapeHtml(pass ? T('في مسار النجاح التقديري') : T('دون 10.00 حالياً (تقديري)'))}</div>
            <div class="xs muted" style="margin-top:2px">${escapeHtml(T('محسوب من {n} مقياس (معاملات {c}){pending}', { n: proj.completeCount, c: Number(proj.completeCoef.toFixed(1)), pending: pendingTxt }))}</div>
          </div>
          <div class="grade-pill ${pass ? 'grade-pass' : 'grade-fail'}" style="font-size:15px;padding:8px 12px">${avg.toFixed(2)}</div>
        </div>
      </div>`;
    }
    if (proj.ccOnlyAvg !== null && proj.ccCount > 0) {
      const avg = proj.ccOnlyAvg;
      const pass = avg >= 10;
      return `<div class="card proj-card ${pass ? 'is-pass' : 'is-warn'}"${compact ? ' style="padding:12px 14px"' : ''}>
        <div class="hero-row">
          <div style="min-width:0;flex:1">
            <span class="hero-badge">${escapeHtml(T('تقدير المراقبة المستمرة'))}</span>
            <div class="bold sm" style="margin-top:4px">${escapeHtml(T('معدل المراقبة المرجّح ({n} مقياس)', { n: proj.ccCount }))}</div>
            <div class="xs muted" style="margin-top:2px">${escapeHtml(T('في انتظار نقاط الامتحانات لحساب المعدل النهائي'))}</div>
          </div>
          <div class="grade-pill ${pass ? 'grade-pass' : 'grade-fail'}" style="font-size:15px;padding:8px 12px">${avg.toFixed(2)}</div>
        </div>
      </div>`;
    }
    return '';
  }

  function formatNeededExamChip(mod) {
    const { escapeHtml } = App;
    if (!mod || mod.ccNum === null) return '';
    if (mod.complete && mod.modAvg !== null) {
      const cls = mod.modAvg >= 10 ? 'ok' : 'hard';
      return `<span class="need-chip ${cls}">${escapeHtml(T('معدل المقياس: {v}', { v: mod.modAvg.toFixed(2) }))}</span>`;
    }
    if (mod.neededExam === null || !Number.isFinite(mod.neededExam)) return '';
    const n = mod.neededExam;
    if (n <= 0) {
      return `<span class="need-chip ok">${escapeHtml(T('ناجح مسبقاً ✓'))}</span>`;
    }
    if (n > 20) {
      return `<span class="need-chip hard">${escapeHtml(T('صعب بلوغ 10 (>20)'))}</span>`;
    }
    const cls = n <= 10 ? 'ok' : (n <= 14 ? 'mid' : 'warn');
    return `<span class="need-chip ${cls}">${escapeHtml(T('تحتاج {v} في الامتحان', { v: n.toFixed(2) }))}</span>`;
  }

  function renderGrades() {
    const { $, escapeHtml, ICONS, ui, state } = App;
    document.querySelectorAll('[data-grade-kind]').forEach(b => b.classList.toggle('active', b.dataset.gradeKind === ui.gradeKind));
    const list = ui.gradeKind === 'exams' ? (state.study.exams || []) : (state.study.cc || []);
    const box = $('gradesList');
    const proj = computeStudyProjection(state.study);
    const bannerHtml = renderProjectionBannerHtml(proj, { compact: true });

    if (!list.length) {
      box.innerHTML = `${bannerHtml}<div class="card empty-state">${escapeHtml(T('لا توجد نقاط متوفرة حالياً'))}</div>`;
      return;
    }

    const cardsHtml = list.map((g, idx) => {
      const title = pick(g.mcLibelleAr || g.rattachementMcMcLibelleAr, g.mcLibelleFr || g.rattachementMcMcLibelleFr) || T('مقياس');
      const rawNote = ui.gradeKind === 'exams' ? (g.noteExamen ?? g.note) : (g.note ?? g.noteCC);
      const num = parseNumericGrade(rawNote);
      const gradeCls = num === null ? 'grade-na' : (num >= 10 ? 'grade-pass' : 'grade-fail');
      const gradeTxt = num === null ? '—' : num.toFixed(2);
      const coef = g.rattachementMcCoefficient ?? g.coefficient ?? '';
      const subParts = [];
      if (g.apCode) subParts.push(g.apCode);
      if (coef !== '') subParts.push(T('معامل {c}', { c: coef }));

      const modKey = ui.gradeKind === 'exams' ? proj.examKeys[idx] : proj.ccKeys[idx];
      const modInfo = modKey ? proj.modMap.get(modKey) : null;
      let insightHtml = '';
      if (ui.gradeKind === 'cc') {
        insightHtml = formatNeededExamChip(modInfo);
      } else if (modInfo && modInfo.complete && modInfo.wCc > 0 && modInfo.modAvg !== null) {
        const cls = modInfo.modAvg >= 10 ? 'ok' : 'hard';
        insightHtml = `<span class="need-chip ${cls}">${escapeHtml(T('معدل المقياس: {v}', { v: modInfo.modAvg.toFixed(2) }))}</span>`;
      }

      const mcId = g.mcId ?? g.rattachementMcId ?? g.id ?? idx;
      const appealed = Boolean(g.recoursDemande || g.recoursEtat);
      const accepted = Boolean(g.recoursAccorde);
      const canAppeal = g.autorisationDemandeRecours !== false && !appealed;

      let appealHtml = '';
      if (accepted) {
        appealHtml = `<span class="tag tag-ok">${escapeHtml(T('طعن مقبول'))}</span>`;
      } else if (appealed) {
        appealHtml = `<span class="tag tag-warn">${escapeHtml(T('قيد المراجعة'))}</span>`;
      } else if (canAppeal) {
        appealHtml = `<button type="button" class="btn btn-soft btn-xs" data-action="open-appeal" data-kind="${ui.gradeKind}" data-mc-id="${escapeHtml(mcId)}" data-title="${escapeHtml(title)}">${ICONS.appeal}<span>${escapeHtml(T('طعن'))}</span></button>`;
      }

      return `<div class="card" style="padding:12px 14px">
        <div class="hero-row">
          <div style="min-width:0;flex:1">
            <div class="bold" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(title)}</div>
            <div class="hero-row" style="justify-content:flex-start;flex-wrap:wrap;gap:6px;margin-top:4px">
              ${subParts.length ? `<span class="xs muted">${escapeHtml(subParts.join(' • '))}</span>` : ''}
              ${insightHtml}
              ${appealHtml}
            </div>
          </div>
          <div class="grade-pill ${gradeCls}">${gradeTxt}</div>
        </div>
      </div>`;
    }).join('');

    box.innerHTML = bannerHtml + cardsHtml;
  }

  function renderBilans() {
    const { $, escapeHtml, state } = App;
    const cards = [];
    const ann = state.study.bilanAnnuel;
    if (ann && (ann.moyenne != null || ann.moyenneGenerale != null)) {
      const m = Number(ann.moyenne ?? ann.moyenneGenerale);
      const dec = pick(ann.typeDecisionLibelleAr, ann.typeDecisionLibelleFr) || (m >= 10 ? T('ناجح') : T('راسب'));
      cards.push(`<div class="card">
        <div class="hero-row">
          <div>
            <span class="hero-badge">${escapeHtml(T('الكشف السنوي'))}</span>
            <div class="hero-title">${escapeHtml(dec)}</div>
            <div class="hero-sub">${escapeHtml(T('الرصيد: {c}', { c: ann.creditAcquis ?? ann.credit ?? '—' }))}</div>
          </div>
          <div class="grade-pill ${m >= 10 ? 'grade-pass' : 'grade-fail'}" style="font-size:15px;padding:8px 12px">${m.toFixed(2)}</div>
        </div>
      </div>`);
    }

    (state.study.bilans || []).forEach(b => {
      const m = Number(b.moyenne ?? b.moyenneSn ?? 0);
      const title = pick(b.periodeLibelleAr, b.periodeLibelleFr) || T('السداسي');
      const credits = b.creditAcquis ?? b.credit ?? '—';
      cards.push(`<div class="card">
        <div class="hero-row">
          <div>
            <div class="bold">${escapeHtml(title)}</div>
            <div class="xs muted">${escapeHtml(T('الرصيد المكتسب: {c}', { c: credits }))}</div>
          </div>
          <div class="grade-pill ${m >= 10 ? 'grade-pass' : 'grade-fail'}">${m.toFixed(2)}</div>
        </div>
      </div>`);
    });

    if (cards.length) {
      $('bilanContainer').innerHTML = cards.join('');
    } else {
      const projHtml = renderProjectionBannerHtml(computeStudyProjection(state.study));
      $('bilanContainer').innerHTML = `${projHtml}<div class="card empty-state">${escapeHtml(T('لا يوجد كشف نقاط رسمي منشور بعد'))}</div>`;
    }

    const archiveWrap = $('bilanArchiveWrap');
    if (archiveWrap) {
      const dias = (state.profile && Array.isArray(state.profile.dias)) ? state.profile.dias : [];
      if (dias.length > 1) {
        archiveWrap.innerHTML = `<button type="button" class="btn btn-soft" style="width:100%" data-action="open-year-archive"><svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg><span>${escapeHtml(T('أرشيف السنوات السابقة والمعدل التراكمي ({n})', { n: dias.length }))}</span></button>`;
      } else if (dias.length === 0 && state.session) {
        archiveWrap.innerHTML = `<button type="button" class="btn btn-soft" style="width:100%" data-action="open-year-archive"><svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg><span>${escapeHtml(T('جلب أرشيف السنوات الجامعية السابقة'))}</span></button>`;
      } else {
        archiveWrap.innerHTML = '';
      }
    }

    const debts = state.study.debts || [];
    $('debtsCard').innerHTML = `
      <div class="section-head">
        <h3>${escapeHtml(T('الديون الأكاديمية'))}</h3>
        <span class="tag ${debts.length ? 'tag-danger' : 'tag-ok'}">${debts.length ? debts.length : escapeHtml(T('لا توجد ديون'))}</span>
      </div>
      ${debts.length ? `<div class="stack">${debts.map(d => {
        const name = pick(d.mcLibelleAr, d.mcLibelleFr) || d.libelle || T('مقياس');
        const note = d.moyenne ?? d.note ?? '—';
        return `<div class="row-item">
          <div>
            <div class="bold sm">${escapeHtml(name)}</div>
            <div class="xs muted">${escapeHtml(d.anneeAcademiqueCode || pick(d.periodeLibelleAr, d.periodeLibelleFr) || '')}</div>
          </div>
          <span class="grade-pill grade-fail">${escapeHtml(note)}</span>
        </div>`;
      }).join('')}</div>` : ''}
    `;
  }

  function getArchiveEntryForDia(dia) {
    const { state } = App;
    if (!dia || dia.id == null) return null;
    const idStr = String(dia.id);
    const curDiaId = state.profile && state.profile.dia && state.profile.dia.id != null ? String(state.profile.dia.id) : '';
    if (curDiaId && idStr === curDiaId) {
      return {
        diaId: idStr,
        isCurrent: true,
        bilans: state.study.bilans || [],
        bilanAnnuel: state.study.bilanAnnuel || null,
        exams: state.study.exams || [],
        cc: state.study.cc || [],
        hasGrades: true
      };
    }
    return (state.yearArchiveCache && state.yearArchiveCache[idStr]) || null;
  }

  function extractAnnualAverage(entry) {
    if (!entry) return null;
    const ann = entry.bilanAnnuel;
    if (ann && (ann.moyenne != null || ann.moyenneGenerale != null)) {
      const m = parseNumericGrade(ann.moyenne ?? ann.moyenneGenerale);
      if (m !== null) return m;
    }
    const bilans = Array.isArray(entry.bilans) ? entry.bilans : [];
    const vals = bilans.map(b => parseNumericGrade(b && (b.moyenne ?? b.moyenneSn))).filter(v => v !== null);
    if (vals.length >= 2) {
      return vals.reduce((a, b) => a + b, 0) / vals.length;
    }
    return null;
  }

  function renderYearArchiveSheetBody() {
    const { escapeHtml, state, ui } = App;
    const dias = (state.profile && Array.isArray(state.profile.dias)) ? state.profile.dias : [];
    const curDiaId = state.profile && state.profile.dia && state.profile.dia.id != null ? String(state.profile.dia.id) : '';

    if (!dias.length) {
      return `<div class="sheet-title">${escapeHtml(T('أرشيف السنوات الجامعية'))}</div>
        <div class="empty-state">${escapeHtml(T('لا توجد سنوات مسجّلة سابقة متاحة حالياً'))}</div>`;
    }

    const activeId = ui.archiveDiaId && dias.some(d => String(d.id) === String(ui.archiveDiaId))
      ? String(ui.archiveDiaId)
      : String((dias.find(d => String(d.id) !== curDiaId) || dias[0]).id);
    ui.archiveDiaId = activeId;
    const activeDia = dias.find(d => String(d.id) === activeId) || dias[0];
    const activeEntry = getArchiveEntryForDia(activeDia);

    // Cumulative GPA across loaded years
    const loadedAvgs = [];
    let unfetchedCount = 0;
    dias.forEach(d => {
      const ent = getArchiveEntryForDia(d);
      if (!ent) {
        unfetchedCount += 1;
        return;
      }
      const avg = extractAnnualAverage(ent);
      if (avg !== null) {
        loadedAvgs.push({
          year: d.anneeAcademiqueCode || d.anneeAcademique || String(d.id),
          level: pick(d.niveauLibelleLongAr || d.niveauLibelleCourtAr, d.niveauLibelleLongLt) || '',
          avg
        });
      }
    });

    const cumAvg = loadedAvgs.length >= 2
      ? (loadedAvgs.reduce((acc, x) => acc + x.avg, 0) / loadedAvgs.length)
      : null;

    const listSep = global.I18n && !global.I18n.isRtl() ? ', ' : '، ';
    const cumHtml = `
      <div class="archive-cum-box">
        <div class="hero-row">
          <div style="min-width:0;flex:1">
            <div class="bold sm">${escapeHtml(T('المعدل التراكمي للطور (ترتيب الماستر)'))}</div>
            <div class="xs muted">${escapeHtml(cumAvg !== null
              ? T('محسوب من {n} سنوات محمّلة ({years})', { n: loadedAvgs.length, years: loadedAvgs.map(x => x.year).join(listSep) })
              : (unfetchedCount > 0 ? T('حمّل بقية السنوات لحساب المعدل التراكمي تلقائياً') : T('يتطلب سنتين بمعدل سنوي منشور على الأقل'))
            )}</div>
          </div>
          ${cumAvg !== null ? `<div class="grade-pill ${cumAvg >= 10 ? 'grade-pass' : 'grade-fail'}">${cumAvg.toFixed(2)}</div>` : ''}
        </div>
        ${unfetchedCount > 0 ? `<button type="button" class="btn btn-accent-soft btn-xs" style="margin-top:8px;width:100%" data-action="load-all-archive-years" ${ui.archiveLoading ? 'disabled' : ''}>${escapeHtml(ui.archiveLoading ? T('جاري التحميل...') : T('جلب كل السنوات ({n} متبقية) وحساب التراكمي', { n: unfetchedCount }))}</button>` : ''}
      </div>
    `;

    const pillsHtml = `<div class="archive-pills">${dias.map(d => {
      const idStr = String(d.id);
      const isAct = idStr === activeId;
      const yearLbl = d.anneeAcademiqueCode || d.anneeAcademique || T('سنة #{id}', { id: idStr });
      const lvlLbl = pick(d.niveauLibelleCourtAr || d.niveauLibelleLongAr, d.niveauLibelleLongLt) || '';
      const isCur = idStr === curDiaId;
      return `<button type="button" class="archive-pill ${isAct ? 'active' : ''}" data-action="select-archive-year" data-dia-id="${escapeHtml(idStr)}">
        <span class="bold ltr">${escapeHtml(yearLbl)}</span>
        <span class="xs">${escapeHtml(isCur ? T('الحالية') : (lvlLbl.slice(0, 16) || T('سابقة')))}</span>
      </button>`;
    }).join('')}</div>`;

    const metaParts = [
      pick(activeDia.niveauLibelleLongAr, activeDia.niveauLibelleLongLt),
      pick(activeDia.ofLlFiliereArabe, activeDia.ofLlFiliere),
      pick(activeDia.llEtablissementArabe, activeDia.llEtablissementLatin)
    ].filter(Boolean);

    let bodyHtml = '';
    if (ui.archiveLoading && (!activeEntry || (ui.archiveTab === 'grades' && !activeEntry.hasGrades))) {
      bodyHtml = `<div class="empty-state">${escapeHtml(T('جاري جلب بيانات السنة {y}...', { y: activeDia.anneeAcademiqueCode || '' }))}</div>`;
    } else if (!activeEntry) {
      bodyHtml = `<div class="empty-state">${escapeHtml(T('اضغط على السنة لتحميل الكشوف والنقاط'))}</div>`;
    } else if (ui.archiveTab === 'grades') {
      const exList = activeEntry.exams || [];
      const ccList = activeEntry.cc || [];
      if (!exList.length && !ccList.length) {
        bodyHtml = `<div class="empty-state">${escapeHtml(T('لا توجد نقاط مفصلة محفوظة لهذه السنة في الخادم'))}</div>`;
      } else {
        const renderMiniList = (arr, label, isEx) => !arr.length ? '' : `
          <div class="xs muted bold" style="margin:6px 0 4px">${escapeHtml(label)} (${arr.length})</div>
          <div class="stack">${arr.map(g => {
            const name = pick(g.mcLibelleAr || g.rattachementMcMcLibelleAr, g.mcLibelleFr || g.rattachementMcMcLibelleFr) || T('مقياس');
            const num = parseNumericGrade(isEx ? (g.noteExamen ?? g.note) : (g.note ?? g.noteCC));
            const cls = num === null ? 'grade-na' : (num >= 10 ? 'grade-pass' : 'grade-fail');
            return `<div class="row-item">
              <span class="sm" style="flex:1;min-width:0">${escapeHtml(name)}</span>
              <span class="grade-pill ${cls}" style="min-width:46px;padding:3px 7px;font-size:12px">${num === null ? '—' : num.toFixed(2)}</span>
            </div>`;
          }).join('')}</div>`;
        bodyHtml = renderMiniList(exList, T('الامتحانات'), true) + renderMiniList(ccList, T('المراقبة المستمرة'), false);
      }
    } else {
      const blocks = [];
      const ann = activeEntry.bilanAnnuel;
      if (ann && (ann.moyenne != null || ann.moyenneGenerale != null)) {
        const m = Number(ann.moyenne ?? ann.moyenneGenerale);
        const dec = pick(ann.typeDecisionLibelleAr, ann.typeDecisionLibelleFr) || (m >= 10 ? T('ناجح') : T('راسب'));
        blocks.push(`<div class="row-item archive-ann-row">
          <div>
            <span class="hero-badge">${escapeHtml(T('الكشف السنوي'))}</span>
            <div class="bold sm" style="margin-top:3px">${escapeHtml(dec)}</div>
            <div class="xs muted">${escapeHtml(T('الرصيد: {c}', { c: ann.creditAcquis ?? ann.credit ?? '—' }))}</div>
          </div>
          <span class="grade-pill ${m >= 10 ? 'grade-pass' : 'grade-fail'}">${m.toFixed(2)}</span>
        </div>`);
      }
      (activeEntry.bilans || []).forEach(b => {
        const m = Number(b.moyenne ?? b.moyenneSn ?? 0);
        const title = pick(b.periodeLibelleAr, b.periodeLibelleFr) || T('سداسي');
        const credits = b.creditAcquis ?? b.credit ?? '—';
        blocks.push(`<div class="row-item">
          <div>
            <div class="bold sm">${escapeHtml(title)}</div>
            <div class="xs muted">${escapeHtml(T('الرصيد: {c}', { c: credits }))}</div>
          </div>
          <span class="grade-pill ${m >= 10 ? 'grade-pass' : 'grade-fail'}">${m.toFixed(2)}</span>
        </div>`);
      });
      bodyHtml = blocks.length ? `<div class="stack">${blocks.join('')}</div>` : `<div class="empty-state">${escapeHtml(T('لا يوجد كشف منشور لهذه السنة'))}</div>`;
    }

    return `
      <div class="sheet-title">
        <span>${escapeHtml(T('أرشيف السنوات الجامعية'))}</span>
        <span class="tag">${escapeHtml(T('{n} سنوات', { n: dias.length }))}</span>
      </div>
      ${cumHtml}
      ${pillsHtml}
      ${metaParts.length ? `<div class="xs muted" style="margin:6px 0 10px">${escapeHtml(metaParts.join(' • '))}</div>` : ''}
      <div class="seg seg-subtle" style="margin-bottom:10px">
        <button type="button" class="seg-btn ${ui.archiveTab !== 'grades' ? 'active' : ''}" data-action="archive-tab" data-tab="bilans">${escapeHtml(T('الكشوف والمعدلات'))}</button>
        <button type="button" class="seg-btn ${ui.archiveTab === 'grades' ? 'active' : ''}" data-action="archive-tab" data-tab="grades">${escapeHtml(T('النقاط المفصّلة'))}</button>
      </div>
      <div class="archive-body">${bodyHtml}</div>
    `;
  }

  async function openYearArchiveSheet(preferredDiaId = '') {
    const { escapeHtml, state, ui, api, openSheet, showToast } = App;
    if (!state.session) return;

    // If profile was cached before dias were persisted, fetch academic profile once
    if (!state.profile || !Array.isArray(state.profile.dias) || !state.profile.dias.length) {
      ui.archiveLoading = true;
      openSheet(`<div class="sheet-title">${escapeHtml(T('أرشيف السنوات الجامعية'))}</div><div class="empty-state">${escapeHtml(T('جاري جلب قائمة السنوات الجامعية...'))}</div>`);
      try {
        const prof = await api.fetchAcademicProfile(state.session.token, state.session.uuid, state.profile);
        state.profile = prof;
        state.syncMeta.profileAt = Date.now();
        App.saveState();
        renderBilans();
      } catch (err) {
        ui.archiveLoading = false;
        showToast((err && err.message) || T('تعذّر جلب السنوات السابقة'), 'danger');
        return;
      } finally {
        ui.archiveLoading = false;
      }
    }

    const dias = (state.profile && Array.isArray(state.profile.dias)) ? state.profile.dias : [];
    const curDiaId = state.profile && state.profile.dia && state.profile.dia.id != null ? String(state.profile.dia.id) : '';
    const targetId = preferredDiaId || ui.archiveDiaId || String((dias.find(d => String(d.id) !== curDiaId) || (dias[0] && dias[0].id) || ''));
    ui.archiveDiaId = targetId;
    openSheet(renderYearArchiveSheetBody());

    if (targetId && targetId !== curDiaId) {
      await selectArchiveYear(targetId);
    }
  }

  async function selectArchiveYear(diaId, { needGrades = false } = {}) {
    const { state, ui, api, openSheet, showToast } = App;
    const dias = (state.profile && Array.isArray(state.profile.dias)) ? state.profile.dias : [];
    const dia = dias.find(d => String(d.id) === String(diaId));
    if (!dia) return;

    ui.archiveDiaId = String(dia.id);
    const cached = getArchiveEntryForDia(dia);
    const shouldFetch = !cached || ((needGrades || ui.archiveTab === 'grades') && !cached.hasGrades);
    if (!shouldFetch) {
      openSheet(renderYearArchiveSheetBody());
      return;
    }

    ui.archiveLoading = true;
    openSheet(renderYearArchiveSheetBody());
    try {
      const data = await api.fetchYearArchive(state.session.token, state.session.uuid, dia, { bilansOnly: false });
      if (!state.yearArchiveCache) state.yearArchiveCache = {};
      state.yearArchiveCache[String(dia.id)] = data;
      App.saveState();
    } catch (err) {
      showToast((err && err.message) || T('تعذّر تحميل بيانات السنة'), 'danger');
    } finally {
      ui.archiveLoading = false;
      const bd = App.$('sheetBackdrop');
      if (bd && !bd.classList.contains('hidden')) openSheet(renderYearArchiveSheetBody());
    }
  }

  async function loadAllArchiveYears() {
    const { state, ui, api, openSheet, showToast } = App;
    if (!state.session || ui.archiveLoading) return;
    const dias = (state.profile && Array.isArray(state.profile.dias)) ? state.profile.dias : [];
    const missing = dias.filter(d => !getArchiveEntryForDia(d));
    if (!missing.length) {
      openSheet(renderYearArchiveSheetBody());
      return;
    }
    ui.archiveLoading = true;
    openSheet(renderYearArchiveSheetBody());
    try {
      if (!state.yearArchiveCache) state.yearArchiveCache = {};
      // Gently fetch bilans-only sequentially (max 2 requests per year with pause)
      for (const d of missing) {
        const data = await api.fetchYearArchive(state.session.token, state.session.uuid, d, { bilansOnly: true });
        state.yearArchiveCache[String(d.id)] = data;
        await new Promise(r => setTimeout(r, 180));
      }
      App.saveState();
      showToast(T('تم تحميل معدلات السنوات السابقة'), 'ok');
    } catch (err) {
      showToast((err && err.message) || T('تعذّر تحميل بعض السنوات'), 'danger');
    } finally {
      ui.archiveLoading = false;
      const bd = App.$('sheetBackdrop');
      if (bd && !bd.classList.contains('hidden')) openSheet(renderYearArchiveSheetBody());
    }
  }

  function formatExamCountdownBadge(dateISO, todayISO) {
    if (!dateISO) return { label: '', cls: '' };
    if (dateISO < todayISO) return { label: T('منتهٍ'), cls: 'exam-chip-past' };
    if (dateISO === todayISO) return { label: T('اليوم'), cls: 'exam-chip-today' };
    const [ty, tm, td] = todayISO.split('-').map(Number);
    const [ey, em, ed] = dateISO.split('-').map(Number);
    const diff = Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(ty, tm - 1, td)) / 86400000);
    if (diff === 1) return { label: T('غداً'), cls: 'exam-chip-soon' };
    if (diff <= 3) return { label: T('بعد {d} أيام', { d: diff }), cls: 'exam-chip-soon' };
    return { label: T('بعد {d} يوم', { d: diff }), cls: 'exam-chip-upcoming' };
  }

  function renderTimetable() {
    const { $, escapeHtml, ICONS, DAYS_AR, DAYS_SHORT, ui, state, getAlgeriaToday, formatDateISO } = App;
    const dayName = (d) => (global.I18n ? global.I18n.dayName(d) : DAYS_AR[d]);
    const dayShort = (d) => (global.I18n ? global.I18n.dayShort(d) : DAYS_SHORT[d]);

    document.querySelectorAll('[data-tt-mode]').forEach(b => b.classList.toggle('active', b.dataset.ttMode === ui.ttMode));
    $('ttClassesWrap').classList.toggle('hidden', ui.ttMode !== 'classes');
    $('ttExamsWrap').classList.toggle('hidden', ui.ttMode !== 'exams');

    const addLbl = $('btnAddScheduleLabel');
    if (addLbl) addLbl.textContent = ui.ttMode === 'exams' ? T('إضافة امتحان') : T('إضافة حصة');
    const syncBtn = $('btnSyncOfficialSchedule');
    if (syncBtn) syncBtn.dataset.mode = ui.ttMode;

    if (ui.ttMode === 'classes') {
      $('ttDayStrip').innerHTML = DAYS_SHORT.map((_, idx) => {
        const count = App.getAllClassesForDay(idx).length;
        return `<button type="button" class="week-day ${ui.ttDay === idx ? 'active' : ''}" data-tt-day="${idx}">
          <span>${escapeHtml(dayShort(idx))}</span>
          <div class="week-dots">${count ? '<span class="week-dot"></span>' : ''}</div>
        </button>`;
      }).join('');

      const list = App.getAllClassesForDay(ui.ttDay);
      $('ttDayList').innerHTML = list.length ? list.map(c => {
        const aKey = App.getAbsenceKey(c);
        const absCount = Math.max(0, Math.min(3, Number((state.personalAbsences && state.personalAbsences[aKey]) || 0)));
        const clsState = absCount >= 3 ? 'danger' : (absCount === 2 ? 'warn' : '');
        const dotCls = absCount >= 3 ? 'on-danger' : (absCount === 2 ? 'on-warn' : 'on');
        const absLabel = absCount >= 3 ? T('خطر إقصاء') : T('غياب {n}/3', { n: absCount });
        const dotsHtml = [1, 2, 3].map(i => `<span class="abs-dot ${i <= absCount ? dotCls : ''}"></span>`).join('');

        return `<div class="card" style="padding:12px 14px">
          <div class="hero-row">
            <div style="min-width:0;flex:1">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <div class="bold">${escapeHtml(c.title)}</div>
                <span class="tag ${c.isCustom ? '' : 'tag-ok'}" style="font-size:10px;padding:1px 7px">${escapeHtml(c.isCustom ? T('مخصّص') : T('رسمي'))}</span>
              </div>
              <div class="xs muted" style="margin-top:2px">
                ${escapeHtml([c.type ? T(c.type) : '', c.room].filter(Boolean).join(' • ') || dayName(c.day))}
              </div>
              <div style="margin-top:7px">
                <button type="button" class="abs-tracker ${clsState}" data-action="cycle-absence" data-abs-key="${escapeHtml(aKey)}">
                  <span class="abs-dots">${dotsHtml}</span>
                  <span class="abs-txt">${escapeHtml(absLabel)}</span>
                </button>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              <span class="time-pill ltr num" style="padding:5px 9px;font-size:11.5px">${escapeHtml(c.start)}</span>
              ${c.isCustom ? `<button type="button" class="btn btn-danger-soft btn-xs" data-action="del-class" data-id="${escapeHtml(c.id)}" aria-label="${escapeHtml(T('حذف الحصة'))}">${ICONS.trash}</button>` : ''}
            </div>
          </div>
        </div>`;
      }).join('') : `<div class="card empty-state tt-empty-box">
        <div>${escapeHtml(T('لا توجد حصص يوم {day}', { day: dayName(ui.ttDay) }))}</div>
        <div class="tt-empty-actions">
          <button type="button" class="btn btn-accent-soft btn-xs" data-action="open-add-class">${ICONS.plus}<span>${escapeHtml(T('إضافة حصة'))}</span></button>
          <button type="button" class="btn btn-soft btn-xs" data-action="sync-official-schedule" data-mode="classes">${escapeHtml(T('جلب الرسمي'))}</button>
        </div>
      </div>`;
    } else {
      const todayISO = formatDateISO(getAlgeriaToday());
      const exams = App.getAllExams();
      const nextInfo = App.getNextUpcomingExam();

      const summaryHtml = nextInfo ? `
        <div class="card exam-mini-banner">
          <div class="exam-mini-badge num">${escapeHtml(nextInfo.daysLeft === 0 ? T('اليوم') : (nextInfo.daysLeft === 1 ? T('غداً') : T('{d} ي', { d: nextInfo.daysLeft })))}</div>
          <div style="min-width:0;flex:1">
            <div class="xs muted">${escapeHtml(T('أقرب امتحان قادم'))} • ${escapeHtml(T('{n} امتحان متبقٍ', { n: nextInfo.upcomingCount }))}</div>
            <div class="bold sm" style="margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(nextInfo.exam.title)}</div>
          </div>
          ${nextInfo.exam.time ? `<span class="time-pill ltr num" style="padding:4px 8px;font-size:11px">${escapeHtml(nextInfo.exam.time)}</span>` : ''}
        </div>
      ` : '';

      const listHtml = exams.length ? exams.map(ex => {
        const chip = formatExamCountdownBadge(ex.date, todayISO);
        const isPast = ex.date && ex.date < todayISO;
        return `<div class="card exam-row-card ${isPast ? 'is-past' : ''}" style="padding:12px 14px">
          <div class="hero-row">
            <div style="min-width:0;flex:1">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <div class="bold">${escapeHtml(ex.title)}</div>
                <span class="tag ${ex.isCustom ? '' : 'tag-ok'}" style="font-size:10px;padding:1px 7px">${escapeHtml(ex.isCustom ? T('مخصّص') : T('رسمي'))}</span>
              </div>
              <div class="xs muted" style="margin-top:3px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                ${ex.date ? `<span class="ltr num">${escapeHtml(ex.date)}</span>` : ''}
                ${ex.room ? `<span>• ${escapeHtml(ex.room)}</span>` : ''}
                ${chip.label ? `<span class="exam-chip ${chip.cls}">${escapeHtml(chip.label)}</span>` : ''}
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              ${ex.time ? `<span class="time-pill ltr num" style="padding:5px 9px;font-size:11.5px">${escapeHtml(ex.time)}</span>` : ''}
              ${ex.isCustom ? `<button type="button" class="btn btn-danger-soft btn-xs" data-action="del-exam" data-id="${escapeHtml(ex.id)}" aria-label="${escapeHtml(T('حذف الامتحان'))}">${ICONS.trash}</button>` : ''}
            </div>
          </div>
        </div>`;
      }).join('') : `<div class="card empty-state tt-empty-box">
        <div>${escapeHtml(T('لا توجد امتحانات مسجلة بعد — أنشئ جدولك أو اجلب الرزنامة الرسمية'))}</div>
        <div class="tt-empty-actions">
          <button type="button" class="btn btn-accent-soft btn-xs" data-action="open-add-exam">${ICONS.plus}<span>${escapeHtml(T('إضافة امتحان'))}</span></button>
          <button type="button" class="btn btn-soft btn-xs" data-action="sync-official-schedule" data-mode="exams">${escapeHtml(T('جلب الرسمي'))}</button>
        </div>
      </div>`;

      $('ttExamsWrap').innerHTML = summaryHtml + listHtml;
    }
  }

  async function syncOfficialSchedule(mode = 'classes') {
    const { $, state, api, showToast, ui } = App;
    if (!state.session || !state.session.token) {
      showToast(T('يرجى تسجيل الدخول أولاً'), 'danger');
      return;
    }
    const btn = $('btnSyncOfficialSchedule');
    if (btn) btn.disabled = true;
    showToast(T('جاري جلب الرزنامة الرسمية من خادم PROGRES...'), '');
    try {
      let dia = state.profile && state.profile.dia;
      if (!dia) {
        const prof = await api.fetchAcademicProfile(state.session.token, state.session.uuid, state.profile);
        state.profile = prof;
        dia = prof && prof.dia;
      }
      if (!dia) throw new Error(T('تعذّر تحديد التسجيل البيداغوجي الحالي'));

      const study = await api.fetchStudyData(state.session.token, state.session.uuid, dia, {
        existingStudy: state.study,
        includeSlow: true
      });
      state.study = study;
      state.syncMeta.studyAt = Date.now();
      state.syncMeta.slowStudyAt = Date.now();
      App.saveState();
      App.scheduleLocalReminders();
      renderTimetable();
      if (ui.activeTab === 'home') App.renderHome();

      if (mode === 'exams') {
        const count = Array.isArray(study.examSchedule) ? study.examSchedule.length : 0;
        if (count > 0) showToast(T('تم جلب {n} امتحان رسمي من الخادم', { n: count }), 'ok');
        else showToast(T('الجامعة لم تنشر رزنامة الامتحانات الرسمية بعد — يمكنك إضافتها يدوياً'), '');
      } else {
        const count = Array.isArray(study.timetable) ? study.timetable.length : 0;
        if (count > 0) showToast(T('تم جلب {n} حصة رسمية من الخادم', { n: count }), 'ok');
        else showToast(T('الجامعة لم تنشر جدول الحصص الرسمي بعد — يمكنك إضافته يدوياً'), '');
      }
    } catch (err) {
      showToast((err && err.message) || T('تعذّر جلب الرزنامة الرسمية من الخادم'), 'danger');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function exportExamScheduleLockscreen() {
    const { escapeHtml, formatDateISO, getAlgeriaToday, showToast, openSheet, ui } = App;
    const isRtl = global.I18n ? global.I18n.isRtl() : true;
    const W = 1080, H = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) { showToast(T('تعذّر إنشاء الصورة'), 'danger'); return; }

    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#070D0B');
    bgGrad.addColorStop(0.55, '#0D1915');
    bgGrad.addColorStop(1, '#08120F');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.82, H * 0.12, 10, W * 0.82, H * 0.12, 420);
    glow.addColorStop(0, 'rgba(16, 185, 129, 0.2)');
    glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const drawRoundedRect = (x, y, w, h, r, fill) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };

    const info = App.getStudentDisplay();
    const textEdge = isRtl ? W - 76 : 76;
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.textAlign = isRtl ? 'right' : 'left';
    ctx.fillStyle = '#34D399';
    ctx.font = '700 34px "IBM Plex Sans Arabic", Cairo, sans-serif';
    ctx.fillText(T('جدول الامتحانات'), textEdge, 405);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 24px "IBM Plex Sans Arabic", Cairo, sans-serif';
    ctx.fillText(`${info.displayName || info.fullAr} • ${info.year}`, textEdge, 448);

    const exams = App.getAllExams();
    let y = 498;
    if (!exams.length) {
      drawRoundedRect(72, y, W - 144, 150, 28, '#13201C');
      ctx.fillStyle = '#94A3B8';
      ctx.textAlign = 'center';
      ctx.font = '600 30px "IBM Plex Sans Arabic", Cairo, sans-serif';
      ctx.fillText(T('لا توجد امتحانات مسجلة بعد'), W / 2, y + 86);
    } else {
      for (const ex of exams) {
        if (y + 104 > H - 100) break;
        drawRoundedRect(64, y, W - 128, 92, 22, '#13201C');
        const pillX = isRtl ? 86 : (W - 86 - 178);
        drawRoundedRect(pillX, y + 18, 178, 56, 16, 'rgba(16, 185, 129, 0.16)');
        ctx.fillStyle = '#34D399';
        ctx.textAlign = 'center';
        ctx.font = '700 22px "IBM Plex Sans Arabic", Cairo, sans-serif';
        ctx.fillText(String(ex.date || ''), pillX + 89, y + 44);
        if (ex.time) {
          ctx.fillStyle = '#E2E8F0';
          ctx.font = '600 18px "IBM Plex Sans Arabic", Cairo, sans-serif';
          ctx.fillText(String(ex.time), pillX + 89, y + 66);
        }

        const titleX = isRtl ? (W - 92) : 92;
        ctx.textAlign = isRtl ? 'right' : 'left';
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 26px "IBM Plex Sans Arabic", Cairo, sans-serif';
        ctx.fillText(String(ex.title || '').slice(0, 32), titleX, y + 40);

        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 20px "IBM Plex Sans Arabic", Cairo, sans-serif';
        const meta = [ex.isCustom ? T('مخصّص') : T('رسمي'), ex.room].filter(Boolean).join(' • ');
        if (meta) ctx.fillText(meta.slice(0, 36), titleX, y + 70);
        y += 108;
      }
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#475569';
    ctx.font = '700 22px "IBM Plex Sans Arabic", Cairo, sans-serif';
    ctx.fillText('Progress Plus', W / 2, H - 48);

    const fileName = `progress-exams-${formatDateISO(getAlgeriaToday())}.png`;
    const dataUrl = canvas.toDataURL('image/png');
    ui.lastExportDataUrl = dataUrl;
    ui.lastExportFileName = fileName;
    openSheet(`
      <div class="sheet-title">${escapeHtml(T('صورة جدول الامتحانات'))}</div>
      <img class="tt-export-preview" src="${dataUrl}" alt="" />
      <div class="stack" style="gap:8px">
        <div class="btn-row">
          <button type="button" class="btn btn-primary" data-action="save-lockscreen-img">${escapeHtml(T('حفظ أو مشاركة'))}</button>
          <button type="button" class="btn btn-soft" data-action="close-sheet">${escapeHtml(T('إغلاق'))}</button>
        </div>
        <button type="button" class="btn btn-accent-soft btn-sm" style="width:100%" data-action="share-schedule-code" data-kind="exams">${escapeHtml(T('مشاركة جدول الامتحانات مع الأصدقاء (لاستيراده تلقائياً)'))}</button>
      </div>
    `);
  }

  function exportTimetableLockscreen() {
    if (App.ui && App.ui.ttMode === 'exams') {
      exportExamScheduleLockscreen();
      return;
    }
    const { escapeHtml, DAYS_AR, formatDateISO, getAlgeriaToday, showToast, openSheet, ui } = App;
    const isRtl = global.I18n ? global.I18n.isRtl() : true;
    const dayName = (d) => (global.I18n ? global.I18n.dayName(d) : DAYS_AR[d]);
    const W = 1080, H = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) { showToast(T('تعذّر إنشاء الصورة'), 'danger'); return; }

    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#070D0B');
    bgGrad.addColorStop(0.55, '#0D1915');
    bgGrad.addColorStop(1, '#08120F');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.82, H * 0.12, 10, W * 0.82, H * 0.12, 420);
    glow.addColorStop(0, 'rgba(16, 185, 129, 0.18)');
    glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const drawRoundedRect = (x, y, w, h, r, fill) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };

    const info = App.getStudentDisplay();
    const textEdge = isRtl ? W - 76 : 76;
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.textAlign = isRtl ? 'right' : 'left';
    ctx.fillStyle = '#34D399';
    ctx.font = '700 32px "IBM Plex Sans Arabic", Cairo, sans-serif';
    ctx.fillText(T('جدول الحصص الأسبوعي'), textEdge, 405);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 24px "IBM Plex Sans Arabic", Cairo, sans-serif';
    ctx.fillText(`${info.displayName || info.fullAr} • ${info.year}`, textEdge, 448);

    const activeDays = [0, 1, 2, 3, 4, 5, 6].filter(d => App.getAllClassesForDay(d).length > 0);
    let y = 495;

    if (!activeDays.length) {
      drawRoundedRect(72, y, W - 144, 150, 28, '#13201C');
      ctx.fillStyle = '#94A3B8';
      ctx.textAlign = 'center';
      ctx.font = '600 32px "IBM Plex Sans Arabic", Cairo, sans-serif';
      ctx.fillText(T('لا توجد حصص مسجلة بعد'), W / 2, y + 86);
    } else {
      for (const d of activeDays) {
        const classes = App.getAllClassesForDay(d);
        const blockH = 74 + classes.length * 88 + 18;
        if (y + blockH > H - 100) break;

        drawRoundedRect(64, y, W - 128, blockH, 28, '#13201C');
        const badgeW = 176;
        const badgeX = isRtl ? (W - 92 - badgeW) : 92;
        drawRoundedRect(badgeX, y + 20, badgeW, 42, 21, 'rgba(16, 185, 129, 0.16)');
        ctx.fillStyle = '#34D399';
        ctx.textAlign = 'center';
        ctx.font = '700 24px "IBM Plex Sans Arabic", Cairo, sans-serif';
        ctx.fillText(dayName(d), badgeX + badgeW / 2, y + 49);

        let cy = y + 82;
        for (const c of classes) {
          drawRoundedRect(88, cy, W - 176, 74, 18, '#1A2B25');
          const pillX = isRtl ? 104 : (W - 104 - 138);
          drawRoundedRect(pillX, cy + 14, 138, 46, 14, 'rgba(56, 189, 248, 0.15)');
          ctx.fillStyle = '#38BDF8';
          ctx.textAlign = 'center';
          ctx.font = '700 24px "IBM Plex Sans Arabic", Cairo, sans-serif';
          ctx.fillText(String(c.start || ''), pillX + 69, cy + 45);

          const titleX = isRtl ? (W - 110) : 110;
          ctx.textAlign = isRtl ? 'right' : 'left';
          ctx.fillStyle = '#F1F5F9';
          ctx.font = '700 26px "IBM Plex Sans Arabic", Cairo, sans-serif';
          ctx.fillText(String(c.title || '').slice(0, 34), titleX, cy + 34);

          ctx.fillStyle = '#94A3B8';
          ctx.font = '500 20px "IBM Plex Sans Arabic", Cairo, sans-serif';
          const meta = [c.type ? T(c.type) : '', c.room].filter(Boolean).join(' • ');
          if (meta) ctx.fillText(meta.slice(0, 38), titleX, cy + 62);

          cy += 88;
        }
        y += blockH + 22;
      }
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#475569';
    ctx.font = '700 22px "IBM Plex Sans Arabic", Cairo, sans-serif';
    ctx.fillText('Progress Plus', W / 2, H - 48);

    const fileName = `progress-timetable-${formatDateISO(getAlgeriaToday())}.png`;
    const dataUrl = canvas.toDataURL('image/png');
    ui.lastExportDataUrl = dataUrl;
    ui.lastExportFileName = fileName;
    openSheet(`
      <div class="sheet-title">${escapeHtml(T('صورة شاشة القفل'))}</div>
      <img class="tt-export-preview" src="${dataUrl}" alt="" />
      <div class="stack" style="gap:8px">
        <div class="btn-row">
          <button type="button" class="btn btn-primary" data-action="save-lockscreen-img">${escapeHtml(T('حفظ أو مشاركة'))}</button>
          <button type="button" class="btn btn-soft" data-action="close-sheet">${escapeHtml(T('إغلاق'))}</button>
        </div>
        <button type="button" class="btn btn-accent-soft btn-sm" style="width:100%" data-action="share-schedule-code" data-kind="classes">${escapeHtml(T('مشاركة جدول الحصص مع الأصدقاء (لاستيراده تلقائياً)'))}</button>
      </div>
    `);
  }

  function encodeScheduleShareCode(kind) {
    const isExams = kind === 'exams';
    const rawList = isExams
      ? App.getAllExams()
      : [0, 1, 2, 3, 4, 5, 6].flatMap(d => App.getAllClassesForDay(d));
    if (!rawList.length) return '';
    const items = isExams
      ? rawList.slice(0, 40).map(e => ({
          t: String(e.title || '').slice(0, 80),
          d: String(e.date || '').slice(0, 10),
          h: String(e.time || '08:30').slice(0, 5),
          r: String(e.room || '').slice(0, 40)
        }))
      : rawList.slice(0, 60).map(c => ({
          t: String(c.title || '').slice(0, 80),
          w: Number(c.day) || 0,
          h: String(c.start || '08:30').slice(0, 5),
          y: String(c.type || 'محاضرة').slice(0, 20),
          r: String(c.room || '').slice(0, 40)
        }));
    const json = JSON.stringify({ v: 1, k: isExams ? 'exams' : 'classes', items });
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `${isExams ? 'PP-EXAMS-V1' : 'PP-CLASSES-V1'}:${b64}`;
  }

  function decodeScheduleShareCode(rawText) {
    const str = String(rawText || '').trim();
    const m = str.match(/PP-(CLASSES|EXAMS)-V1:([A-Za-z0-9_-]+)/);
    if (!m) return null;
    const prefixKind = m[1] === 'EXAMS' ? 'exams' : 'classes';
    let b64 = m[2].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    try {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      if (!parsed || !Array.isArray(parsed.items)) return null;
      const kind = parsed.k === 'exams' ? 'exams' : (parsed.k === 'classes' ? 'classes' : prefixKind);
      if (kind === 'exams') {
        const items = parsed.items
          .filter(it => it && typeof it.t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(String(it.d || '')))
          .slice(0, 40)
          .map((it, idx) => ({
            id: `imp_ex_${Date.now()}_${idx}`,
            title: String(it.t).trim().slice(0, 80),
            date: String(it.d).slice(0, 10),
            time: /^\d{2}:\d{2}$/.test(String(it.h || '')) ? String(it.h) : '08:30',
            room: String(it.r || '').trim().slice(0, 40),
            isCustom: true
          }))
          .filter(it => it.title);
        return items.length ? { kind: 'exams', items } : null;
      }
      const items = parsed.items
        .filter(it => it && typeof it.t === 'string' && Number.isInteger(Number(it.w)) && Number(it.w) >= 0 && Number(it.w) <= 6)
        .slice(0, 60)
        .map((it, idx) => ({
          id: `imp_cl_${Date.now()}_${idx}`,
          title: String(it.t).trim().slice(0, 80),
          day: Number(it.w),
          start: /^\d{2}:\d{2}$/.test(String(it.h || '')) ? String(it.h) : '08:30',
          type: String(it.y || 'محاضرة').trim().slice(0, 20),
          room: String(it.r || '').trim().slice(0, 40),
          isCustom: true
        }))
        .filter(it => it.title);
      return items.length ? { kind: 'classes', items } : null;
    } catch (_) {
      return null;
    }
  }

  async function shareScheduleWithFriends(kind) {
    const { showToast } = App;
    const isExams = kind === 'exams';
    const code = encodeScheduleShareCode(kind);
    if (!code) {
      showToast(isExams ? T('لا توجد امتحانات مسجلة بعد') : T('لا توجد حصص مسجلة بعد'), 'danger');
      return;
    }
    const header = isExams
      ? T('جدول الامتحانات — Progress Plus (انسخ هذه الرسالة واستوردها في التطبيق):')
      : T('جدول الحصص — Progress Plus (انسخ هذه الرسالة واستوردها في التطبيق):');
    const shareText = `${header}\n\n${code}`;

    const plugins = (global.Capacitor && global.Capacitor.Plugins) || {};
    if (plugins.Share && typeof plugins.Share.share === 'function') {
      try {
        await plugins.Share.share({
          title: isExams ? T('جدول الامتحانات') : T('جدول الحصص الأسبوعي'),
          text: shareText,
          dialogTitle: T('مشاركة الجدول مع الأصدقاء')
        });
        showToast(T('تم تجهيز الجدول للمشاركة مع أصدقائك'), 'ok');
        return;
      } catch (err) {
        if (err && /cancel/i.test(String(err.message || err))) return;
      }
    }
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareText);
        showToast(T('تم نسخ كود الجدول — أرسله لأصدقائك للاستيراد الفوري'), 'ok');
        return;
      }
    } catch (_) {}
    showToast(T('تم إنشاء كود الجدول'), 'ok');
  }

  function openImportScheduleSheet(preferredKind = 'classes') {
    const { escapeHtml, openSheet } = App;
    const isExams = preferredKind === 'exams';
    openSheet(`
      <div class="sheet-title">${escapeHtml(T('استيراد جدول من صديق'))}</div>
      <p class="xs muted" style="margin-bottom:10px;line-height:1.6">${escapeHtml(isExams
        ? T('ألصق الرسالة أو الكود الذي أرسله صديقك لاستيراد جدول الامتحانات تلقائياً دون إعادة إدخاله.')
        : T('ألصق الرسالة أو الكود الذي أرسله صديقك لاستيراد جدول الحصص تلقائياً دون إعادة إدخاله.'))}</p>
      <form id="importScheduleForm" class="stack">
        <div class="field">
          <label for="importScheduleCode">${escapeHtml(T('كود الجدول'))}</label>
          <textarea id="importScheduleCode" class="input ltr" rows="4" style="height:auto;padding:10px 12px;resize:vertical;font-size:12px" placeholder="PP-CLASSES-V1:... / PP-EXAMS-V1:..." required></textarea>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-soft btn-sm" data-action="paste-schedule-code">${escapeHtml(T('لصق من الحافظة'))}</button>
          <button type="submit" class="btn btn-primary btn-sm">${escapeHtml(T('استيراد الجدول'))}</button>
        </div>
      </form>
    `);
  }

  function importScheduleFromCode(rawText) {
    const { state, showToast, closeSheet } = App;
    const decoded = decodeScheduleShareCode(rawText);
    if (!decoded) {
      showToast(T('الكود غير صالح — تأكد من نسخ رسالة الجدول كاملة من صديقك'), 'danger');
      return false;
    }
    let added = 0;
    if (decoded.kind === 'exams') {
      if (!Array.isArray(state.customExams)) state.customExams = [];
      const existing = new Set(state.customExams.map(e => `${e.date}|${e.time}|${e.title}`));
      for (const item of decoded.items) {
        const key = `${item.date}|${item.time}|${item.title}`;
        if (!existing.has(key)) {
          state.customExams.push(item);
          existing.add(key);
          added++;
        }
      }
      App.ui.ttMode = 'exams';
    } else {
      if (!Array.isArray(state.customClasses)) state.customClasses = [];
      const existing = new Set(state.customClasses.map(c => `${c.day}|${c.start}|${c.title}`));
      for (const item of decoded.items) {
        const key = `${item.day}|${item.start}|${item.title}`;
        if (!existing.has(key)) {
          state.customClasses.push(item);
          existing.add(key);
          added++;
        }
      }
      App.ui.ttMode = 'classes';
    }
    App.saveState();
    closeSheet();
    App.renderTimetable();
    if (typeof App.renderHome === 'function') App.renderHome();
    if (typeof App.scheduleAllReminders === 'function') App.scheduleAllReminders().catch(() => {});
    if (added > 0) {
      showToast(decoded.kind === 'exams'
        ? T('تم استيراد {n} امتحان بنجاح', { n: added })
        : T('تم استيراد {n} حصة بنجاح', { n: added }), 'ok');
    } else {
      showToast(T('جميع عناصر هذا الجدول موجودة لديك مسبقاً'), '');
    }
    return true;
  }

  async function saveLockscreenImage() {
    const { ui, showToast } = App;
    if (!ui.lastExportDataUrl) return;
    const fileName = ui.lastExportFileName || 'progress-timetable.png';
    const base64Data = ui.lastExportDataUrl.replace(/^data:image\/png;base64,/, '');

    // 1. Native Android Capacitor Filesystem + Share (reliable in Android WebView)
    const plugins = (global.Capacitor && global.Capacitor.Plugins) || {};
    if (plugins.Filesystem && typeof plugins.Filesystem.writeFile === 'function') {
      try {
        const writeRes = await plugins.Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: 'CACHE'
        });
        const fileUri = writeRes && writeRes.uri;
        if (fileUri && plugins.Share && typeof plugins.Share.share === 'function') {
          await plugins.Share.share({
            title: T('جدول الحصص الأسبوعي — Progress Plus'),
            text: T('جدول الحصص لشاشة القفل'),
            files: [fileUri],
            dialogTitle: T('حفظ أو مشاركة جدول الحصص')
          });
          showToast(T('تم تجهيز الصورة للمشاركة أو الحفظ'), 'ok');
          return;
        }
        // If Share plugin is unavailable, save directly into Documents
        await plugins.Filesystem.writeFile({
          path: `Progress-Plus/${fileName}`,
          data: base64Data,
          directory: 'DOCUMENTS',
          recursive: true
        });
        showToast(T('تم حفظ الصورة في مجلد المستندات (Progress-Plus)'), 'ok');
        return;
      } catch (err) {
        const msg = String((err && err.message) || '');
        if (/cancel/i.test(msg)) return;
      }
    }

    // 2. Web Share API fallback
    try {
      const res = await fetch(ui.lastExportDataUrl);
      const blob = await res.blob();
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: T('جدول الحصص الأسبوعي') });
        showToast(T('تمت مشاركة الصورة بنجاح'), 'ok');
        return;
      }
    } catch (_) {}

    // 3. Browser download fallback
    const a = document.createElement('a');
    a.href = ui.lastExportDataUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast(T('تم حفظ جدول الحصص كصورة لشاشة القفل'), 'ok');
  }

  function describeHebergement(h) {
    const WILAYAS = App.WILAYAS_DZ || {};
    if (!h || typeof h !== 'object') return null;
    const arRes = h.llResidanceArabe || h.llResidanceAr || h.libelleResidanceAr || h.llResidenceAr || h.nomResidanceAr || '';
    const frRes = h.llResidance || h.llResidanceLt || h.libelleResidanceFr || h.residenceLibelle || h.residence || '';
    const resName = pick(arRes, frRes)
      || pick(h.llDouArabe, h.llDou)
      || (h.idResidance != null ? T('إقامة جامعية #{id}', { id: h.idResidance }) : T('طلب إيواء جامعي'));

    const rawDec = String(pick(h.decisionAr || h.situationAr || h.etatAr, h.decision || h.statut || h.etat) || '').trim();
    const rawLow = rawDec.toLowerCase();
    let statusLabel = rawDec;
    let statusCls = 'tag-blue';

    if (h.accepte === true || h.valide === true || h.decision === true || /مقبول|مؤكد|accept|valid|accord|affect/i.test(rawLow)) {
      statusLabel = rawDec || T('مقبول');
      statusCls = 'tag-ok';
    } else if (h.accepte === false || /مرفوض|refus|rejet|annul/i.test(rawLow)) {
      statusLabel = rawDec || T('مرفوض');
      statusCls = 'tag-danger';
    } else if (/قيد|انتظار|cours|attente|trait/i.test(rawLow)) {
      statusLabel = rawDec || T('قيد الدراسة');
      statusCls = 'tag-warn';
    } else if (!statusLabel) {
      const hasRes = h.idResidance != null || Boolean(h.llResidanceArabe || h.llResidance || h.llAffectation);
      statusLabel = hasRes ? T('مقيم') : T('مسجّل');
      statusCls = hasRes ? 'tag-ok' : 'tag-blue';
    }

    const year = h.anneeAcademiqueCode || h.anneeAcademique || h.libelleAnneeAcademique
      || (h.idAnneeAcademique != null ? T('سنة #{id}', { id: h.idAnneeAcademique }) : '');
    const aff = String(h.llAffectation || '').trim();
    const pav = h.pavillon || h.bloc || h.batiment || h.nomPavillon || '';
    const room = h.chambre || h.numeroChambre || h.numChambre || '';
    const douCand = pick(h.llDouArabe, h.llDou);
    const dou = douCand && douCand !== resName ? douCand : '';
    const wId = Number(h.idWilaya ?? h.wilayaId);
    const wilayaLbl = pick(h.wilayaLibelleAr || h.wilayaAr, h.wilayaLibelleFr || h.wilayaFr)
      || (Number.isInteger(wId) && WILAYAS[wId] ? T('ولاية {w}', { w: pick(WILAYAS[wId].ar, WILAYAS[wId].fr) }) : '');

    const details = [];
    if (year) details.push(year);
    if (aff) details.push(aff);
    else {
      if (pav) details.push(T('جناح {p}', { p: pav }));
      if (room) details.push(T('غرفة {r}', { r: room }));
    }
    if (dou) details.push(dou);
    if (wilayaLbl) details.push(wilayaLbl);

    return { resName, statusLabel, statusCls, year, details: details.join(' • ') };
  }

  function getGroupedSpecialties() {
    const prof = App.state.profile || {};
    const curDia = prof.dia || null;
    const rawDias = Array.isArray(prof.dias) && prof.dias.length ? prof.dias : (curDia ? [curDia] : []);
    const map = new Map();
    for (const d of rawDias) {
      if (!d) continue;
      const k = d.id != null ? String(d.id) : JSON.stringify(d);
      map.set(k, { ...(map.get(k) || {}), ...d });
    }
    if (curDia && curDia.id != null) {
      const ck = String(curDia.id);
      map.set(ck, { ...(map.get(ck) || {}), ...curDia });
    }
    const all = Array.from(map.values()).sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
    const curYearId = prof.annee && prof.annee.id != null ? String(prof.annee.id) : '';
    const curYearCode = (prof.annee && prof.annee.code) || (curDia && curDia.anneeAcademiqueCode) || '';
    const isCurrentYear = (d) => {
      if (curYearId && d.anneeAcademiqueId != null && String(d.anneeAcademiqueId) === curYearId) return true;
      if (curYearCode && d.anneeAcademiqueCode && String(d.anneeAcademiqueCode) === String(curYearCode)) return true;
      return false;
    };
    const currentDias = all.filter(isCurrentYear);
    if (!currentDias.length && curDia) currentDias.push(curDia);
    const currentIds = new Set(currentDias.map(d => String(d.id || '')));
    const previousDias = all.filter(d => !currentIds.has(String(d.id || '')));
    const activeId = curDia && curDia.id != null ? String(curDia.id) : (currentDias[0] && currentDias[0].id != null ? String(currentDias[0].id) : '');
    return { all, currentDias, previousDias, activeId };
  }

  async function switchActiveDia(diaId) {
    const { state, api, showToast } = App;
    if (!state.profile) return;
    const dias = Array.isArray(state.profile.dias) ? state.profile.dias : [];
    const target = dias.find(d => String(d.id) === String(diaId));
    if (!target) return;
    if (state.profile.dia && String(state.profile.dia.id) === String(target.id)) return;

    state.selectedDiaId = String(target.id);
    state.profile.dia = { ...target };
    App.saveState();
    App.renderHome();
    App.renderCards();
    renderStudy();

    const specName = pick(target.ofLlSpecialiteArabe || target.ofLlFiliereArabe, target.ofLlSpecialite || target.ofLlFiliere) || T('التخصص');
    showToast(T('تم التبديل إلى: {name}', { name: specName }), 'ok');

    if (state.session && typeof api.fetchStudyData === 'function') {
      try {
        const freshStudy = await api.fetchStudyData(state.session.token, state.session.uuid, state.profile, { existingStudy: null, includeSlow: true });
        state.study = freshStudy;
        state.syncMeta.lastSyncAt = Date.now();
        App.saveState();
        App.renderHome();
        App.renderCards();
        renderStudy();
      } catch (_) {}
    }
  }

  function renderStatus() {
    const { $, escapeHtml, state } = App;

    const specCard = $('statusSpecialtiesCard');
    if (specCard) {
      const { currentDias, previousDias, activeId } = getGroupedSpecialties();
      const descDia = (d) => {
        const spec = pick(d.ofLlSpecialiteArabe || d.ofLlFiliereArabe || d.ofLlDomaineArabe, d.ofLlSpecialite || d.ofLlFiliere || d.ofLlDomaine) || T('تخصص جامعي');
        const level = pick(d.niveauLibelleLongAr, d.niveauLibelleLongLt);
        const etab = pick(d.llEtablissementArabe, d.llEtablissementLatin);
        const year = d.anneeAcademiqueCode || '';
        return { spec, meta: [level, etab, year].filter(Boolean).join(' • ') };
      };
      const curHtml = currentDias.map((d, idx) => {
        const info = descDia(d);
        const isActive = String(d.id || '') === activeId;
        const badge = idx === 0
          ? (isActive ? T('التخصص النشط') : T('التخصص الأول'))
          : (isActive ? T('التخصص الثاني (نشط)') : T('التخصص الثاني (حالي)'));
        return `<div class="row-item" style="align-items:flex-start;gap:10px">
          <div style="min-width:0;flex:1">
            <div class="bold sm">${escapeHtml(info.spec)}</div>
            <div class="xs muted">${escapeHtml(info.meta)}</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex-shrink:0">
            <span class="tag ${isActive ? 'tag-ok' : 'tag-blue'}">${escapeHtml(badge)}</span>
            ${!isActive && d.id != null ? `<button type="button" class="btn btn-accent-soft btn-xs" data-action="switch-active-dia" data-dia-id="${escapeHtml(String(d.id))}">${escapeHtml(T('التبديل إليه'))}</button>` : ''}
          </div>
        </div>`;
      }).join('');

      const prevHtml = previousDias.length ? `
        <div class="xs muted bold" style="margin:10px 0 6px">${escapeHtml(T('التخصصات والمسارات السابقة ({n})', { n: previousDias.length }))}</div>
        <div class="stack">${previousDias.map(d => {
          const info = descDia(d);
          return `<button type="button" class="row-item" style="width:100%;text-align:inherit;cursor:pointer;border:1px solid var(--border)" data-action="open-year-archive" data-dia-id="${escapeHtml(String(d.id || ''))}">
            <div style="min-width:0;flex:1">
              <div class="bold sm">${escapeHtml(info.spec)}</div>
              <div class="xs muted">${escapeHtml(info.meta)}</div>
            </div>
            <span class="tag">${escapeHtml(T('تخصص سابق'))}</span>
          </button>`;
        }).join('')}</div>` : '';

      specCard.innerHTML = `
        <div class="section-head">
          <h3>${escapeHtml(T('التخصصات والمسار الجامعي'))}</h3>
          <span class="tag ${currentDias.length > 1 ? 'tag-ok' : ''}">${currentDias.length > 1 ? escapeHtml(T('{n} تخصصات حالية', { n: currentDias.length })) : (currentDias.length + previousDias.length)}</span>
        </div>
        ${curHtml ? `<div class="stack">${curHtml}</div>` : `<div class="xs muted">${escapeHtml(T('غير متوفر حالياً'))}</div>`}
        ${prevHtml}
      `;
    }

    const groups = state.study.groups || [];
    $('statusGroupsCard').innerHTML = `
      <div class="section-head">
        <h3>${escapeHtml(T('الأفواج والفروع'))}</h3>
        <span class="tag">${groups.length}</span>
      </div>
      ${groups.length ? `<div class="stack">${groups.map(g => `
        <div class="row-item">
          <div>
            <div class="bold sm">${escapeHtml(g.nomGroupePedagogique || g.groupe || T('فوج'))}</div>
            <div class="xs muted">${escapeHtml(pick(g.periodeLibelleLongAr, g.periodeLibelleLongLt) || '')}</div>
          </div>
          ${g.nomSection ? `<span class="tag tag-blue">${escapeHtml(g.nomSection)}</span>` : ''}
        </div>
      `).join('')}</div>` : `<div class="xs muted">${escapeHtml(T('غير متوفر حالياً'))}</div>`}
    `;

    const resCard = $('statusResidenceCard');
    if (resCard) {
      const prof = state.profile || {};
      const allHebs = Array.isArray(prof.hebergements) && prof.hebergements.length
        ? [...prof.hebergements].filter(Boolean).sort((a, b) => Number(b.idAnneeAcademique || b.id || 0) - Number(a.idAnneeAcademique || a.id || 0))
        : (prof.hebergement ? [prof.hebergement] : []);
      const currentHeb = prof.hebergement ? describeHebergement(prof.hebergement) : (allHebs.length ? describeHebergement(allHebs[0]) : null);

      resCard.innerHTML = `
        <div class="section-head">
          <h3>${escapeHtml(T('الإيواء والإقامة الجامعية'))}</h3>
          <span class="tag ${currentHeb ? currentHeb.statusCls : ''}">${currentHeb ? escapeHtml(currentHeb.statusLabel) : escapeHtml(T('غير مقيم'))}</span>
        </div>
        ${allHebs.length ? `<div class="stack">${allHebs.map((h, idx) => {
          const info = describeHebergement(h);
          if (!info) return '';
          return `<div class="row-item${idx === 0 ? ' res-current-row' : ''}">
            <div style="min-width:0;flex:1">
              <div class="bold sm" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(info.resName)}</div>
              ${info.details ? `<div class="xs muted">${escapeHtml(info.details)}</div>` : ''}
            </div>
            <span class="tag ${info.statusCls}">${escapeHtml(info.statusLabel)}</span>
          </div>`;
        }).join('')}</div>` : `<div class="xs muted">${escapeHtml(T('لا توجد طلبات إيواء مسجّلة في حسابك (طالب خارجي)'))}</div>`}
      `;
    }

    const q = state.study.quitus;
    const qItems = [
      { k: 'sit_dep', lbl: T('القسم') },
      { k: 'sit_bf', lbl: T('مكتبة الكلية') },
      { k: 'sit_bc', lbl: T('المكتبة المركزية') },
      { k: 'sit_ru', lbl: T('الإقامة الجامعية') },
      { k: 'sit_brs', lbl: T('المنحة') }
    ];
    $('statusQuitusCard').innerHTML = `
      <div class="section-head">
        <h3>${escapeHtml(T('تبرئة الذمة (Quitus)'))}</h3>
        <span class="tag ${q ? 'tag-ok' : ''}">${q ? escapeHtml(T('محدّث')) : '—'}</span>
      </div>
      ${q ? `<div class="stack">${qItems.map(it => {
        const ok = q[it.k] === true || q[it.k] === 1 || String(q[it.k]).toLowerCase() === 'oui';
        const hasKey = q[it.k] !== undefined && q[it.k] !== null;
        return `<div class="row-item">
          <span class="sm">${escapeHtml(it.lbl)}</span>
          <span class="tag ${!hasKey ? '' : (ok ? 'tag-ok' : 'tag-warn')}">${!hasKey ? '—' : escapeHtml(ok ? T('مُبرّأ') : T('قيد التسوية'))}</span>
        </div>`;
      }).join('')}</div>` : `<div class="xs muted">${escapeHtml(T('لا توجد بيانات تبرئة ذمة'))}</div>`}
    `;

    const abs = state.study.absences || [];
    const exc = state.study.exclusions || [];
    const cng = state.study.conges || [];
    const total = abs.length + exc.length + cng.length;
    $('statusAdminCard').innerHTML = `
      <div class="section-head">
        <h3>${escapeHtml(T('السجل الإداري'))}</h3>
        <span class="tag ${total ? 'tag-warn' : 'tag-ok'}">${escapeHtml(total ? T('{n} سجل', { n: total }) : T('سجل نظيف'))}</span>
      </div>
      ${total ? `<div class="stack">
        ${abs.map(a => `<div class="row-item"><span class="sm">${escapeHtml(T('غياب • {m}', { m: pick(a.mcLibelleAr, a.mcLibelleFr) || a.matiere || '' }))}</span><span class="xs muted ltr">${escapeHtml(String(a.dateAbsence || '').slice(0, 10))}</span></div>`).join('')}
        ${exc.map(e => `<div class="row-item"><span class="sm">${escapeHtml(T('إقصاء • {m}', { m: pick(e.mcLibelleAr, e.mcLibelleFr) || '' }))}</span><span class="tag tag-danger">${escapeHtml(T('مقصى'))}</span></div>`).join('')}
        ${cng.map(c => `<div class="row-item"><span class="sm">${escapeHtml(T('عطلة أكاديمية'))}</span><span class="tag tag-blue">${escapeHtml(c.anneeAcademiqueCode || '')}</span></div>`).join('')}
      </div>` : ''}
    `;
  }

  // ====== GPA & Retake Simulator ======
  function buildOfficialSimRows() {
    const exams = App.state.study.exams || [];
    const ccs = App.state.study.cc || [];
    const coefs = App.state.study.coefficients || [];
    const mode = (App.state && App.state.gpaWeightMode) || 'auto';
    const preset = getGpaPreset(mode);

    const findCoefObj = (labelAr, labelFr) => coefs.find(c =>
      (labelAr && c.mcLibelleAr && c.mcLibelleAr.trim() === labelAr.trim()) ||
      (labelFr && c.mcLibelleFr && c.mcLibelleFr.trim() === labelFr.trim())
    );

    const findCc = (mcId, labelAr) => ccs.find(c =>
      (mcId != null && String(c.mcId ?? c.rattachementMcId) === String(mcId)) ||
      (labelAr && (c.mcLibelleAr === labelAr || c.rattachementMcMcLibelleAr === labelAr))
    );

    const defWEx = preset && preset.wEx !== null ? preset.wEx : 0.6;
    const defWCc = preset && preset.wCc !== null ? preset.wCc : 0.4;

    if (exams.length) {
      return exams.map(ex => {
        const nameAr = ex.mcLibelleAr || ex.rattachementMcMcLibelleAr || '';
        const nameFr = ex.mcLibelleFr || ex.rattachementMcMcLibelleFr || '';
        const ccItem = findCc(ex.mcId ?? ex.rattachementMcId, nameAr);
        const cf = findCoefObj(nameAr, nameFr);
        let wEx = defWEx;
        let wCc = defWCc;
        if (mode === 'auto') {
          if (cf && cf.coefficientExamen != null && cf.coefficientControleContinu != null) {
            wEx = Number(cf.coefficientExamen);
            wCc = Number(cf.coefficientControleContinu);
            const s = wEx + wCc;
            if (s > 0) { wEx /= s; wCc /= s; } else { wEx = 0.6; wCc = 0.4; }
          } else {
            wEx = 0.6;
            wCc = 0.4;
          }
        }
        return {
          name: pick(nameAr, nameFr) || T('مقياس'),
          coef: Number(ex.rattachementMcCoefficient ?? ex.coefficient ?? 1) || 1,
          exam: ex.noteExamen != null ? Number(ex.noteExamen) : 10,
          cc: ccItem && (ccItem.note ?? ccItem.noteCC) != null ? Number(ccItem.note ?? ccItem.noteCC) : 10,
          wEx,
          wCc
        };
      });
    }
    return [
      { name: T('مقياس {n}', { n: 1 }), coef: 3, exam: 12, cc: 14, wEx: defWEx, wCc: defWCc },
      { name: T('مقياس {n}', { n: 2 }), coef: 2, exam: 7.5, cc: 11, wEx: defWEx, wCc: defWCc }
    ];
  }

  function computeSimStats() {
    let weightedSum = 0;
    let totalCoef = 0;
    const retakeCandidates = [];

    App.ui.gpaRows.forEach((r, idx) => {
      const c = Math.max(0.5, Number(r.coef) || 1);
      const ex = Math.min(20, Math.max(0, Number(r.exam) || 0));
      const cc = Math.min(20, Math.max(0, Number(r.cc) || 0));
      const modMark = ex * r.wEx + cc * r.wCc;
      weightedSum += modMark * c;
      totalCoef += c;
      if (modMark < 10) {
        const neededModExam = r.wEx > 0 ? Math.max(0, (10 - cc * r.wCc) / r.wEx) : 10;
        retakeCandidates.push({ idx, name: r.name, coef: c, modMark, wEx: r.wEx, wCc: r.wCc, cc, neededModExam });
      }
    });

    const avg = totalCoef ? (weightedSum / totalCoef) : 0;
    const deficitPoints = Math.max(0, 10 * totalCoef - weightedSum);

    let neededRetakeExam = null;
    if (avg < 10 && retakeCandidates.length) {
      const fixedSum = weightedSum - retakeCandidates.reduce((acc, m) => acc + (m.modMark * m.coef), 0);
      const ccRetakeSum = retakeCandidates.reduce((acc, m) => acc + (m.cc * m.wCc * m.coef), 0);
      const exRetakeWeight = retakeCandidates.reduce((acc, m) => acc + (m.wEx * m.coef), 0);
      if (exRetakeWeight > 0) {
        neededRetakeExam = Math.max(0, (10 * totalCoef - fixedSum - ccRetakeSum) / exRetakeWeight);
      }
    }

    return { avg, totalCoef, deficitPoints, retakeCandidates, neededRetakeExam };
  }

  function renderSimSummaryHtml(stats) {
    const { escapeHtml } = App;
    if (stats.avg >= 10) {
      return `<div class="sim-banner pass"><span>${escapeHtml(T('ناجح في السداسي بدون استدراك'))}</span><span class="ltr">${stats.avg.toFixed(2)} / 20</span></div>`;
    }
    if (stats.neededRetakeExam !== null && stats.neededRetakeExam <= 20) {
      return `<div class="sim-banner need"><span>${escapeHtml(T('معدل الاستدراك المطلوب للنجاح ({n} مقياس)', { n: stats.retakeCandidates.length }))}</span><span class="ltr">${stats.neededRetakeExam.toFixed(2)} / 20</span></div>`;
    }
    return `<div class="sim-banner hard"><span>${escapeHtml(T('تحتاج {pts} نقطة معامَل لبلوغ 10.00', { pts: stats.deficitPoints.toFixed(2) }))}</span><span class="ltr">${stats.avg.toFixed(2)} / 20</span></div>`;
  }

  function renderSimRowHtml(r, i) {
    const { escapeHtml } = App;
    const modMark = (Number(r.exam) || 0) * r.wEx + (Number(r.cc) || 0) * r.wCc;
    const pctLabel = `${Math.round(r.wEx * 100)}/${Math.round(r.wCc * 100)}`;
    return `<div class="sim-mod">
      <div class="hero-row">
        <span class="bold sm" style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(r.name)}</span>
        <button type="button" id="simPct_${i}" class="tag sim-weight-btn ltr" data-action="calc-cycle-weight" data-calc-idx="${i}" aria-label="${escapeHtml(T('تغيير نسبة الامتحان والمراقبة'))}">${pctLabel}</button>
        <span id="simMod_${i}" class="grade-pill ${modMark >= 10 ? 'grade-pass' : 'grade-fail'}" style="min-width:44px;padding:2px 6px;font-size:11.5px">${modMark.toFixed(2)}</span>
      </div>
      <div class="sim-inputs">
        <div><label class="sim-mini-lbl" for="simEx_${i}">${escapeHtml(T('الامتحان'))}</label><input id="simEx_${i}" class="sim-mini-inp ltr" type="number" step="0.25" min="0" max="20" value="${r.exam}" data-calc-idx="${i}" data-calc-field="exam" /></div>
        <div><label class="sim-mini-lbl" for="simCc_${i}">${escapeHtml(T('المراقبة CC'))}</label><input id="simCc_${i}" class="sim-mini-inp ltr" type="number" step="0.25" min="0" max="20" value="${r.cc}" data-calc-idx="${i}" data-calc-field="cc" /></div>
        <div><label class="sim-mini-lbl" for="simCoef_${i}">${escapeHtml(T('المعامل'))}</label><input id="simCoef_${i}" class="sim-mini-inp ltr" type="number" step="0.5" min="1" max="10" value="${r.coef}" data-calc-idx="${i}" data-calc-field="coef" /></div>
      </div>
    </div>`;
  }

  function openGpaCalcSheet(preserveRows = false) {
    const { escapeHtml, ICONS, openSheet, ui, state } = App;
    if (!preserveRows || !Array.isArray(ui.gpaRows) || !ui.gpaRows.length) {
      ui.gpaRows = buildOfficialSimRows();
    }
    const activeMode = (state && state.gpaWeightMode) || 'auto';
    const stats = computeSimStats();
    openSheet(`
      <div class="sheet-title">
        <span>${escapeHtml(T('محاكي الاستدراك والنجاح'))}</span>
        <span id="calcResultPill" class="grade-pill ${stats.avg >= 10 ? 'grade-pass' : 'grade-fail'}">${stats.avg.toFixed(2)}</span>
      </div>
      <div class="sim-weight-bar">
        <div class="xs muted bold" style="margin-bottom:6px">${escapeHtml(T('نظام احتساب النقاط (امتحان / مراقبة CC)'))}</div>
        <div class="remind-pills">
          ${GPA_WEIGHT_PRESETS.map(p => `<button type="button" class="remind-pill ${activeMode === p.id ? 'active' : ''}" data-action="set-gpa-weight-mode" data-val="${p.id}">${escapeHtml(p.id === 'auto' ? T(p.label) : p.label)}</button>`).join('')}
        </div>
      </div>
      <div id="simSummaryBox" class="sim-summary">${renderSimSummaryHtml(stats)}</div>
      <div id="calcRowsWrap" class="stack" style="margin-bottom:12px">
        ${ui.gpaRows.map((r, i) => renderSimRowHtml(r, i)).join('')}
      </div>
      <button type="button" class="btn btn-soft" style="width:100%" data-action="calc-add-row">${ICONS.plus}<span>${escapeHtml(T('إضافة مقياس'))}</span></button>
    `);
  }

  function setGpaWeightMode(modeId) {
    const preset = getGpaPreset(modeId);
    App.state.gpaWeightMode = preset.id;
    App.saveState();
    if (preset.wEx !== null && preset.wCc !== null && Array.isArray(App.ui.gpaRows)) {
      App.ui.gpaRows.forEach(r => { r.wEx = preset.wEx; r.wCc = preset.wCc; });
      openGpaCalcSheet(true);
    } else {
      openGpaCalcSheet(false);
    }
    renderGrades();
    renderBilans();
    if (typeof App.renderHome === 'function') App.renderHome();
  }

  function cycleSimRowWeight(idx) {
    const r = App.ui.gpaRows && App.ui.gpaRows[idx];
    if (!r) return;
    const cycle = [
      { wEx: 0.6, wCc: 0.4 },
      { wEx: 0.5, wCc: 0.5 },
      { wEx: 2 / 3, wCc: 1 / 3 },
      { wEx: 1, wCc: 0 }
    ];
    const curPct = Math.round(r.wEx * 100);
    const curIdx = cycle.findIndex(c => Math.round(c.wEx * 100) === curPct);
    const next = cycle[(curIdx + 1) % cycle.length];
    r.wEx = next.wEx;
    r.wCc = next.wCc;
    const btn = App.$(`simPct_${idx}`);
    if (btn) btn.textContent = `${Math.round(r.wEx * 100)}/${Math.round(r.wCc * 100)}`;
    updateCalcResult();
  }

  function updateCalcResult() {
    const { $, ui } = App;
    const stats = computeSimStats();
    const pill = $('calcResultPill');
    if (pill) {
      pill.textContent = stats.avg.toFixed(2);
      pill.className = `grade-pill ${stats.avg >= 10 ? 'grade-pass' : 'grade-fail'}`;
    }
    const box = $('simSummaryBox');
    if (box) box.innerHTML = renderSimSummaryHtml(stats);
    ui.gpaRows.forEach((r, i) => {
      const mEl = $(`simMod_${i}`);
      if (mEl) {
        const modMark = (Number(r.exam) || 0) * r.wEx + (Number(r.cc) || 0) * r.wCc;
        mEl.textContent = modMark.toFixed(2);
        mEl.className = `grade-pill ${modMark >= 10 ? 'grade-pass' : 'grade-fail'}`;
      }
      const pEl = $(`simPct_${i}`);
      if (pEl) pEl.textContent = `${Math.round(r.wEx * 100)}/${Math.round(r.wCc * 100)}`;
    });
  }

  Object.assign(App, {
    renderStudy,
    renderGrades,
    renderBilans,
    renderTimetable,
    syncOfficialSchedule,
    exportTimetableLockscreen,
    exportExamScheduleLockscreen,
    saveLockscreenImage,
    renderStatus,
    describeHebergement,
    openGpaCalcSheet,
    renderSimRowHtml,
    setGpaWeightMode,
    cycleSimRowWeight,
    updateCalcResult,
    computeStudyProjection,
    getGroupedSpecialties,
    switchActiveDia,
    openYearArchiveSheet,
    selectArchiveYear,
    loadAllArchiveYears,
    renderYearArchiveSheetBody,
    encodeScheduleShareCode,
    decodeScheduleShareCode,
    shareScheduleWithFriends,
    openImportScheduleSheet,
    importScheduleFromCode
  });
})(window);
