/* i18n dictionary: Home, Meals, and Transport views */
(function (global) {
  'use strict';
  if (!global.I18n) return;

  global.I18n.register({
    // Home greetings & countdowns
    'صباح الخير!': { fr: 'Bonjour !', en: 'Good morning!' },
    'مساء الخير!': { fr: 'Bon après-midi !', en: 'Good afternoon!' },
    'طاب مساؤك!': { fr: 'Bonsoir !', en: 'Good evening!' },
    'جارية الآن': { fr: 'En cours', en: 'Live now' },
    'الآن': { fr: 'Maintenant', en: 'Now' },
    'بعد {m} د': { fr: 'Dans {m} min', en: 'In {m}m' },
    'بعد {h} سا {m} د': { fr: 'Dans {h}h {m}m', en: 'In {h}h {m}m' },
    'بعد {h} سا': { fr: 'Dans {h} h', en: 'In {h}h' },
    'حساب الطالب': { fr: 'Compte étudiant', en: 'Student account' },
    'متابعة النقاط والمعدل': { fr: 'Suivi des notes & moyenne', en: 'Grades & GPA overview' },
    'يومك الدراسي جاهز': { fr: 'Votre journée est prête', en: 'Your study day is ready' },
    '{n} نقطة منشورة في PROGRES حالياً': { fr: '{n} notes publiées sur PROGRES', en: '{n} grades published on PROGRES' },
    'لا توجد حصص مجدولة اليوم — يوم مثالي للمراجعة': {
      fr: 'Aucun cours prévu aujourd’hui — idéal pour réviser',
      en: 'No classes today — a great day to review'
    },
    'عرض النقاط': { fr: 'Voir les notes', en: 'View grades' },
    'إضافة حصص': { fr: 'Ajouter des cours', en: 'Add classes' },
    'أنهيت حصص اليوم!': { fr: 'Cours du jour terminés !', en: 'Done for today!' },
    'تركيز اليوم الدراسي': { fr: 'Programme de la journée', en: 'Daily study focus' },
    'الحصة جارية الآن • أتممت {done} من {total} حصص': {
      fr: 'Cours en cours • {done}/{total} terminés',
      en: 'Class in progress • {done} of {total} done'
    },
    'أتممت {done} من {total} حصص اليوم': { fr: '{done} sur {total} cours terminés', en: 'Completed {done} of {total} classes' },
    'عرض التوقيت': { fr: 'Voir l’emploi', en: 'View schedule' },
    'جدول الحصص': { fr: 'Emploi du temps', en: 'Timetable' },
    'اضغط لإضافة حصصك الأسبوعية': { fr: 'Appuyez pour ajouter vos cours', en: 'Tap to add your weekly classes' },
    'أول رحلة غداً': { fr: 'Premier départ demain', en: 'First bus tomorrow' },
    'الانطلاق الآن': { fr: 'Départ maintenant', en: 'Departing now' },
    'متبقي {m} د': { fr: 'Dans {m} min', en: '{m} min left' },
    'النقل الجامعي': { fr: 'Transport universitaire', en: 'Campus transport' },
    'احفظ خطك المفضل لمتابعة الأوقات': { fr: 'Ajoutez votre ligne en favori pour suivre les horaires', en: 'Save a bus line to track departures' },
    'تصفح': { fr: 'Voir', en: 'Browse' },
    'تقديري': { fr: 'Estimée', en: 'Projected' },
    'معدل CC': { fr: 'Moy. CC', en: 'CC avg' },
    'المعدل ({lbl})': { fr: 'Moyenne ({lbl})', en: 'GPA ({lbl})' },
    'المعدل العام': { fr: 'Moyenne générale', en: 'Overall GPA' },
    'بانتظار النقاط': { fr: 'En attente des notes', en: 'Waiting for grades' },
    'في مسار النجاح': { fr: 'Sur la voie de la réussite', en: 'On track to pass' },
    'يحتاج استدراك': { fr: 'Rattrapage nécessaire', en: 'Needs improvement' },
    'حجز الوجبات': { fr: 'Réservation repas', en: 'Meal bookings' },
    'حجز تلقائي مفعّل': { fr: 'Auto-réservation active', en: 'Auto-booking active' },
    'المحاكي': { fr: 'Simulateur', en: 'Simulator' },
    'المنحة': { fr: 'Bourse', en: 'Grant' },

    // Meals view
    'جاري تحميل المطاعم...': { fr: 'Chargement des restaurants...', en: 'Loading restaurants...' },
    'اضغط زر التحديث لجلب المطاعم': { fr: 'Appuyez sur actualiser pour charger les restaurants', en: 'Tap refresh to load restaurants' },
    'جاري تحديث قائمة المطاعم المتاحة...': { fr: 'Actualisation de la liste des restaurants...', en: 'Refreshing available restaurants...' },
    'لم يتم تحميل المطاعم بعد — اضغط زر التحديث أعلاه': {
      fr: 'Restaurants non chargés — appuyez sur actualiser ci-dessus',
      en: 'Restaurants not loaded yet — tap refresh above'
    },
    'اختر وجبة واحدة على الأقل للمتابعة': { fr: 'Sélectionnez au moins un repas pour continuer', en: 'Pick at least one meal to continue' },
    'المطعم': { fr: 'Restaurant', en: 'Restaurant' },
    'تخصيص لكل وجبة': { fr: 'Par repas', en: 'Per meal' },
    'مطعم كل وجبة': { fr: 'Restaurant par repas', en: 'Restaurant per meal' },
    'مطعم موحّد': { fr: 'Même restaurant', en: 'Same restaurant' },
    'تأكيد الحجز ({n} وجبة)': { fr: 'Confirmer ({n} repas)', en: 'Confirm ({n} meal)' },
    'تأكيد الحجز ({n} وجبتين)': { fr: 'Confirmer ({n} repas)', en: 'Confirm ({n} meals)' },
    'تأكيد الحجز ({n} وجبات)': { fr: 'Confirmer ({n} repas)', en: 'Confirm ({n} meals)' },
    'موعد حجزك:': { fr: 'Votre créneau :', en: 'Your booking time:' },
    '• تنبيه منع التبذير قبل 15 د': { fr: '• Rappel anti-gaspillage 15 min avant', en: '• Anti-waste reminder 15m before' },
    'يوم': { fr: '1 jour', en: '1 day' },
    'يومان': { fr: '2 jours', en: '2 days' },
    '3 أيام': { fr: '3 jours', en: '3 days' },
    'اليوم الأخير': { fr: 'Dernier jour', en: 'Last day' },
    'قبل يوم': { fr: '1 j avant', en: '1d before' },
    'قبل يومين': { fr: '2 j avant', en: '2d before' },
    'لا توجد وجبات مفعّلة يوم {day}': { fr: 'Aucun repas activé le {day}', en: 'No meals enabled for {day}' },
    'مطعم يوم {day}': { fr: 'Restaurant du {day}', en: '{day} restaurant' },
    'مطاعم يوم {day}': { fr: 'Restaurants du {day}', en: '{day} restaurants' },
    'لا توجد حجوزات قادمة حالياً': { fr: 'Aucune réservation à venir', en: 'No upcoming reservations' },
    'وجبة': { fr: 'Repas', en: 'Meal' },
    'عرض التذكرة': { fr: 'Afficher le ticket', en: 'Show ticket' },
    'يرجى تسجيل الدخول': { fr: 'Veuillez vous connecter', en: 'Please sign in' },
    'تم تحديث المطاعم للتو، انتظر بضع ثوانٍ': { fr: 'Restaurants déjà actualisés — patientez un instant', en: 'Restaurants just updated — wait a few seconds' },
    'تعذّر تحديد ولاية التسجيل لجلب المطاعم': { fr: 'Impossible d’identifier votre wilaya pour les restaurants', en: 'Could not detect your wilaya to load restaurants' },
    'لم ترجع خدمة ONOU مطاعم متاحة حالياً لولايتك': { fr: 'L’ONOU n’a renvoyé aucun restaurant pour votre wilaya', en: 'ONOU returned no restaurants for your wilaya' },
    'تعذّر جلب قائمة المطاعم من خادم ONOU': { fr: 'Impossible de charger les restaurants depuis ONOU', en: 'Failed to load restaurants from ONOU' },
    'تم تحديث الإطعام ({n} مطعم)': { fr: 'Restauration mise à jour ({n} restaurants)', en: 'Meals updated ({n} restaurants)' },
    'لا توجد مطاعم متاحة للحجز حالياً': { fr: 'Aucun restaurant disponible pour réserver', en: 'No restaurants available right now' },
    'جميع الوجبات لليوم القادم محجوزة مسبقاً': { fr: 'Tous les repas pour demain sont déjà réservés', en: 'All meals for tomorrow are already booked' },
    'جميع الوجبات لليومين القادمين محجوزة مسبقاً': { fr: 'Tous les repas des 2 prochains jours sont déjà réservés', en: 'All meals for the next 2 days are already booked' },
    'جميع الوجبات للأيام الـ 3 القادمة محجوزة مسبقاً': { fr: 'Tous les repas des 3 prochains jours sont déjà réservés', en: 'All meals for the next 3 days are already booked' },
    'حجز الوجبات التلقائي': { fr: 'Auto-réservation repas', en: 'Auto meal booking' },
    'تم حجز {n} وجبة بنجاح': { fr: '{n} repas réservé(s) avec succès', en: '{n} meal(s) booked successfully' },
    'تم حجز {n} وجبة': { fr: '{n} repas réservé(s)', en: '{n} meal(s) booked' },
    'تم حجز {n} وجبة • تعذّر: {meals}': { fr: '{n} repas réservé(s) • Échec : {meals}', en: '{n} meal(s) booked • Failed: {meals}' },
    'الوجبات المختارة محجوزة مسبقاً': { fr: 'Les repas sélectionnés sont déjà réservés', en: 'Selected meals are already booked' },
    'الأيام': { fr: 'Jours', en: 'Days' },
    'الوجبات': { fr: 'Repas', en: 'Meals' },
    'إعدادات متقدمة': { fr: 'Options avancées', en: 'Advanced options' },
    'تفعيل الحجز التلقائي': { fr: 'Activer la réservation automatique', en: 'Enable automatic meal booking' },
    'تنبيه: الفطور والعشاء متاحان فقط لطلبة الإقامة الجامعية': {
      fr: 'Note : le petit-déjeuner et le dîner sont réservés aux étudiants résidents (RU)',
      en: 'Note: breakfast and dinner are available for residence (RU) students only'
    },
    'سيُحجز الفطور والعشاء تلقائياً في مطعم الإقامة: {name}': {
      fr: 'Petit-déjeuner & dîner seront réservés au resto RU : {name}',
      en: 'Breakfast & dinner will auto-use your residence restaurant: {name}'
    },
    'تنبيه منع التبذير القادم: {day} {time}': {
      fr: 'Prochain rappel anti-gaspillage : {day} à {time}',
      en: 'Next anti-waste alert: {day} at {time}'
    },
    'تنبيه منع التبذير قبل 15 د ({time})': {
      fr: 'Rappel anti-gaspillage 15 min avant ({time})',
      en: 'Anti-waste alert 15m before ({time})'
    },
    'موعد الحجز التلقائي:': { fr: 'Heure de réservation auto :', en: 'Auto-booking time:' },
    'تجربة التنبيه': { fr: 'Tester', en: 'Test alert' },
    'تجربة تنبيه منع التبذير — Progress Plus': {
      fr: 'Test rappel anti-gaspillage — Progress Plus',
      en: 'Anti-Waste Alert Test — Progress Plus'
    },
    'ممتاز! التنبيهات تعمل بنجاح — سيصلك التذكير تلقائياً الساعة {warn} قبل الحجز ({book})': {
      fr: 'Parfait ! Les alertes fonctionnent — rappel automatique à {warn} avant la réservation ({book})',
      en: 'Great! Alerts work — automatic reminder at {warn} before booking ({book})'
    },
    'سيصلك تنبيه منع التبذير التجريبي خلال {s} ثوانٍ (حتى لو أغلقت الشاشة)': {
      fr: 'Le rappel test arrivera dans {s} s (même écran verrouillé)',
      en: 'Test anti-waste alert will arrive in {s}s (even with screen locked)'
    },
    'تم إرسال تنبيه منع التبذير التجريبي': {
      fr: 'Rappel anti-gaspillage test envoyé',
      en: 'Test anti-waste alert sent'
    },
    'تعذّر إرسال التنبيه التجريبي — تأكد من إذن الإشعارات': {
      fr: 'Échec du test — vérifiez l’autorisation des notifications',
      en: 'Test failed — check notification permission'
    },
    'إذن الإشعارات مرفوض — فعّله من إعدادات الهاتف ليصلك تنبيه منع التبذير': {
      fr: 'Notifications bloquées — activez-les dans les paramètres pour le rappel anti-gaspillage',
      en: 'Notifications denied — enable them in phone settings for anti-waste alerts'
    },
    'يرجى السماح بالإشعارات من إعدادات الهاتف ليصلك تنبيه منع التبذير': {
      fr: 'Autorisez les notifications dans les paramètres pour recevoir le rappel anti-gaspillage',
      en: 'Please allow notifications in phone settings to receive anti-waste alerts'
    },
    'تعذّر حجز الوجبات': { fr: 'Impossible de réserver les repas', en: 'Could not book meals' },

    // Transport view
    'إزالة من المحفوظة': { fr: 'Retirer des favoris', en: 'Remove from favorites' },
    'حفظ في المفضلة': { fr: 'Ajouter aux favoris', en: 'Save to favorites' },
    'حذف الخط': { fr: 'Supprimer la ligne', en: 'Delete bus line' },
    'جاري جلب خطوط ولاية {w}...': { fr: 'Chargement des lignes ({w})...', en: 'Loading bus lines for {w}...' },
    'اقتراح خطوط ولايتي تلقائياً (ولاية {w})': { fr: 'Suggérer les lignes de ma wilaya ({w})', en: 'Auto-suggest lines for my wilaya ({w})' },
    'جاري البحث وجلب أوقات الانطلاق الرسمية...': { fr: 'Recherche et chargement des horaires officiels...', en: 'Searching and fetching official departure times...' },
    'لا توجد خطوط محفوظة بعد': { fr: 'Aucune ligne enregistrée en favori', en: 'No saved bus lines yet' },
    'ابحث عن خط جامعي أو اضغط على اقتراح خطوط ولايتك أعلاه': {
      fr: 'Recherchez une ligne ou utilisez la suggestion de votre wilaya ci-dessus',
      en: 'Search for a campus bus line or tap auto-suggest above'
    },
    'أوقات الانطلاق غير متوفرة من الخادم — يمكنك إضافة خطك يدوياً بأوقاتك': {
      fr: 'Horaires indisponibles depuis le serveur — ajoutez votre ligne manuellement',
      en: 'Departure times unavailable from server — you can add your line manually'
    },
    'لم يتم العثور على خطوط مطابقة': { fr: 'Aucune ligne correspondante trouvée', en: 'No matching bus lines found' },
    'تعذّر البحث في خطوط النقل': { fr: 'Erreur lors de la recherche des lignes', en: 'Failed to search bus lines' },
    'تم تحميل {n} خط نقل لولاية {w}': { fr: '{n} lignes chargées pour {w}', en: 'Loaded {n} bus lines for {w}' },
    'لم يتم العثور على خطوط مسجّلة باسم {w} — جرّب البحث باسم المحطة': {
      fr: 'Aucune ligne trouvée pour {w} — essayez avec le nom d’un arrêt',
      en: 'No lines found for {w} — try searching by stop name'
    },
    'تعذّر جلب خطوط الولاية': { fr: 'Impossible de charger les lignes de la wilaya', en: 'Failed to load wilaya bus lines' }
  });
})(typeof window !== 'undefined' ? window : globalThis);
