/* i18n dictionary: Study view (Grades, Bilans, Archive, Timetable, Status, GPA Simulator) */
(function (global) {
  'use strict';
  if (!global.I18n) return;

  global.I18n.register({
    // Grades & projection
    ' • بانتظار {n} امتحان': { fr: ' • {n} examen(s) en attente', en: ' • Waiting for {n} exam(s)' },
    'المعدل التقديري قبل الكشف': { fr: 'Moyenne estimée avant relevé', en: 'Estimated GPA before transcript' },
    'في مسار النجاح التقديري': { fr: 'En bonne voie (estimé)', en: 'On track to pass (estimated)' },
    'دون 10.00 حالياً (تقديري)': { fr: 'Sous 10,00 actuellement (estimé)', en: 'Below 10.00 currently (estimated)' },
    'محسوب من {n} مقياس (معاملات {c}){pending}': {
      fr: 'Calculée sur {n} modules (coef. {c}){pending}',
      en: 'Based on {n} modules (coefs {c}){pending}'
    },
    'تقدير المراقبة المستمرة': { fr: 'Estimation contrôle continu', en: 'Continuous assessment estimate' },
    'معدل المراقبة المرجّح ({n} مقياس)': { fr: 'Moyenne CC pondérée ({n} modules)', en: 'Weighted CC average ({n} modules)' },
    'في انتظار نقاط الامتحانات لحساب المعدل النهائي': {
      fr: 'En attente des notes d’examen pour la moyenne finale',
      en: 'Waiting for exam grades to compute final average'
    },
    'معدل المقياس: {v}': { fr: 'Moyenne module : {v}', en: 'Module avg: {v}' },
    'ناجح مسبقاً ✓': { fr: 'Déjà validé ✓', en: 'Already passing ✓' },
    'صعب بلوغ 10 (>20)': { fr: 'Difficile d’atteindre 10 (>20)', en: 'Cannot reach 10 (>20)' },
    'تحتاج {v} في الامتحان': { fr: 'Besoin de {v} à l’examen', en: 'Need {v} on exam' },
    'لا توجد نقاط متوفرة حالياً': { fr: 'Aucune note disponible pour le moment', en: 'No grades available yet' },
    'معامل {c}': { fr: 'Coef. {c}', en: 'Coef {c}' },
    'طعن مقبول': { fr: 'Recours accepté', en: 'Appeal accepted' },
    'قيد المراجعة': { fr: 'En cours', en: 'Under review' },
    'طعن': { fr: 'Recours', en: 'Appeal' },

    // Bilans & Debts
    'ناجح': { fr: 'Admis', en: 'Passed' },
    'راسب': { fr: 'Ajourné', en: 'Failed' },
    'الكشف السنوي': { fr: 'Bilan annuel', en: 'Annual transcript' },
    'الرصيد: {c}': { fr: 'Crédits : {c}', en: 'Credits: {c}' },
    'السداسي': { fr: 'Semestre', en: 'Semester' },
    'الرصيد المكتسب: {c}': { fr: 'Crédits acquis : {c}', en: 'Credits earned: {c}' },
    'لا يوجد كشف نقاط رسمي منشور بعد': { fr: 'Aucun relevé officiel publié pour le moment', en: 'No official transcript published yet' },
    'أرشيف السنوات السابقة والمعدل التراكمي ({n})': {
      fr: 'Archives des années & moyenne cumulée ({n})',
      en: 'Past years archive & cumulative GPA ({n})'
    },
    'جلب أرشيف السنوات الجامعية السابقة': {
      fr: 'Charger les archives des années précédentes',
      en: 'Load previous academic years archive'
    },
    'الديون الأكاديمية': { fr: 'Dettes pédagogiques', en: 'Academic debts' },
    'لا توجد ديون': { fr: 'Aucune dette', en: 'No debts' },

    // Year Archive
    'أرشيف السنوات الجامعية': { fr: 'Archives des années universitaires', en: 'Academic Years Archive' },
    'لا توجد سنوات مسجّلة سابقة متاحة حالياً': { fr: 'Aucune année antérieure disponible', en: 'No previous registered years available' },
    'المعدل التراكمي للطور (ترتيب الماستر)': { fr: 'Moyenne cumulée du cycle (classement Master)', en: 'Cumulative Cycle GPA (Master ranking)' },
    'محسوب من {n} سنوات محمّلة ({years})': { fr: 'Calculée sur {n} années chargées ({years})', en: 'Calculated from {n} loaded years ({years})' },
    'حمّل بقية السنوات لحساب المعدل التراكمي تلقائياً': {
      fr: 'Chargez les autres années pour calculer la moyenne cumulée',
      en: 'Load remaining years to compute cumulative GPA'
    },
    'يتطلب سنتين بمعدل سنوي منشور على الأقل': {
      fr: 'Nécessite au moins 2 années avec bilan annuel',
      en: 'Requires at least 2 years with published annual GPA'
    },
    'جاري التحميل...': { fr: 'Chargement...', en: 'Loading...' },
    'جلب كل السنوات ({n} متبقية) وحساب التراكمي': {
      fr: 'Charger tout ({n} restantes) et calculer',
      en: 'Load all ({n} remaining) & compute'
    },
    'سنة #{id}': { fr: 'Année #{id}', en: 'Year #{id}' },
    'الحالية': { fr: 'Actuelle', en: 'Current' },
    'سابقة': { fr: 'Précédente', en: 'Previous' },
    'جاري جلب بيانات السنة {y}...': { fr: 'Chargement de l’année {y}...', en: 'Loading year {y}...' },
    'اضغط على السنة لتحميل الكشوف والنقاط': { fr: 'Sélectionnez une année pour voir ses relevés', en: 'Tap a year to load its transcripts and grades' },
    'لا توجد نقاط مفصلة محفوظة لهذه السنة في الخادم': {
      fr: 'Aucune note détaillée disponible pour cette année',
      en: 'No detailed grades stored for this year'
    },
    'لا يوجد كشف منشور لهذه السنة': { fr: 'Aucun relevé publié pour cette année', en: 'No transcript published for this year' },
    '{n} سنوات': { fr: '{n} années', en: '{n} years' },
    'الكشوف والمعدلات': { fr: 'Relevés & moyennes', en: 'Transcripts' },
    'النقاط المفصّلة': { fr: 'Notes détaillées', en: 'Detailed grades' },
    'جاري جلب قائمة السنوات الجامعية...': { fr: 'Chargement de la liste des années...', en: 'Fetching academic years...' },
    'تعذّر جلب السنوات السابقة': { fr: 'Impossible de charger les années précédentes', en: 'Could not load previous years' },
    'تعذّر تحميل بيانات السنة': { fr: 'Impossible de charger cette année', en: 'Could not load year data' },
    'تم تحميل معدلات السنوات السابقة': { fr: 'Moyennes des années précédentes chargées', en: 'Previous years GPAs loaded' },
    'تعذّر تحميل بعض السنوات': { fr: 'Impossible de charger certaines années', en: 'Could not load some years' },

    // Timetable & Lockscreen export
    'خطر إقصاء': { fr: 'Risque exclusion', en: 'Exclusion risk' },
    'غياب {n}/3': { fr: 'Abs {n}/3', en: 'Abs {n}/3' },
    'لا توجد حصص يوم {day}': { fr: 'Aucun cours le {day}', en: 'No classes on {day}' },
    'روزنامة الامتحانات غير منشورة بعد': { fr: 'Calendrier des examens pas encore publié', en: 'Exam schedule not published yet' },
    'تعذّر إنشاء الصورة': { fr: 'Impossible de créer l’image', en: 'Failed to generate image' },
    'جدول الحصص الأسبوعي': { fr: 'Emploi du temps hebdomadaire', en: 'Weekly Timetable' },
    'لا توجد حصص مسجلة بعد': { fr: 'Aucun cours enregistré', en: 'No classes added yet' },
    'صورة شاشة القفل': { fr: 'Image écran de verrouillage', en: 'Lockscreen Image' },
    'حفظ أو مشاركة': { fr: 'Enregistrer ou partager', en: 'Save or share' },
    'جدول الحصص الأسبوعي — Progress Plus': { fr: 'Emploi du temps — Progress Plus', en: 'Weekly Timetable — Progress Plus' },
    'جدول الحصص لشاشة القفل': { fr: 'Emploi du temps pour écran de verrouillage', en: 'Lockscreen timetable wallpaper' },
    'حفظ أو مشاركة جدول الحصص': { fr: 'Enregistrer ou partager l’emploi du temps', en: 'Save or share timetable' },
    'تم تجهيز الصورة للمشاركة أو الحفظ': { fr: 'Image prête à partager ou enregistrer', en: 'Image ready to share or save' },
    'تم حفظ الصورة في مجلد المستندات (Progress-Plus)': {
      fr: 'Image enregistrée dans Documents (Progress-Plus)',
      en: 'Image saved to Documents (Progress-Plus)'
    },
    'تمت مشاركة الصورة بنجاح': { fr: 'Image partagée avec succès', en: 'Image shared successfully' },
    'تم حفظ جدول الحصص كصورة لشاشة القفل': { fr: 'Emploi du temps enregistré en image', en: 'Timetable saved as lockscreen image' },

    // Status tab: Groups, Residence, Quitus, Admin
    'إقامة جامعية #{id}': { fr: 'Résidence universitaire #{id}', en: 'University residence #{id}' },
    'طلب إيواء جامعي': { fr: 'Demande d’hébergement', en: 'Housing request' },
    'مقبول': { fr: 'Accepté', en: 'Accepted' },
    'قيد الدراسة': { fr: 'En cours d’étude', en: 'Pending review' },
    'مقيم': { fr: 'Résident', en: 'Resident' },
    'مسجّل': { fr: 'Inscrit', en: 'Registered' },
    'ولاية {w}': { fr: 'Wilaya {w}', en: '{w} Wilaya' },
    'جناح {p}': { fr: 'Pavillon {p}', en: 'Block {p}' },
    'غرفة {r}': { fr: 'Chambre {r}', en: 'Room {r}' },
    'الأفواج والفروع': { fr: 'Groupes & sections', en: 'Groups & sections' },
    'فوج': { fr: 'Groupe', en: 'Group' },
    'غير متوفر حالياً': { fr: 'Indisponible actuellement', en: 'Not available right now' },
    'الإيواء والإقامة الجامعية': { fr: 'Hébergement & résidence', en: 'University Housing' },
    'غير مقيم': { fr: 'Externe', en: 'Non-resident' },
    'لا توجد طلبات إيواء مسجّلة في حسابك (طالب خارجي)': {
      fr: 'Aucune demande d’hébergement enregistrée (étudiant externe)',
      en: 'No housing requests on your account (off-campus student)'
    },
    'القسم': { fr: 'Département', en: 'Department' },
    'مكتبة الكلية': { fr: 'Bibliothèque faculté', en: 'Faculty library' },
    'المكتبة المركزية': { fr: 'Bibliothèque centrale', en: 'Central library' },
    'الإقامة الجامعية': { fr: 'Résidence universitaire', en: 'University residence' },
    'تبرئة الذمة (Quitus)': { fr: 'Quitus', en: 'Clearance (Quitus)' },
    'محدّث': { fr: 'À jour', en: 'Updated' },
    'مُبرّأ': { fr: 'Quitus OK', en: 'Cleared' },
    'قيد التسوية': { fr: 'En attente', en: 'Pending' },
    'لا توجد بيانات تبرئة ذمة': { fr: 'Aucune donnée de quitus', en: 'No clearance data available' },
    'السجل الإداري': { fr: 'Dossier administratif', en: 'Administrative record' },
    '{n} سجل': { fr: '{n} entrée(s)', en: '{n} record(s)' },
    'سجل نظيف': { fr: 'Dossier propre', en: 'Clean record' },
    'غياب • {m}': { fr: 'Absence • {m}', en: 'Absence • {m}' },
    'إقصاء • {m}': { fr: 'Exclusion • {m}', en: 'Exclusion • {m}' },
    'مقصى': { fr: 'Exclu', en: 'Excluded' },
    'عطلة أكاديمية': { fr: 'Congé académique', en: 'Academic leave' },

    // GPA / Retake simulator
    'ناجح في السداسي بدون استدراك': { fr: 'Semestre validé sans rattrapage', en: 'Semester passed without retakes' },
    'معدل الاستدراك المطلوب للنجاح ({n} مقياس)': {
      fr: 'Moyenne de rattrapage requise ({n} modules)',
      en: 'Retake avg needed to pass ({n} modules)'
    },
    'تحتاج {pts} نقطة معامَل لبلوغ 10.00': {
      fr: 'Il vous manque {pts} pts pondérés pour atteindre 10,00',
      en: 'You need {pts} weighted points to reach 10.00'
    },
    'إضافة مقياس': { fr: 'Ajouter un module', en: 'Add module' },

    // Custom Exam Schedule, Official Sync & Home Countdown
    'إضافة حصة': { fr: 'Ajouter cours', en: 'Add class' },
    'إضافة امتحان': { fr: 'Ajouter examen', en: 'Add exam' },
    'جلب الرسمي': { fr: 'Sync. officiel', en: 'Fetch official' },
    'تصدير': { fr: 'Exporter', en: 'Export' },
    'رسمي': { fr: 'Officiel', en: 'Official' },
    'مخصّص': { fr: 'Perso', en: 'Custom' },
    'حذف الحصة': { fr: 'Supprimer le cours', en: 'Delete class' },
    'حذف الامتحان': { fr: 'Supprimer l’examen', en: 'Delete exam' },
    'تم حذف الامتحان': { fr: 'Examen supprimé', en: 'Exam deleted' },
    'حفظ الامتحان': { fr: 'Enregistrer l’examen', en: 'Save exam' },
    'التاريخ': { fr: 'Date', en: 'Date' },
    'التوقيت': { fr: 'Heure', en: 'Time' },
    'القاعة / المدرج (اختياري)': { fr: 'Salle / Amphi (optionnel)', en: 'Room / Hall (optional)' },
    'تمت إضافة الامتحان وتفعيل التذكير اليومي': {
      fr: 'Examen ajouté et rappel quotidien activé',
      en: 'Exam added & daily reminder enabled'
    },
    'جاري جلب الرزنامة الرسمية من خادم PROGRES...': {
      fr: 'Récupération du calendrier officiel depuis PROGRES...',
      en: 'Fetching official schedule from PROGRES...'
    },
    'يرجى تسجيل الدخول أولاً': { fr: 'Veuillez d’abord vous connecter', en: 'Please sign in first' },
    'تعذّر تحديد التسجيل البيداغوجي الحالي': {
      fr: 'Impossible de détecter l’inscription actuelle',
      en: 'Could not detect current academic enrollment'
    },
    'تم جلب {n} امتحان رسمي من الخادم': {
      fr: '{n} examen(s) officiel(s) importé(s)',
      en: 'Fetched {n} official exam(s) from server'
    },
    'الجامعة لم تنشر رزنامة الامتحانات الرسمية بعد — يمكنك إضافتها يدوياً': {
      fr: 'Calendrier officiel non encore publié — vous pouvez les ajouter manuellement',
      en: 'Official exam schedule not published yet — you can add them manually'
    },
    'تم جلب {n} حصة رسمية من الخادم': {
      fr: '{n} cours officiel(s) importé(s)',
      en: 'Fetched {n} official class(es) from server'
    },
    'الجامعة لم تنشر جدول الحصص الرسمي بعد — يمكنك إضافته يدوياً': {
      fr: 'Emploi du temps officiel non encore publié — vous pouvez l’ajouter manuellement',
      en: 'Official class timetable not published yet — you can add classes manually'
    },
    'تعذّر جلب الرزنامة الرسمية من الخادم': {
      fr: 'Impossible de récupérer le calendrier officiel',
      en: 'Failed to fetch official schedule from server'
    },
    'لا توجد امتحانات مسجلة بعد — أنشئ جدولك أو اجلب الرزنامة الرسمية': {
      fr: 'Aucun examen enregistré — créez votre planning ou synchronisez l’officiel',
      en: 'No exams yet — build your own schedule or fetch the official one'
    },
    'لا توجد امتحانات مسجلة بعد': { fr: 'Aucun examen enregistré', en: 'No exams recorded yet' },
    'جدول الامتحانات': { fr: 'Calendrier des examens', en: 'Exam Schedule' },
    'صورة جدول الامتحانات': { fr: 'Image du calendrier d’examens', en: 'Exam Schedule Image' },
    'أقرب امتحان': { fr: 'Prochain examen', en: 'Next Exam' },
    'أقرب امتحان قادم': { fr: 'Prochain examen à venir', en: 'Next upcoming exam' },
    'أقرب امتحان وتحفيز اليوم': { fr: 'Prochain examen et motivation', en: 'Next exam & daily motivation' },
    '{n} متبقٍ': { fr: '{n} restant(s)', en: '{n} left' },
    '{n} امتحان متبقٍ': { fr: '{n} examen(s) restant(s)', en: '{n} exam(s) remaining' },
    'منتهٍ': { fr: 'Passé', en: 'Done' },
    'غداً': { fr: 'Demain', en: 'Tomorrow' },
    'بعد {d} أيام': { fr: 'Dans {d} j', en: 'In {d} days' },
    'بعد {d} يوم': { fr: 'Dans {d} j', en: 'In {d} days' },
    '{d} ي': { fr: 'J-{d}', en: '{d}d' },
    'يوم واحد': { fr: '1 jour', en: '1 day' },
    'أيام متبقية': { fr: 'jours restants', en: 'days left' },
    'يوماً متبقياً': { fr: 'jours restants', en: 'days left' },
    'بالتوفيق!': { fr: 'Bon courage !', en: 'Good luck!' },
    'العدّاد اليومي للامتحانات': { fr: 'Compte à rebours des examens', en: 'Daily Exam Countdown' },
    'أضف امتحاناتك أو اجلب الرزنامة الرسمية ليصلك تذكير وتحفيز يومي': {
      fr: 'Ajoutez vos examens ou importez le planning officiel pour un rappel quotidien',
      en: 'Add your exams or fetch the official schedule for daily reminders & quotes'
    },
    'رزنامة الامتحانات': { fr: 'Examens', en: 'Exam Schedule' },
    'امتحان اليوم: {name}': { fr: 'Examen aujourd’hui : {name}', en: 'Exam today: {name}' },
    'بقي يوم واحد على امتحان {name}': { fr: 'Plus qu’un jour avant {name}', en: '1 day left until {name}' },
    'بقي {d} يوم على امتحان {name}': { fr: 'J-{d} avant l’examen : {name}', en: '{d} days left until {name}' },

    // Home Agenda Meals & Academic Pulse
    'حجوزات الإطعام ({day})': { fr: 'Repas réservés ({day})', en: 'Booked Meals ({day})' },
    'حجوزات الإطعام': { fr: 'Restauration universitaire', en: 'Campus Meals' },
    'الحجز التلقائي مفعّل — جاهز للتجديد': {
      fr: 'Réservation auto activée — prête à renouveler',
      en: 'Auto-booking enabled — ready to renew'
    },
    'لا توجد وجبات محجوزة لليوم أو الغد': {
      fr: 'Aucun repas réservé pour aujourd’hui ou demain',
      en: 'No meals booked for today or tomorrow'
    },
    'حجز': { fr: 'Réserver', en: 'Book' },
    'المسار الأكاديمي': { fr: 'Parcours académique', en: 'Academic Pulse' },
    'آخر معدل رسمي': { fr: 'Dernière moyenne', en: 'Latest Official GPA' },
    'المعدل المتوقع': { fr: 'Moyenne estimée', en: 'Projected GPA' },
    'مسار ناجح': { fr: 'Parcours validé', en: 'On track' },
    'يحتاج تعزيزاً': { fr: 'À renforcer', en: 'Needs boost' },
    'افتح الكشف للتفاصيل': { fr: 'Ouvrir le relevé', en: 'Open transcript' },
    'النقاط المنشورة': { fr: 'Notes publiées', en: 'Published Grades' },
    '{ex} امتحان • {cc} مراقبة': { fr: '{ex} exam • {cc} CC', en: '{ex} exam • {cc} CC' },

    // Daily Motivational Study Quotes
    'قليلٌ دائم خيرٌ من كثيرٍ منقطع — ابدأ بمراجعة فصل واحد اليوم.': {
      fr: 'Un peu chaque jour vaut mieux que beaucoup en une fois — révisez un chapitre aujourd’hui.',
      en: 'Small consistent effort beats cramming — review one chapter today.'
    },
    'ساعة مركّزة اليوم توفّر عليك ساعات من التوتر ليلة الامتحان.': {
      fr: 'Une heure concentrée aujourd’hui évite des heures de stress la veille.',
      en: 'One focused hour today saves hours of stress the night before.'
    },
    'كل صفحة تلخّصها الآن تقرّبك خطوة ثابتة من النجاح.': {
      fr: 'Chaque page résumée maintenant vous rapproche solidement de la réussite.',
      en: 'Every page you summarize now brings you one steady step closer to success.'
    },
    'لا تنتظر الحماس لتبدأ؛ ابدأ أول 15 دقيقة وسيأتيك التركيز.': {
      fr: 'N’attendez pas la motivation : commencez 15 minutes et la concentration suivra.',
      en: 'Don’t wait for motivation — start for 15 minutes and focus will follow.'
    },
    'نظّم وقتك، راجع التمارين المهمة، وثق بأن جهدك لن يضيع.': {
      fr: 'Organisez votre temps, revoyez les exercices clés et faites confiance à vos efforts.',
      en: 'Organize your time, review key exercises, and trust that your effort pays off.'
    },
    'التكرار المتباعد وحلّ المواضيع السابقة هما أسرع طريق للتمكّن.': {
      fr: 'La répétition espacée et les annales sont le chemin le plus rapide vers la maîtrise.',
      en: 'Spaced repetition and past papers are the fastest path to mastery.'
    },
    'قسّم المقياس الصعب إلى أجزاء صغيرة وأنجز جزءاً واحداً كل مرة.': {
      fr: 'Découpez le module difficile en petites étapes et avancez une par une.',
      en: 'Break tough subjects into small parts and finish one piece at a time.'
    },
    'راحة قصيرة بعد كل 45 دقيقة دراسة تضاعف قدرتك على الاستيعاب.': {
      fr: 'Une courte pause toutes les 45 minutes double votre capacité de mémorisation.',
      en: 'A short break after every 45 minutes of study doubles your retention.'
    },
    'اكتب ملخصك بيدك؛ ما تكتبه وتفهمه يبقى راسخاً يوم الامتحان.': {
      fr: 'Écrivez vos fiches à la main : ce que vous comprenez et notez reste gravé.',
      en: 'Write your own notes — what you understand and write sticks on exam day.'
    },
    'التفوّق ليس ضربة حظ، بل عادة يومية هادئة ومنظّمة.': {
      fr: 'L’excellence n’est pas un coup de chance, mais une habitude calme et régulière.',
      en: 'Excellence isn’t luck — it’s a calm, structured daily habit.'
    },
    'ابدأ بأصعب محور وأنت في قمة نشاطك، واترك المراجعة الخفيفة للمساء.': {
      fr: 'Attaquez le chapitre le plus dur à pleine énergie et gardez le léger pour le soir.',
      en: 'Tackle the hardest topic at peak energy and save light review for the evening.'
    },
    'أغلق المشتّتات لنصف ساعة فقط، وستُدهش من حجم ما تنجزه.': {
      fr: 'Coupez les distractions pendant 30 minutes : vous serez surpris du résultat.',
      en: 'Silence distractions for just 30 minutes and you’ll be amazed at your progress.'
    },
    'أنت أقرب مما تظن — كل جهد صادق اليوم يظهر أثره في كشف النقاط.': {
      fr: 'Vous êtes plus proche que vous ne le pensez — chaque effort se verra sur votre relevé.',
      en: 'You’re closer than you think — every honest hour shows up on your transcript.'
    },
    'لا تقارن بدايتك بنهاية غيرك؛ ركّز على تقدّمك اليوم مقارنة بالأمس.': {
      fr: 'Ne comparez pas votre début à la fin des autres : concentrez-vous sur votre progrès.',
      en: 'Don’t compare your start to someone else’s finish — beat yesterday’s version of you.'
    },

    // System Theme, Multi-Color Accents & Telegram Support
    'النظام': { fr: 'Système', en: 'System' },
    'يتبع نظام الجهاز': { fr: 'Suit l’appareil', en: 'Follows device' },
    'لون التطبيق': { fr: 'Couleur de l’app', en: 'App Color' },
    'أخضر زمردي': { fr: 'Émeraude', en: 'Emerald' },
    'تركواز': { fr: 'Turquoise', en: 'Teal' },
    'أزرق سماوي': { fr: 'Bleu océan', en: 'Ocean Sky' },
    'نيلي': { fr: 'Indigo', en: 'Indigo' },
    'بنفسجي': { fr: 'Violet', en: 'Violet' },
    'وردي قرمزي': { fr: 'Rose carmin', en: 'Crimson Rose' },
    'عنبري': { fr: 'Ambre', en: 'Amber' },
    'رمادي فحمي': { fr: 'Ardoise', en: 'Graphite Slate' },
    'عبر قناتنا على تلجرام': { fr: 'Via notre chaîne Telegram', en: 'Via our Telegram channel' },
    'نسخ رابط قناة تلجرام': { fr: 'Copier le lien Telegram', en: 'Copy Telegram channel link' },
    'نسخ الرابط': { fr: 'Copier le lien', en: 'Copy link' },
    'تم نسخ رابط قناة تلجرام': { fr: 'Lien de la chaîne Telegram copié', en: 'Telegram channel link copied' },
    'تفعيل المنبّهات الدقيقة للتنبيهات': { fr: 'Activer les alarmes exactes', en: 'Enable exact alarms for alerts' },
    'تفعيل': { fr: 'Activer', en: 'Enable' }
  });
})(typeof window !== 'undefined' ? window : globalThis);
