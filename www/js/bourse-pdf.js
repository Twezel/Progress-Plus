(function (global) {
  'use strict';

  const App = global.WebetuApp;

  const BOURSE_DOCS = [
    { id: 'ccp', label: 'صك بريدي مشطوب (CCP)', hint: 'باسم الطالب', required: true },
    { id: 'income', label: 'كشف مداخيل الوالدين', hint: 'راتب / عدم العمل / C20', required: true },
    { id: 'bac', label: 'كشف البكالوريا / شهادة مدرسية', hint: 'نسخة واضحة', required: true },
    { id: 'enrol', label: 'شهادة التسجيل / بطاقة الطالب', hint: 'حسب الولاية', required: false },
    { id: 'family', label: 'شهادة عائلية / وفاة / طلاق', hint: 'عند الاقتضاء', required: false }
  ];

  const PDF_ICONS = {
    doc: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="15" x2="15" y2="15"/><line x1="9" y1="11" x2="13" y2="11"/></svg>',
    plus: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    rotate: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
    up: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
    down: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    trash: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
    check: '<svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    share: '<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>'
  };

  // In-memory session state for current PDF builder
  const builderState = {
    pages: [],          // [{ id, slotId, label, dataUrl, rotateDeg, origW, origH }]
    sizePreset: '1mb',  // '1mb' (PROGRES standard) | '2mb' (high quality)
    enhanceDoc: true,
    fileName: '',
    generating: false,
    lastPdfSizeBytes: 0,
    lastPdfPageCount: 0,
    pendingSlotId: 'extra',
    pendingSlotLabel: 'وثيقة إضافية'
  };

  function getDefaultFileName() {
    const info = typeof App.getStudentDisplay === 'function' ? App.getStudentDisplay() : {};
    const mat = String(info.matricule || '').replace(/[^a-zA-Z0-9_-]/g, '');
    return mat ? `Dossier_Bourse_${mat}.pdf` : 'Dossier_Bourse.pdf';
  }

  function sanitizePdfFileName(raw) {
    let name = String(raw || '').trim().replace(/[\\/:*?"<>|]+/g, '_');
    if (!name) name = getDefaultFileName();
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

  /**
   * Builds a valid A4 PDF 1.4 document embedding each JPEG image cleanly centered with margins.
   * @param {Array<{jpegBytes: Uint8Array, width: number, height: number}>} jpegPages
   * @returns {Uint8Array}
   */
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

    // PDF 1.4 binary header
    pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    const objOffsets = [0]; // index 0 unused (free head in xref)
    const n = jpegPages.length;
    const pageObjIds = [];
    for (let i = 0; i < n; i++) pageObjIds.push(3 + i * 3);

    // 1 0 obj: Catalog
    objOffsets[1] = byteLen;
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // 2 0 obj: Pages root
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

      // Page object
      objOffsets[pageId] = byteLen;
      pushStr(
        `${pageId} 0 obj\n` +
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_W} ${A4_H}] ` +
        `/Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\n` +
        `endobj\n`
      );

      // Image XObject (direct DCTDecode JPEG stream)
      objOffsets[imgId] = byteLen;
      pushStr(
        `${imgId} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.jpegBytes.length} >>\n` +
        `stream\n`
      );
      pushBytes(pg.jpegBytes);
      pushStr('\nendstream\nendobj\n');

      // Content stream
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

  async function buildOptimizedPdf() {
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
      for (let p = 0; p < builderState.pages.length; p++) {
        rendered.push(await renderPageToJpeg(builderState.pages[p], {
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
        // Save permanent copy in Documents/Progress-Plus
        try {
          await plugins.Filesystem.writeFile({
            path: `Progress-Plus/${fileName}`,
            data: base64Data,
            directory: 'DOCUMENTS',
            recursive: true
          });
        } catch (_) {}

        // Also write into CACHE and invoke Android native Share/Save dialog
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

    // Web / Browser fallback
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

  // ====== Interactive Bottom Sheet UI ======
  function triggerFilePicker(slotId, slotLabel) {
    const inp = App.$('bourseFileInput');
    if (!inp) return;
    builderState.pendingSlotId = slotId || 'extra';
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
        // Downscale preview/source in memory to max 1600px JPEG so Android WebView never runs out of RAM
        const pre = await renderPageToJpeg({ dataUrl: rawUrl, rotateDeg: 0 }, { maxDim: 1600, quality: 0.86, enhanceDoc: false });
        const compactUrl = `data:image/jpeg;base64,${uint8ArrayToBase64(pre.jpegBytes)}`;
        builderState.pages.push({
          id: `pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          slotId: builderState.pendingSlotId,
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

  function renderBoursePdfSheet() {
    const { escapeHtml, openSheet } = App;
    if (!builderState.fileName) builderState.fileName = getDefaultFileName();

    const slotCounts = {};
    builderState.pages.forEach(p => {
      slotCounts[p.slotId] = (slotCounts[p.slotId] || 0) + 1;
    });

    const pagesCount = builderState.pages.length;
    const limitLabel = builderState.sizePreset === '2mb' ? '≤ 2 MB' : '≤ 1 MB';

    openSheet(`
      <div class="sheet-title">مساعد ملف المنحة (PDF)</div>
      <div class="xs muted" style="margin:-6px 0 14px;line-height:1.6">
        اجمع صور وثائق المنحة الجامعية في ملف PDF واحد منسّق بحجم A4 ومضغوط تلقائياً ليتوافق مع منصة PROGRES / ONOU — 100% داخل هاتفك دون رفع أي صورة للإنترنت.
      </div>

      <div class="settings-section">
        <div class="settings-sec-title">1. وثائق ملف المنحة (اضغط لإضافة صورة)</div>
        <div class="bourse-checklist">
          ${BOURSE_DOCS.map(doc => {
            const cnt = slotCounts[doc.id] || 0;
            const done = cnt > 0;
            return `
              <button type="button" class="bourse-slot ${done ? 'is-done' : ''}" data-action="bourse-pick-slot" data-slot-id="${doc.id}" data-slot-label="${escapeHtml(doc.label)}">
                <span class="bourse-slot-ico">${done ? PDF_ICONS.check : PDF_ICONS.plus}</span>
                <span class="bourse-slot-copy">
                  <span class="sm bold">${escapeHtml(doc.label)}</span>
                  <span class="xs muted">${escapeHtml(doc.hint)}${doc.required ? ' • مطلوب' : ''}</span>
                </span>
                ${done ? `<span class="tag tag-ok">${cnt}</span>` : `<span class="tag">إضافة</span>`}
              </button>
            `;
          }).join('')}
        </div>
        <button type="button" class="btn btn-soft btn-sm" style="margin-top:8px" data-action="bourse-pick-slot" data-slot-id="extra" data-slot-label="وثيقة إضافية">
          ${PDF_ICONS.plus}<span>إضافة صور أخرى (أو عدة صور دفعة واحدة)</span>
        </button>
      </div>

      ${pagesCount ? `
        <div class="settings-section">
          <div class="hero-row" style="margin-bottom:8px">
            <div class="settings-sec-title" style="margin:0">2. صفحات الملف (${pagesCount})</div>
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
                    <button type="button" class="btn btn-soft btn-xs" data-action="bourse-move-down" data-id="${pg.id}" ${idx === pagesCount - 1 ? 'disabled' : ''} aria-label="تأخير">${PDF_ICONS.down}</button>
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

      <button id="btnGenerateBoursePdf" type="button" class="btn btn-primary" data-action="bourse-generate-pdf" ${(!pagesCount || builderState.generating) ? 'disabled' : ''}>
        ${PDF_ICONS.share}<span>${builderState.generating ? 'جاري ضغط وإنشاء ملف PDF...' : (pagesCount ? `إنشاء ومشاركة PDF (${pagesCount} ${pagesCount === 1 ? 'صفحة' : 'صفحات'})` : 'أضف صورة واحدة على الأقل للبدء')}</span>
      </button>
    `);
  }

  async function generateAndExportBoursePdf() {
    if (!builderState.pages.length || builderState.generating) return;
    builderState.generating = true;
    const nameInput = App.$('bourseFileNameInput');
    if (nameInput) builderState.fileName = sanitizePdfFileName(nameInput.value);
    renderBoursePdfSheet();

    try {
      const pdfBytes = await buildOptimizedPdf();
      builderState.lastPdfSizeBytes = pdfBytes.length;
      builderState.lastPdfPageCount = builderState.pages.length;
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
    if (action === 'bourse-pick-slot') {
      triggerFilePicker(el.dataset.slotId, el.dataset.slotLabel);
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

  // Bind persistent file input + sheet toggles safely once DOM is ready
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
    BoursePdfEngine: { buildA4PdfBytes, sanitizePdfFileName, formatBytesAr }
  });
})(window);
