/* i18n dictionary: API errors, Updater, and Notifications */
(function (global) {
  'use strict';
  if (!global.I18n) return;

  global.I18n.register({
    // API
    'نطاق غير مصرح به': { fr: 'Domaine non autorisé', en: 'Untrusted domain' },
    'تعذّر الاتصال': { fr: 'Connexion impossible', en: 'Connection failed' },
    'تعذّر الاتصال بالخادم: {detail}': { fr: 'Erreur serveur : {detail}', en: 'Server connection error: {detail}' },
    'انتهت الجلسة أو بيانات الدخول غير صحيحة': {
      fr: 'Session expirée ou identifiants incorrects',
      en: 'Session expired or invalid credentials'
    },
    'خادم الوزارة مشغول حالياً، يرجى المحاولة بعد قليل': {
      fr: 'Le serveur du ministère est surchargé, réessayez dans un instant',
      en: 'Ministry server is busy right now, please try again shortly'
    },
    'خطأ في الخادم ({status})': { fr: 'Erreur serveur ({status})', en: 'Server error ({status})' },
    'رقم التسجيل أو كلمة المرور غير صحيحة': {
      fr: 'Numéro d’inscription ou mot de passe incorrect',
      en: 'Invalid registration number or password'
    },
    'تعذّر جلب السنة الجامعية': { fr: 'Impossible de charger l’année universitaire', en: 'Could not load academic year' },
    'تعذّر الاتصال بخدمة الإطعام': { fr: 'Impossible de joindre le service de restauration', en: 'Could not reach the meals service' },
    'خط نقل': { fr: 'Ligne de bus', en: 'Bus line' },

    // Updater
    'يتوفر إصدار جديد يتضمن إصلاحات وتحسينات ضرورية لاستمرار عمل التطبيق.': {
      fr: 'Une nouvelle version contenant des correctifs indispensables est disponible.',
      en: 'A new version with essential fixes and improvements is available.'
    },
    'تحديث إجباري مطلوب': { fr: 'Mise à jour obligatoire', en: 'Required update' },
    'تحديث التطبيق الآن': { fr: 'Mettre à jour maintenant', en: 'Update now' },
    'إعادة التحقق': { fr: 'Vérifier à nouveau', en: 'Check again' },
    'يتوفر إصدار جديد من Progress Plus مع تحسينات في الأداء والتجربة.': {
      fr: 'Une nouvelle version de Progress Plus est disponible avec des améliorations.',
      en: 'A new version of Progress Plus is available with performance improvements.'
    },
    'تحديث جديد متوفر': { fr: 'Mise à jour disponible', en: 'Update available' },
    'الإصدار الحالي: v{v}': { fr: 'Version actuelle : v{v}', en: 'Current version: v{v}' },
    'لاحقاً': { fr: 'Plus tard', en: 'Later' },
    'تحميل التحديث': { fr: 'Télécharger', en: 'Download update' },
    'أنت تستخدم أحدث إصدار (v{v})': { fr: 'Vous utilisez déjà la dernière version (v{v})', en: 'You are on the latest version (v{v})' },
    'تعذّر التحقق من التحديثات — تأكد من الاتصال بالإنترنت': {
      fr: 'Impossible de vérifier les mises à jour — vérifiez votre connexion',
      en: 'Could not check for updates — check your internet connection'
    },

    // Notifications
    'تنبيهات Progress Plus': { fr: 'Notifications Progress Plus', en: 'Progress Plus Alerts' },
    'تنبيهات الحصص، الحافلات، الامتحانات، النقاط، والكشوف': {
      fr: 'Rappels de cours, bus, examens, notes et relevés',
      en: 'Alerts for classes, buses, exams, grades, and transcripts'
    },
    'إذن الإشعارات مرفوض — فعّله من إعدادات الهاتف': {
      fr: 'Notifications refusées — activez-les dans les paramètres',
      en: 'Notification permission denied — enable it in phone settings'
    },
    'التنبيهات المحلية تعمل داخل تطبيق Android المثبّت': {
      fr: 'Les notifications locales fonctionnent dans l’application Android installée',
      en: 'Local notifications work inside the installed Android app'
    },
    'يعمل اختبار المنبه الخلفي داخل تطبيق Android المثبّت فقط': {
      fr: 'Le test d’alarme fonctionne uniquement dans l’application Android',
      en: 'Background alarm test only works in the installed Android app'
    },
    'اختبار التذكير المجدول — Progress Plus': {
      fr: 'Test de rappel programmé — Progress Plus',
      en: 'Scheduled reminder test — Progress Plus'
    },
    'المنبهات تعمل بنجاح حتى مع إغلاق التطبيق أو قفل الشاشة': {
      fr: 'Les rappels fonctionnent même application fermée ou écran verrouillé',
      en: 'Reminders work even when the app is closed or the screen is locked'
    },
    'حصة بعد {lead}: {title}': { fr: 'Cours dans {lead} : {title}', en: 'Class in {lead}: {title}' },
    '{n} دقيقة': { fr: '{n} min', en: '{n} min' },
    'الحافلة {code} بعد 10 دقائق': { fr: 'Bus {code} dans 10 min', en: 'Bus {code} in 10 min' },
    '{name} • الانطلاق {time}': { fr: '{name} • Départ {time}', en: '{name} • Departs {time}' },
    'امتحان غداً: {name}': { fr: 'Examen demain : {name}', en: 'Exam tomorrow: {name}' },
    'امتحان بعد ساعة: {name}': { fr: 'Examen dans 1 h : {name}', en: 'Exam in 1 hour: {name}' },
    'يوم واحد': { fr: '1 jour', en: '1 day' },
    'يومين متتاليين': { fr: '2 jours consécutifs', en: '2 consecutive days' },
    '3 أيام متتالية': { fr: '3 jours consécutifs', en: '3 consecutive days' },
    'تنبيه قبل الحجز التلقائي (بعد 15 دقيقة) • الويكند': {
      fr: 'Rappel avant auto-réservation (dans 15 min) • Week-end',
      en: 'Auto-booking reminder (in 15 min) • Weekend'
    },
    'تنبيه قبل الحجز التلقائي (بعد 15 دقيقة)': {
      fr: 'Rappel avant auto-réservation (dans 15 min)',
      en: 'Auto-booking reminder (in 15 min)'
    },
    'سيتم الحجز التلقائي لـ {batch} ({days}) الساعة {time}، تأكد من إلغاء الحجز التلقائي إذا لم تكن ستستفيد من الحجوزات 😁': {
      fr: 'Réservation auto prévue pour {batch} ({days}) à {time}. Désactivez-la si vous ne prenez pas vos repas 😁',
      en: 'Auto-booking will reserve {batch} ({days}) at {time}. Pause it if you won’t use these meals 😁'
    },
    'تم رصد {n} تحديثات جديدة — افتح التطبيق للتفاصيل': {
      fr: '{n} nouvelles mises à jour détectées — ouvrez l’application',
      en: '{n} new updates detected — open the app for details'
    },
    'مقياس': { fr: 'Module', en: 'Module' },
    'نقطة امتحان جديدة': { fr: 'Nouvelle note d’examen', en: 'New exam grade' },
    'نقطة مراقبة مستمرة': { fr: 'Nouvelle note de CC', en: 'New continuous assessment grade' },
    'نقاط جديدة في PROGRES': { fr: 'Nouvelles notes sur PROGRES', en: 'New grades on PROGRES' },
    'تم قبول الطعن': { fr: 'Recours accepté', en: 'Appeal accepted' },
    'تمت مراجعة نقطة {name}': { fr: 'Note révisée : {name}', en: 'Revised grade: {name}' },
    'تمت مراجعة نقطة المراقبة: {name}': { fr: 'Note de CC révisée : {name}', en: 'Revised CC grade: {name}' },
    'سداسي': { fr: 'Semestre', en: 'Semester' },
    ' • المعدل {moy}': { fr: ' • Moyenne {moy}', en: ' • Avg {moy}' },
    'تحديث كشف النقاط': { fr: 'Relevé de notes mis à jour', en: 'Transcript updated' },
    'صدور/تحديث الكشف السنوي': { fr: 'Bilan annuel publié / mis à jour', en: 'Annual transcript published/updated' },
    'المعدل {moy}': { fr: 'Moyenne {moy}', en: 'Average {moy}' },
    'تحديث في كشوف النقاط': { fr: 'Mise à jour des relevés', en: 'Transcripts updated' },
    'تحديث روزنامة الامتحانات': { fr: 'Calendrier des examens mis à jour', en: 'Exam schedule updated' },
    'تم نشر أو تعديل {n} موعد امتحان': { fr: '{n} date(s) d’examen publiée(s) ou modifiée(s)', en: '{n} exam date(s) published or updated' },
    'تحديث جدول الحصص': { fr: 'Emploi du temps mis à jour', en: 'Timetable updated' },
    'طرأ تغيير على توقيت الحصص الرسمي وتم تحديث التذكيرات': {
      fr: 'Votre emploi du temps officiel a changé et vos rappels ont été mis à jour',
      en: 'Your official timetable changed and reminders were updated'
    },
    'تسجيل غياب إداري جديد': { fr: 'Nouvelle absence enregistrée', en: 'New official absence recorded' },
    '{name} (الإجمالي: {n})': { fr: '{name} (total : {n})', en: '{name} (total: {n})' },
    'إجمالي الغيابات المسجلة: {n}': { fr: 'Total des absences enregistrées : {n}', en: 'Total recorded absences: {n}' },
    'تنبيه إقصاء إداري': { fr: 'Alerte d’exclusion administrative', en: 'Administrative exclusion alert' },
    'تم تسجيل إقصاء في: {name}': { fr: 'Exclusion enregistrée en : {name}', en: 'Exclusion recorded in: {name}' },
    'تم تسجيل حالة إقصاء جديدة ({n})': { fr: 'Nouvelle exclusion enregistrée ({n})', en: 'New exclusion recorded ({n})' },
    'تحديث الديون الأكاديمية': { fr: 'Dettes pédagogiques mises à jour', en: 'Academic debts updated' },
    'عدد المقاييس: {n}': { fr: 'Nombre de modules : {n}', en: 'Modules count: {n}' },
    'تحديث تبرئة الذمة (Quitus)': { fr: 'Mise à jour du Quitus', en: 'Clearance (Quitus) updated' },
    'تم تغيير حالة إحدى مصالح تبرئة الذمة': {
      fr: 'Le statut d’un service du quitus a changé',
      en: 'One of your clearance (Quitus) services changed status'
    },
    'تحديث طلب الإيواء الجامعي': { fr: 'Mise à jour de l’hébergement', en: 'Housing status updated' },
    'الحالة الجديدة: {dec}': { fr: 'Nouveau statut : {dec}', en: 'New status: {dec}' },
    'طرأ تحديث على وضعية الإيواء والإقامة الجامعية': {
      fr: 'Votre dossier d’hébergement universitaire a été mis à jour',
      en: 'Your university housing status was updated'
    },
    'تحديث طلب النقل الجامعي': { fr: 'Mise à jour du transport universitaire', en: 'Campus transport updated' },
    'طرأ تحديث على وضعية اشتراك النقل الجامعي': {
      fr: 'Votre abonnement au transport universitaire a été mis à jour',
      en: 'Your university transport subscription was updated'
    },
    'تم لصق الكود': { fr: 'Code collé', en: 'Code pasted' },
    'الحافظة فارغة': { fr: 'Le presse-papiers est vide', en: 'Clipboard is empty' },
    'اضغط مطولاً داخل المربع واختر لصق': { fr: 'Appuyez longuement dans le champ et choisissez Coller', en: 'Long-press the box and choose Paste' },
    'نسخة احتياطية لإعدادات Progress Plus': { fr: 'Sauvegarde des paramètres Progress Plus', en: 'Progress Plus Settings Backup' },
    'حفظ أو مشاركة النسخة الاحتياطية': { fr: 'Enregistrer ou partager la sauvegarde', en: 'Save or share backup' },
    'تم حفظ النسخة الاحتياطية بنجاح': { fr: 'Sauvegarde enregistrée avec succès', en: 'Backup saved successfully' },
    'تم حفظ النسخة الاحتياطية على الهاتف (Documents/Progress-Plus)': {
      fr: 'Sauvegarde enregistrée sur le téléphone (Documents/Progress-Plus)',
      en: 'Backup saved on phone (Documents/Progress-Plus)'
    },
    'تم تحميل ملف النسخة الاحتياطية': { fr: 'Fichier de sauvegarde téléchargé', en: 'Backup file downloaded' },
    'تم حفظ الإعدادات محلياً': { fr: 'Paramètres enregistrés localement', en: 'Settings saved locally' },
    'تمت استعادة إعداداتك وجداولك بنجاح': { fr: 'Paramètres et emplois du temps restaurés', en: 'Settings and schedules restored successfully' },
    'ملف النسخة الاحتياطية غير صالح': { fr: 'Fichier de sauvegarde invalide', en: 'Invalid backup file' },
    'النسخ الاحتياطي للإعدادات': { fr: 'Sauvegarde des paramètres', en: 'Settings Backup' },
    'تُحفظ إعداداتك وجداولك تلقائياً على الهاتف لتبقى بعد إعادة التثبيت': {
      fr: 'Vos paramètres et emplois du temps sont sauvegardés automatiquement pour survivre à une réinstallation',
      en: 'Your settings and schedules are automatically saved on your device across reinstalls'
    },
    'تلقائي': { fr: 'Auto', en: 'Auto' },
    'حفظ نسخة الآن': { fr: 'Sauvegarder', en: 'Back up now' },
    'استعادة نسخة': { fr: 'Restaurer', en: 'Restore' },
    'اختيار ملف النسخة الاحتياطية': { fr: 'Choisir le fichier de sauvegarde', en: 'Choose backup file' },
    'استيراد من صديق': { fr: 'Importer d’un ami', en: 'Import from friend' },
    'تخصص {n}': { fr: 'Spécialité {n}', en: 'Specialty {n}' },
    'مشاركة جدول الامتحانات مع الأصدقاء (لاستيراده تلقائياً)': {
      fr: 'Partager le planning d’examens avec des amis (import auto)',
      en: 'Share exam schedule with friends (auto-import)'
    },
    'مشاركة جدول الحصص مع الأصدقاء (لاستيراده تلقائياً)': {
      fr: 'Partager l’emploi du temps avec des amis (import auto)',
      en: 'Share class schedule with friends (auto-import)'
    },
    'جدول الامتحانات — Progress Plus (انسخ هذه الرسالة واستوردها في التطبيق):': {
      fr: 'Planning d’examens — Progress Plus (copiez ce message et importez-le dans l’app) :',
      en: 'Exam Schedule — Progress Plus (copy this message and import it in the app):'
    },
    'جدول الحصص — Progress Plus (انسخ هذه الرسالة واستوردها في التطبيق):': {
      fr: 'Emploi du temps — Progress Plus (copiez ce message et importez-le dans l’app) :',
      en: 'Class Schedule — Progress Plus (copy this message and import it in the app):'
    },
    'مشاركة الجدول مع الأصدقاء': { fr: 'Partager le planning avec des amis', en: 'Share schedule with friends' },
    'تم تجهيز الجدول للمشاركة مع أصدقائك': { fr: 'Planning prêt à être partagé', en: 'Schedule ready to share with friends' },
    'تم نسخ كود الجدول — أرسله لأصدقائك للاستيراد الفوري': {
      fr: 'Code copié — envoyez-le à vos amis pour l’importer instantanément',
      en: 'Schedule code copied — send it to your friends for instant import'
    },
    'تم إنشاء كود الجدول': { fr: 'Code du planning généré', en: 'Schedule code generated' },
    'استيراد جدول من صديق': { fr: 'Importer le planning d’un ami', en: 'Import Friend’s Schedule' },
    'ألصق الرسالة أو الكود الذي أرسله صديقك لاستيراد جدول الامتحانات تلقائياً دون إعادة إدخاله.': {
      fr: 'Collez le message ou le code envoyé par votre ami pour importer le planning d’examens automatiquement.',
      en: 'Paste the message or code sent by your friend to import the exam schedule automatically.'
    },
    'ألصق الرسالة أو الكود الذي أرسله صديقك لاستيراد جدول الحصص تلقائياً دون إعادة إدخاله.': {
      fr: 'Collez le message ou le code envoyé par votre ami pour importer l’emploi du temps automatiquement.',
      en: 'Paste the message or code sent by your friend to import the class schedule automatically.'
    },
    'كود الجدول': { fr: 'Code du planning', en: 'Schedule code' },
    'لصق من الحافظة': { fr: 'Coller', en: 'Paste' },
    'استيراد الجدول': { fr: 'Importer le planning', en: 'Import schedule' },
    'الكود غير صالح — تأكد من نسخ رسالة الجدول كاملة من صديقك': {
      fr: 'Code invalide — vérifiez d’avoir copié tout le message de votre ami',
      en: 'Invalid code — make sure you copied your friend’s full schedule message'
    },
    'تم استيراد {n} امتحان بنجاح': { fr: '{n} examen(s) importé(s) avec succès', en: 'Imported {n} exam(s) successfully' },
    'تم استيراد {n} حصة بنجاح': { fr: '{n} séance(s) importée(s) avec succès', en: 'Imported {n} class(es) successfully' },
    'جميع عناصر هذا الجدول موجودة لديك مسبقاً': { fr: 'Tous les éléments de ce planning existent déjà', en: 'All items in this schedule are already added' },
    'التخصص': { fr: 'Spécialité', en: 'Specialty' },
    'تم التبديل إلى: {name}': { fr: 'Basculé vers : {name}', en: 'Switched to: {name}' },
    'تخصص جامعي': { fr: 'Spécialité universitaire', en: 'University specialty' },
    'التخصص النشط': { fr: 'Spécialité active', en: 'Active specialty' },
    'التخصص الأول': { fr: '1re spécialité', en: '1st specialty' },
    'التخصص الثاني (نشط)': { fr: '2e spécialité (active)', en: '2nd specialty (active)' },
    'التخصص الثاني (حالي)': { fr: '2e spécialité (actuelle)', en: '2nd specialty (current)' },
    'التبديل إليه': { fr: 'Basculer', en: 'Switch' },
    'التخصصات والمسارات السابقة ({n})': { fr: 'Parcours et spécialités précédents ({n})', en: 'Previous specialties & tracks ({n})' },
    'تخصص سابق': { fr: 'Précédent', en: 'Previous' },
    'التخصصات والمسار الجامعي': { fr: 'Spécialités et parcours universitaire', en: 'Specialties & Academic Track' },
    '{n} تخصصات حالية': { fr: '{n} spécialités actuelles', en: '{n} current specialties' },
    'تغيير نسبة الامتحان والمراقبة': { fr: 'Modifier le ratio Examen / CC', en: 'Change Exam / CC ratio' },
    'نظام احتساب النقاط (امتحان / مراقبة CC)': { fr: 'Barème de calcul (Examen / CC)', en: 'Grading weight (Exam / CC)' },
    'رمز المصادقة الثنائية (2FA)': { fr: 'Code de double authentification (2FA)', en: 'Two-factor code (2FA)' },
    'أدخل الرمز المكوّن من 6 أرقام من تطبيق Google Authenticator': {
      fr: 'Saisissez le code à 6 chiffres de Google Authenticator',
      en: 'Enter the 6-digit code from Google Authenticator'
    },
    'لديّ رمز المصادقة الثنائية (2FA)': { fr: 'J’ai un code 2FA (Authenticator)', en: 'I have a 2FA code' },
    'البقاء متصلاً (تجديد الجلسة تلقائياً على هذا الجهاز)': {
      fr: 'Rester connecté (renouvellement automatique sur cet appareil)',
      en: 'Keep me signed in (auto-renew session on this device)'
    },
    'رمز المصادقة الثنائية (2FA) غير صحيح أو منتهي الصلاحية — جرّب الرمز الجديد من تطبيق المصادقة': {
      fr: 'Code 2FA invalide ou expiré — essayez le nouveau code de votre application',
      en: 'Invalid or expired 2FA code — try the latest code from your authenticator app'
    },
    'المصادقة الثنائية (2FA) مفعّلة على حسابك — أدخل رمز التحقق المكوّن من 6 أرقام': {
      fr: 'La 2FA est activée sur votre compte — entrez le code à 6 chiffres',
      en: '2FA is enabled on your account — enter your 6-digit verification code'
    },
    'أدخل رمز المصادقة الثنائية (2FA) المكوّن من 6 أرقام': {
      fr: 'Saisissez le code 2FA à 6 chiffres',
      en: 'Enter your 6-digit 2FA code'
    },
    'قيود البطارية في الخلفية': { fr: 'Restrictions batterie en arrière-plan', en: 'Background battery restrictions' },
    'مُستثنى': { fr: 'Sans restriction', en: 'Unrestricted' },
    'إطفاء القيود': { fr: 'Désactiver', en: 'Disable' },
    'إيقاف قيود البطارية في الخلفية': { fr: 'Désactiver les restrictions batterie', en: 'Disable Background Battery Limits' },
    'يقوم نظام الهاتف أحياناً بإغلاق التطبيقات في الخلفية لتوفير البطارية، مما يمنع وصول تنبيهات منع التبذير والحصص أو يؤخّر الحجز التلقائي للوجبات. اضغط أدناه لاختيار «بدون قيود / السماح».': {
      fr: 'Le système ferme parfois les apps en arrière-plan pour économiser la batterie, bloquant les alertes anti-gaspillage, les rappels de cours ou la réservation automatique. Appuyez ci-dessous et choisissez « Sans restriction / Autoriser ».',
      en: 'Your phone may stop background apps to save battery, blocking anti-waste alerts, class reminders, or auto meal booking. Tap below and choose "Unrestricted / Allow".'
    },
    'إطفاء قيود البطارية الآن': { fr: 'Désactiver les restrictions maintenant', en: 'Disable Battery Limits Now' },
    'تم التفعيل مسبقاً': { fr: 'Déjà fait', en: 'Already done' },
    'اختر «السماح / بدون قيود» لضمان وصول التنبيهات وعمل الحجز التلقائي': {
      fr: 'Choisissez « Autoriser / Sans restriction » pour garantir les alertes et réservations',
      en: 'Choose "Allow / Unrestricted" to keep reminders and auto-booking reliable'
    },
    'افتح إعدادات الهاتف ← البطارية ← Progress Plus واختر «بدون قيود»': {
      fr: 'Ouvrez Paramètres → Batterie → Progress Plus et choisissez « Sans restriction »',
      en: 'Open Phone Settings → Battery → Progress Plus and choose "Unrestricted"'
    },
    'تجديد الجلسة السريع': { fr: 'Renouvellement rapide de session', en: 'Quick Session Renewal' },
    'انتهت صلاحية جلسة PROGRES — أعد إدخال كلمة المرور (ورمز 2FA إن كان مفعّلاً) لمتابعة عملك دون فقدان بياناتك.': {
      fr: 'Votre session PROGRES a expiré — saisissez votre mot de passe (et code 2FA si activé) pour continuer sans perdre vos données.',
      en: 'Your PROGRES session expired — re-enter your password (and 2FA code if enabled) to continue without losing your data.'
    },
    'تجديد الجلسة': { fr: 'Renouveler la session', en: 'Renew session' },
    'تم تجديد الجلسة بنجاح': { fr: 'Session renouvelée avec succès', en: 'Session renewed successfully' },
    'تعذّر تجديد الجلسة': { fr: 'Impossible de renouveler la session', en: 'Failed to renew session' },
    'الحصة جارية الآن • لديك {total} حصص اليوم': {
      fr: 'Séance en cours • {total} séance(s) aujourd’hui',
      en: 'Class in progress • {total} class(es) today'
    },
    'لديك {total} حصص اليوم • تبدأ الأولى الساعة {time}': {
      fr: '{total} séance(s) aujourd’hui • début à {time}',
      en: '{total} class(es) today • starts at {time}'
    },
    'لإطلاق التذكيرات في الدقيقة المحددة': {
      fr: 'Pour déclencher les rappels à la minute exacte',
      en: 'To fire reminders at the exact minute'
    },
    'التطبيق يعمل بحرية في الخلفية': {
      fr: 'L’application fonctionne librement en arrière-plan',
      en: 'App runs unrestricted in the background'
    },
    'يُنصح بإطفائها لوصول التنبيهات والحجز': {
      fr: 'Recommandé pour garantir alertes et réservations',
      en: 'Recommended for reliable alerts & auto-booking'
    },
    'حفظ تلقائي لجداولك وتخصيصاتك على الهاتف': {
      fr: 'Sauvegarde auto de vos plannings et préférences',
      en: 'Auto-saves your schedules & preferences locally'
    },
    'لضمان عمل Progress Plus بكفاءة حتى عند قفل الهاتف، اختر «السماح / بدون قيود» في الخطوة التالية:': {
      fr: 'Pour que Progress Plus fonctionne même écran verrouillé, choisissez « Autoriser / Sans restriction » :',
      en: 'To keep Progress Plus working reliably even when locked, choose "Allow / Unrestricted":'
    },
    'وصول تنبيهات منع التبذير في وقتها الدقيق': {
      fr: 'Alertes anti-gaspillage reçues à l’heure exacte',
      en: 'Anti-waste alerts delivered right on time'
    },
    'تنفيذ الحجز التلقائي للوجبات دون تأخير': {
      fr: 'Réservation automatique des repas sans retard',
      en: 'Automatic meal booking without delays'
    },
    'تذكيرات الحصص والامتحانات والحافلات بانتظام': {
      fr: 'Rappels fiables des cours, examens et bus',
      en: 'Reliable class, exam, and bus reminders'
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
