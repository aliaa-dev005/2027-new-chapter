import type {ArabicTone, Gender, Language} from './types';

export function getCopy(
  lang: Language,
  gender: Gender = 'female',
  userName = '',
  arabicTone: ArabicTone = 'eg'
) {
  const isF = gender === 'female';
  const isMsa = arabicTone === 'msa';
  const nameSuffix = userName.trim() ? ` يا ${userName.trim()}` : '';
  const nameSuffixEn = userName.trim() ? `, ${userName.trim()}` : '';

  if (lang === 'ar') {
    return {
      brand: '2027: A New Chapter',
      nav: {
        today: 'الرئيسية',
        habits: 'عاداتي ويومي',
        journal: 'جورنال',
        weekly: 'أسبوعي',
        monthly: 'شهري',
        year: 'سنتي',
        self: isMsa ? 'الذات' : 'ذاتي',
        growth: isMsa ? 'النمو' : 'أتطور',
        squad: isMsa ? 'تحديات الأصدقاء' : 'مع أصحابي',
        study: isMsa ? 'ركن المذاكرة' : 'ركن المذاكرة',
        coacher: 'مدربين',
      },
      customize: 'تخصيص',
      greeting: isMsa
        ? isF
          ? `أهلاً بكِ${nameSuffix}، ليكن يومكِ ملهماً`
          : `أهلاً بك${nameSuffix}، ليكن يومك ملهماً`
        : isF
          ? `أهلاً بيكي${nameSuffix}! يومك حلو ✨`
          : `أهلاً بيك${nameSuffix}! يومك حلو ✨`,
      voicePlaceholder: isMsa
        ? isF
          ? 'عبّري عما يدور في ذهنكِ...'
          : 'عبّر عما يدور في ذهنك...'
        : isF
          ? 'قولي اللي في بالك...'
          : 'قول اللي في بالك...',
      voiceListening: isMsa
        ? isF
          ? 'أستمع إليكِ الآن... تحدثي بهدوء'
          : 'أستمع إليك الآن... تحدث بهدوء'
        : 'بسمعك...',
      voiceProcessing: isMsa
        ? 'أحلل حديثك وأنظمه بعناية...'
        : isF
          ? 'بفهم كلامك وبنظمهولك...'
          : 'بفهم كلامك وبنظمهولك...',
      send: isMsa ? 'إرسال' : isF ? 'ابعتي' : 'ابعت',
      restModeActive: 'وضع الراحة مفعّل اليوم',
      restModeHint: isF
        ? 'أهداف أخف وطاقة ألطف — خدي وقتكِ وارتاحي.'
        : 'أهداف أخف وطاقة ألطف — خد وقتك وارتاح.',
      streakLabel: 'سلسلة الإنجاز',
      days: 'يوم',
      freezesLeft: 'تجميد متبقي',
      useFreeze: 'تجميد اليوم',
      freezeTitle: 'تفعيل تجميد السلسلة',
      freezeSubtitle: isF
        ? 'اكتبي أو سجّلي عذراً بسيطاً عشان نحتفظ بسلسلتكِ، وهنسجله تلقائياً في يومياتكِ.'
        : 'اكتب أو سجّل عذراً بسيطاً عشان نحتفظ بسلسلتك، وهنسجله تلقائياً في يومياتك.',
      freezePlaceholder: isF
        ? 'مثلاً: كان عندي امتحان تقيل أو حسيت بتعب النهاردة...'
        : 'مثلاً: كان عندي امتحان تقيل أو حسيت بتعب النهاردة...',
      activateFreeze: 'تفعيل وحفظ في اليوميات',
      cancel: 'إلغاء',
      save: 'حفظ',
      add: 'إضافة',
      edit: 'تعديل',
      delete: 'حذف',
      close: 'إغلاق',
      water: 'المياه',
      glasses: 'أكواب',
      waterDone: isF ? 'عاش! خلصتي هدف الميه ✨' : 'عاش! خلصت هدف الميه ✨',
      waterTap: isF ? 'دوسي عشان تزودي كوباية 💦' : 'دوس عشان تزود كوباية 💦',
      quran: 'القرآن والورد',
      pages: 'صفحات',
      quranDone: isF ? 'عاش! خلصتي وردك النهاردة ✨' : 'عاش! خلصت وردك النهاردة ✨',
      quranTap: isF ? 'دوسي عشان تسجلي صفحة' : 'دوس عشان تسجل صفحة',
      supplements: 'الأدوية والمكملات',
      supplementsDone: isF ? 'عاش! أخدتي كل أدويتك النهاردة ✨' : 'عاش! أخدت كل أدويتك النهاردة ✨',
      supplementsTap: isF ? 'دوسي على الدواء بعد ما تاخديه' : 'دوس على الدواء بعد ما تاخده',
      addSupplement: 'إضافة دواء / مكمل',
      movement: 'الحركة والخطوات',
      steps: 'خطوة',
      moodPrompt: isF ? 'حاسة بإيه دلوقتي:' : 'حاسس بإيه دلوقتي:',
      customHabits: 'عاداتك الخاصة',
      addHabit: 'عادة جديدة',
      editHabit: 'تعديل العادة',
      goalsTitle: 'أهدافي',
      goalsSubtitle: isF
        ? 'اكتبي أي هدف نفسك فيه وأنا هقسّمهولك لعادات يومية سهلة'
        : 'اكتب أي هدف نفسك فيه وأنا هقسّمهولك لعادات يومية سهلة',
      goalPlaceholder: isF
        ? 'مثلاً: عايزة أتعلم إنجليزي أو أحسّن لياقتي...'
        : 'مثلاً: عايز أتعلم إنجليزي أو أحسّن لياقتي...',
      generateHabitsBtn: 'قسّم الهدف لعادات بالذكاء الاصطناعي ✨',
      generatingHabits: 'بجهّزلك عادات سهلة...',
      agenda: 'جدول اليوم',
      addEvent: 'موعد جديد',
      journal: 'يوميات اليوم',
      noJournalYet: isF
        ? 'لسه مفيش حاجة هنا النهاردة. دوسي المايك وقولي اللي في بالك!'
        : 'لسه مفيش حاجة هنا النهاردة. دوس المايك وقول اللي في بالك!',
      noEventsYet: isF
        ? 'لسه مفيش حاجة هنا النهاردة. يومك هادي ورايق!'
        : 'لسه مفيش حاجة هنا النهاردة. يومك هادي ورايق!',
      cycleTracker: 'تتبع الدورة والطاقة',
      cycleDay: 'اليوم',
      energy: 'الطاقة',
      restModeToggle: 'تفعيل وضع الراحة',
      weeklyOverview: 'نظرة الأسبوع',
      upcomingEvents: 'المواعيد والامتحانات القادمة',
      habitStats: 'نسب الالتزام الأسبوعية',
      monthlyTitle: 'شهري والتقرير الذكي',
      generateReport: 'توليد تقرير الشهر بالذكاء الاصطناعي',
      regenerating: 'بجمع ذكريات الشهر...',
      keyExperiences: 'أبرز التجارب والأحداث',
      skillsLearned: isF ? 'مهارات اتعلمتيها أو طوّرتيها' : 'مهارات اتعلمتها أو طوّرتها',
      overallProgress: 'ملخص التقدم العام',
      excusesNote: 'رسالة لطيفة عن أيام الاستراحة',
      nextTip: 'خطوة جميلة للشهر الجاي',
      yearTitle: 'سنتي في بيكسلز',
      milestones: 'إنجازات ومحطات السنة',
      addMilestone: 'إضافة محطة',
      coacherTitle: 'مدربين',
      coacherSubtitle: isMsa
        ? 'مساحات تدريبية ذكية مخصصة لكل هدف بذاكرة مستمرة'
        : 'مساحات ذكية مخصصة لكل هدف بذاكرة مستمرة',
      studyCorner: 'ركن المذاكرة البصري',
      studyChecklist: 'مهام الجلسة',
      flightMode: 'وضع الطيران',
      iceMode: 'فليب كلوك',
      spaceMode: 'فليب كلوك',
      startSession: 'يلا نبدأ',
      pauseSession: 'وقّف شوية',
      resetSession: 'من الأول',
      completeNow: 'خلصت! هات المكافأة',
      passportStamps: 'جواز سفر المذاكرة',
      nutritionLog: 'متتبع السعرات اليومي',
      calories: 'سعرة',
      protein: 'بروتين',
      carbs: 'كارب',
      fat: 'دهون',
      newCoach: 'إنشاء مدرب مخصص',
      coachPlaceholder: isMsa
        ? isF
          ? 'اسألي أو شاركي مدربكِ...'
          : 'اسأل أو شارك مدربك...'
        : isF
          ? 'اسألي أو احكي للمدرب...'
          : 'اسأل أو احكي للمدرب...',
      settingsTitle: 'عالمك وإعداداتك',
      profileLabel: 'الملف الشخصي والضمائر',
      themesLabel: 'اختار عالم الألوان',
      wallpapersLabel: 'خلفيات جمالية عالية الدقة',
      uploadWallpaper: 'رفع صورة خلفية خاصة',
      languageLabel: 'اللغة والاتجاه',
      remindersLabel: 'تنبيهات مصرية لطيفة',
      testNotification: 'جرّب إشعار',
      syncLabel: 'النسخ الاحتياطي والمزامنة',
      exportData: 'حفظ نسخة من بياناتك',
      importData: 'استرجاع نسخة',
      offlineBanner: 'النت فاصل دلوقتي — شغالين ببياناتك المحفوظة.',
      installApp: 'تثبيت التطبيق',
    };
  }

  return {
    brand: '2027: A New Chapter',
    nav: {
      today: 'Home',
      habits: 'My Habits & Day',
      journal: 'Journal',
      weekly: 'Weekly',
      monthly: 'Monthly',
      year: 'Year',
      self: 'Self',
      growth: 'Growth',
      squad: 'Squad',
      study: 'Study Corner',
      coacher: 'Trainers',
    },
    customize: 'Customize',
    greeting: `Welcome${nameSuffixEn}, let's shape today`,
    voicePlaceholder: 'Speak your mind...',
    voiceListening: 'Listening... speak naturally in Arabic or English',
    voiceProcessing: 'Understanding and organizing your note...',
    send: 'Send',
    restModeActive: 'Rest Mode active today',
    restModeHint: 'Lighter habit goals and gentler coaching feedback.',
    streakLabel: 'Daily Streak',
    days: 'days',
    freezesLeft: 'freezes left',
    useFreeze: 'Freeze Today',
    freezeTitle: 'Activate Streak Freeze',
    freezeSubtitle: 'Write or record a short reason to keep your streak alive. It logs right into your journal.',
    freezePlaceholder: 'e.g., Heavy exam day or needed genuine rest...',
    activateFreeze: 'Activate & Log Reason',
    cancel: 'Cancel',
    save: 'Save',
    add: 'Add',
    edit: 'Edit',
    delete: 'Delete',
    close: 'Close',
    water: 'Water',
    glasses: 'glasses',
    waterDone: 'Goal met! Tap to reset',
    waterTap: 'Tap to pour a glass 💦',
    quran: 'Quran & Spiritual',
    pages: 'pages',
    quranDone: 'Complete! Glowing bright',
    quranTap: 'Tap to log another page',
    supplements: 'Meds & Supplements',
    supplementsDone: 'All daily supplements taken ✨',
    supplementsTap: 'Tap each item once taken',
    addSupplement: 'Add Med / Supplement',
    movement: 'Movement & Steps',
    steps: 'steps',
    moodPrompt: 'Mood right now:',
    customHabits: 'Custom Habits',
    addHabit: 'New Habit',
    editHabit: 'Edit Habit',
    goalsTitle: 'My Goals',
    goalsSubtitle: 'Write a big goal and break it down into tiny daily habits with AI',
    goalPlaceholder: 'e.g., Learn conversational English or boost my fitness...',
    generateHabitsBtn: 'Turn goal into habits with AI ✨',
    generatingHabits: 'Designing your habits...',
    agenda: 'Daily Agenda',
    addEvent: 'New Event',
    journal: "Today's Journal",
    noJournalYet: 'No notes logged today yet. Tap the mic and speak your mind!',
    noEventsYet: 'Clear schedule today. Add an event manually or by voice.',
    cycleTracker: 'Cycle & Energy Tracker',
    cycleDay: 'Day',
    energy: 'Energy',
    restModeToggle: 'Rest Mode',
    weeklyOverview: 'Weekly Overview',
    upcomingEvents: 'Upcoming Exams, Workouts & Events',
    habitStats: 'Weekly Habit Consistency',
    monthlyTitle: 'Monthly Calendar & AI Report',
    generateReport: 'Generate AI Monthly Report',
    regenerating: 'Synthesizing your month...',
    keyExperiences: 'Key Experiences & Events',
    skillsLearned: 'Skills Learned & Improved',
    overallProgress: 'Overall Progress',
    excusesNote: 'Gentle Note on Freeze Days',
    nextTip: 'Next Month Focus',
    yearTitle: 'Year in Pixels',
    milestones: 'Yearly Milestones',
    addMilestone: 'Add Milestone',
    coacherTitle: 'The Coacher',
    coacherSubtitle: 'Specialized AI notebooks with persistent context',
    studyCorner: 'Visual Study Corner',
    studyChecklist: 'Session Checklist',
    flightMode: 'Flight Mode',
    iceMode: 'Melting Ice',
    spaceMode: 'Space Launch',
    startSession: 'Start Session',
    pauseSession: 'Pause',
    resetSession: 'Reset',
    completeNow: 'Finish & Claim Reward',
    passportStamps: 'Study Passport Stamps',
    nutritionLog: 'Daily Nutrition Tracker',
    calories: 'kcal',
    protein: 'Protein',
    carbs: 'Carbs',
    fat: 'Fat',
    newCoach: 'Create Custom Coach',
    coachPlaceholder: 'Ask or share with your coach...',
    settingsTitle: 'Your World & Settings',
    profileLabel: 'Profile & Arabic Grammar',
    themesLabel: 'Theme Worlds',
    wallpapersLabel: 'High-Res Aesthetic Wallpapers',
    uploadWallpaper: 'Upload Custom Image',
    languageLabel: 'Language & Direction',
    remindersLabel: 'Playful Reminders',
    testNotification: 'Preview Alert',
    syncLabel: 'Backup & Optional Sync',
    exportData: 'Export Backup',
    importData: 'Import Backup',
    offlineBanner: 'Offline mode — showing your saved data.',
    installApp: 'Install App',
  };
}

// Keep legacy helper export compatible if referenced anywhere
export function t(lang: Language) {
  return getCopy(lang, 'female', '');
}

export const HABIT_EMOJI_CATEGORIES: {
  id: string;
  labelAr: string;
  labelEn: string;
  emojis: string[];
}[] = [
  {id: 'sports', labelAr: 'رياضة', labelEn: 'Sports', emojis: ['🏃', '🏋️', '🧘', '🚶', '🚴', '🏊', '🤸', '⚽']},
  {id: 'study', labelAr: 'مذاكرة', labelEn: 'Study', emojis: ['📚', '📖', '✍️', '💻', '🧠', '🎯', '📝', '🎓']},
  {id: 'selfcare', labelAr: 'عناية', labelEn: 'Self-Care', emojis: ['🧴', '🛁', '🕯️', '😴', '☕', '🌸', '🧖', '💆']},
  {id: 'spiritual', labelAr: 'روحاني', labelEn: 'Spiritual', emojis: ['🌙', '📿', '🤲', '✨', '🕊️', '📖', '🌿', '💫']},
  {id: 'health', labelAr: 'صحة', labelEn: 'Health', emojis: ['💧', '🥗', '🍎', '💊', '🥦', '🍵', '☀️', '❤️']},
  {id: 'creative', labelAr: 'إبداع', labelEn: 'Creative', emojis: ['🎨', '🎵', '📷', '🧶', '🌱', '🪴', '📔', '🎹']},
];

export const PILL_COLORS = [
  '#FFB703',
  '#00B4D8',
  '#7B2CBF',
  '#E63946',
  '#00A878',
  '#FF2E93',
  '#FB5607',
  '#457B9D',
];

export const PILL_EMOJIS = ['💊', '💧', '☀️', '🐟', '🌿', '🧪', '⚡', '🌸'];

export const DESTINATIONS = [
  {id: 'japan', countryAr: 'اليابان', countryEn: 'Japan', flag: '🇯🇵', x: 82, y: 38, rewardEmoji: '🌸'},
  {id: 'switzerland', countryAr: 'سويسرا', countryEn: 'Switzerland', flag: '🇨🇭', x: 52, y: 29, rewardEmoji: '🏔️'},
  {id: 'australia', countryAr: 'أستراليا', countryEn: 'Australia', flag: '🇦🇺', x: 84, y: 74, rewardEmoji: '🦘'},
  {id: 'france', countryAr: 'فرنسا', countryEn: 'France', flag: '🇫🇷', x: 48, y: 31, rewardEmoji: '🥐'},
  {id: 'morocco', countryAr: 'المغرب', countryEn: 'Morocco', flag: '🇲🇦', x: 44, y: 40, rewardEmoji: '🫖'},
  {id: 'brazil', countryAr: 'البرازيل', countryEn: 'Brazil', flag: '🇧🇷', x: 31, y: 66, rewardEmoji: '🌴'},
];

export const PLANETS = [
  {id: 'moon', nameAr: 'القمر', nameEn: 'Moon', emoji: '🌙', color: '#E2E8F0'},
  {id: 'mars', nameAr: 'المريخ', nameEn: 'Mars', emoji: '🔴', color: '#FB5607'},
  {id: 'saturn', nameAr: 'زحل', nameEn: 'Saturn', emoji: '🪐', color: '#F4A261'},
  {id: 'jupiter', nameAr: 'المشتري', nameEn: 'Jupiter', emoji: '🟠', color: '#FF9F1C'},
];

export const CYCLE_SYMPTOMS = [
  {id: 'cramps', labelAr: 'مغص', labelEn: 'Cramps'},
  {id: 'fatigue', labelAr: 'إرهاق', labelEn: 'Fatigue'},
  {id: 'headache', labelAr: 'صداع', labelEn: 'Headache'},
  {id: 'moody', labelAr: 'تقلب مزاج', labelEn: 'Mood shifts'},
  {id: 'calm', labelAr: 'مرتاحة', labelEn: 'Comfortable'},
];
