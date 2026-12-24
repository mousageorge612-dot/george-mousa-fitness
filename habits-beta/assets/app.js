/* GM Habits — free habit tracker by George Mousa, built on the ideas of "Atomic Habits" (James Clear).
   Everything is stored on the device (localStorage). No account. Reminders (v3): web push via Supabase fn habits-push, or on-device alarms in the Android app. */
(function () {
  'use strict';

  var COACH_WA = '963987461750';
  var SITE = 'https://georgemousa.com';
  var KEY = 'gm_habits_v1';
  var IS_ANDROID_APP = typeof window.GMAndroid !== 'undefined';

  /* ---------------- storage ---------------- */
  function blank() { return { profile: null, habits: [], challenges: [], fit: { workouts: {}, water: {}, weights: [], waterGoal: 8, weekGoal: 4 }, notif: { on: false, morning: '08:00', evening: '21:00' }, shields: 0, awarded: {}, badges: {}, reviews: {}, seen: '' }; }
  var S = load();
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      if (d && typeof d === 'object') { var b = blank(); d = Object.assign(b, d); d.fit = Object.assign(blank().fit, d.fit || {}); d.notif = Object.assign(blank().notif, d.notif || {}); return d; }
    } catch (e) {}
    return blank();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('تعذّر الحفظ'); } }

  /* ---------------- helpers ---------------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dstr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayStr() { return dstr(new Date()); }
  function parseD(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(s, n) { var d = parseD(s); d.setDate(d.getDate() + n); return dstr(d); }
  function daysBetween(a, b) { return Math.round((parseD(b) - parseD(a)) / 864e5); }
  var MONTHS = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
  var WDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var WD_SHORT = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  function fmtDate(s) { var d = parseD(s); return d.getDate() + ' ' + MONTHS[d.getMonth()]; }
  function fmtShort(s) { var d = parseD(s); return d.getDate() + '/' + (d.getMonth() + 1); }
  function r1(n) { return Math.round(n * 10) / 10; }
  function num(v) { return '<span class="num">' + v + '</span>'; }
  function signed(n) { n = r1(n); return (n > 0 ? '+' : '') + n; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, 2300);
  }
  function scoreClass(s) { return s >= 80 ? 'good' : s >= 55 ? 'mid' : 'low'; }

  /* ---------------- content ---------------- */
  var IDENTITIES = { athlete: 'رياضي', healthy: 'صحي', disciplined: 'منضبط', reader: 'قارئ', calm: 'هادي ومتوازن', productive: 'منتج' };
  var HCATS = { fit: '💪 لياقة', food: '🥗 تغذية', mind: '🧠 عقل', life: '⏰ حياة', quit: '🚫 ترك عادة' };
  var TEMPLATES = [
    { c: 'fit', icon: '🏋️', name: 'تمرين', kind: 'build', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص رياضي', stack: 'بعد ما أرجع من الشغل', cue: 'الساعة 6 المسا بالجيم', tiny: 'ألبس تياب الرياضة وأعمل إحماء 2 دقيقة' },
    { c: 'fit', icon: '👟', name: 'مشي 8000 خطوة', kind: 'build', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص نشيط', stack: 'بعد الغدا', cue: 'مشي 20 دقيقة حول البيت', tiny: 'أطلع أمشي 5 دقايق' },
    { c: 'fit', icon: '🧘', name: 'تمطيط 10 دقايق', kind: 'build', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص بيهتم بجسمه', stack: 'بعد ما أصحى', cue: 'بغرفة النوم', tiny: 'تمرين تمطيط واحد' },
    { c: 'fit', icon: '💪', name: '20 ضغط', kind: 'build', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص قوي', stack: 'بعد ما أغسل وجهي الصبح', cue: 'بالصالون', tiny: 'ضغطة وحدة' },
    { c: 'food', icon: '💧', name: 'شرب 8 كاسات مي', kind: 'build', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص صحي', stack: 'بعد كل وجبة كاسة مي', cue: 'قنينة مي على المكتب', tiny: 'كاسة مي أول ما أصحى' },
    { c: 'food', icon: '🥩', name: 'بروتين بكل وجبة', kind: 'build', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص بيغذّي عضلاته', stack: 'لما حضّر صحني', cue: 'البروتين أول شي بالصحن', tiny: 'بيضة أو لبنة أو تونة مع الفطور' },
    { c: 'food', icon: '🥗', name: 'خضار بكل وجبة', kind: 'build', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص بياكل أكل حقيقي', stack: 'لما حضّر صحني', cue: 'نص الصحن خضار', tiny: 'خيارة أو بندورة مع الأكل' },
    { c: 'food', icon: '🍳', name: 'فطور صحي', kind: 'build', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص بيبلّش يومه صح', stack: 'بعد القهوة', cue: 'بالمطبخ قبل الشغل', tiny: 'بيضتين وخبز أسمر' },
    { c: 'mind', icon: '📖', name: 'قراءة 10 صفحات', kind: 'build', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص قارئ', stack: 'بعد ما أطفي الضو بالليل… لا، قبله', cue: 'بالسرير قبل النوم', tiny: 'صفحة وحدة' },
    { c: 'mind', icon: '🧠', name: 'تأمل 5 دقايق', kind: 'build', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص هادي', stack: 'بعد القهوة الصبح', cue: 'على الكنباية', tiny: '3 أنفاس عميقة' },
    { c: 'mind', icon: '✍️', name: 'كتابة 3 أشياء ممتن إلها', kind: 'build', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص ممتن', stack: 'بعد العشا', cue: 'بالدفتر جنب السرير', tiny: 'شغلة وحدة' },
    { c: 'life', icon: '😴', name: 'نوم 7 ساعات', kind: 'build', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص بيحترم نومه', stack: 'الساعة 11 بحط الموبايل برا الغرفة', cue: 'بغرفة النوم', tiny: 'أنام قبل 12' },
    { c: 'life', icon: '🛏️', name: 'ترتيب السرير', kind: 'build', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص مرتب', stack: 'أول ما أقوم من السرير', cue: 'غرفة النوم', tiny: 'أرتب المخدة بس' },
    { c: 'life', icon: '📅', name: 'تخطيط اليوم', kind: 'build', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص منظم', stack: 'بعد القهوة', cue: 'على المكتب', tiny: 'أكتب أهم مهمة وحدة' },
    { c: 'quit', icon: '🍬', name: 'بدون سكر مضاف', kind: 'quit', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص ما بياكل سكر', stack: 'لما بدّي شي حلو', cue: 'باكل فاكهة أو تمر بداله', tiny: 'بلا سكر بالقهوة' },
    { c: 'quit', icon: '🥤', name: 'بدون مشروبات غازية', kind: 'quit', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص بيشرب مي', stack: 'لما بدّي شي بارد', cue: 'مي باردة أو صودا بلا سكر', tiny: 'نص الكمية' },
    { c: 'quit', icon: '📵', name: 'بلا موبايل آخر ساعة قبل النوم', kind: 'quit', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص بيتحكم بوقته', stack: 'الساعة 11', cue: 'الموبايل بيشحن بالصالون', tiny: 'وضع الطيران' },
    { c: 'quit', icon: '🚭', name: 'بدون تدخين', kind: 'quit', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص ما بيدخّن', stack: 'لما بحس إني بدّي سيجارة', cue: 'باشرب مي وبمشي 5 دقايق', tiny: 'أأجّل السيجارة 10 دقايق' },
    { c: 'quit', icon: '🍔', name: 'بدون أكل سريع', kind: 'quit', days: [0, 1, 2, 3, 4, 5, 6], identity: 'أنا شخص بيحضّر أكله', stack: 'يوم الجمعة', cue: 'بحضّر وجبات الأسبوع', tiny: 'مرة وحدة بالأسبوع بس' }
  ];
  var CH_PRESETS = [
    { icon: '🍬', title: '30 يوم بدون سكر', kind: 'quit', days: 30, identity: 'أنا شخص ما بياكل سكر', plan: 'لما بدّي شي حلو، باكل فاكهة أو تمر', tip: 'خلّي الإغراء غير مرئي: شيل الحلويات من البيت ومن مكتبك.' },
    { icon: '🍞', title: '30 يوم بدون خبز أبيض', kind: 'quit', days: 30, identity: 'أنا شخص بيختار الأكل الصح', plan: 'باستبدل الخبز الأبيض بخبز أسمر أو شوفان', tip: 'سهّل البديل: اشتري الخبز الأسمر وحطه بمكان الخبز الأبيض.' },
    { icon: '🥤', title: '21 يوم بدون مشروبات غازية', kind: 'quit', days: 21, identity: 'أنا شخص بيشرب مي مش سكر', plan: 'لما بدّي شي بارد، بشرب مي باردة', tip: 'حط قنينة مي باردة بالبراد بمكان الغازيات.' },
    { icon: '👟', title: '30 يوم 10,000 خطوة', kind: 'build', days: 30, identity: 'أنا شخص نشيط', plan: 'بعد الغدا بمشي 20 دقيقة', tip: 'قاعدة الدقيقتين: إذا ما في وقت، البس صباطك واطلع 5 دقايق.' },
    { icon: '💪', title: '30 يوم 50 ضغط', kind: 'build', days: 30, identity: 'أنا شخص قوي', plan: 'بعد ما أغسل وجهي الصبح بعمل 50 ضغط على دفعات', tip: 'قسّمها: 5 مجموعات × 10 على طول اليوم.' },
    { icon: '💧', title: '21 يوم 3 لتر مي', kind: 'build', days: 21, identity: 'أنا شخص بيهتم بجسمه', plan: 'كاسة مي بعد كل وجبة وكل ما فوت عالحمام', tip: 'قنينة كبيرة على المكتب قدام عينك.' },
    { icon: '📵', title: '14 يوم بلا سوشال ميديا قبل النوم', kind: 'quit', days: 14, identity: 'أنا شخص بيتحكم بوقته', plan: 'الساعة 11 الموبايل بيشحن برا غرفة النوم', tip: 'صعّب العادة: سجّل خروج من التطبيقات بالليل.' },
    { icon: '📖', title: '30 يوم قراءة', kind: 'build', days: 30, identity: 'أنا شخص قارئ', plan: 'قبل النوم بقرأ 10 صفحات', tip: 'خلّي الكتاب على المخدة، مش على الرف.' },
    { icon: '🌙', title: '21 يوم بلا أكل بعد 10 بالليل', kind: 'quit', days: 21, identity: 'أنا شخص مطبخه بيسكّر بكير', plan: 'بعد العشا بنضّف سناني، وهيك خلص الأكل', tip: 'تكديس العادات: تنظيف السنان يعني المطبخ سكّر.' },
    { icon: '🏋️', title: '30 يوم ولا تمرين بيتفوّت', kind: 'build', days: 30, identity: 'أنا شخص ما بيفوّت تمرينه', plan: 'بتمرن بنفس الساعة، وشنطتي جاهزة من الليل', tip: 'جهّز شنطة الجيم وحطها جنب الباب.' },
    { icon: '😴', title: '14 يوم نوم قبل 12', kind: 'build', days: 14, identity: 'أنا شخص بيحترم نومه', plan: 'الساعة 11:30 الضو مطفي', tip: 'منبّه "روح نام" الساعة 11 بالليل.' },
    { icon: '🍔', title: '30 يوم بدون أكل سريع', kind: 'quit', days: 30, identity: 'أنا شخص بيحضّر أكله', plan: 'بحضّر وجباتي يوم الجمعة للأسبوع', tip: 'امسح تطبيقات التوصيل خلال التحدي.' }
  ];
  var CH_DURATIONS = { 7: '7', 14: '14', 21: '21', 30: '30', 60: '60', 90: '90' };
  var ICONS = ['🎯', '🏋️', '👟', '🧘', '💪', '💧', '🥩', '🥗', '🍳', '📖', '🧠', '✍️', '😴', '🛏️', '📅', '🍬', '🥤', '📵', '🚭', '🍔', '☕', '🍞', '🌙', '🎸', '💰', '🙏'];
  var LAWS = [
    ['👀', 'القانون 1: خلّيها واضحة', 'العادة بتبلّش بإشارة. حدّد بالظبط إمتى ووين: "رح أتمرن الساعة 6 بالجيم". أو اربطها بعادة موجودة: "بعد ما أشرب قهوتي، رح أقرأ صفحة". وللعادة السيئة اعكس القانون: خلّي إشارتها مخفية.'],
    ['✨', 'القانون 2: خلّيها جذابة', 'اربط العادة يلي لازم تعملها بشي بتحبه: اسمع البودكاست المفضّل بس وإنت عم تمشي. وكون مع ناس العادة الجديدة طبيعية عندهم. وللعادة السيئة: ركّز على أضرارها لتصير غير جذابة.'],
    ['⚡', 'القانون 3: خلّيها سهلة', 'قاعدة الدقيقتين: كل عادة جديدة لازم تبلّش بنسخة بتاخد أقل من دقيقتين. "اقرأ صفحة" بدل "اقرأ كتاب". المهم تظهر كل يوم، والإتقان بيجي بعدين. وللعادة السيئة: زيد العقبات وصعّبها.'],
    ['🏆', 'القانون 4: خلّيها مُرضية', 'الدماغ بيكرّر يلي بيعطيه مكافأة فورية. كل ✓ بالتطبيق مكافأة، وسلسلة الأيام 🔥 بتصير شي ما بدك تكسره. وإذا انكسرت: لا تفوّت مرتين.'],
    ['🪪', 'العادات بتبني هويتك', 'أعمق تغيير مش بالنتيجة، بالهوية. بدل "بدي خسّر 10 كيلو" قول "أنا شخص بيتحرك كل يوم". كل مرة بتعمل العادة، عم تعطي صوت للشخص يلي بدك تصيره.'],
    ['📈', '1% أحسن كل يوم', 'إذا صرت أحسن بـ 1% كل يوم لسنة، بتصير أحسن بحوالي 37 ضعف. التغييرات الصغيرة ما بتبيّن بالبداية، بس مع الوقت بتتراكم وبتعمل فرق ضخم.'],
    ['🔁', 'لا تفوّت مرتين', 'كلنا منفوّت أيام. الغلطة مش إنك تفوّت يوم، الغلطة إنك تفوّت يومين ورا بعض، لأنه هيك بتبلّش عادة جديدة. يوم سيء ما بيخرب شي، المهم ترجع بكرا.'],
    ['🏠', 'صمّم محيطك', 'المحيط أقوى من قوة الإرادة. حط الفاكهة على الطاولة، والمي قدامك، وشنطة الجيم جنب الباب. وخبّي الحلويات والموبايل. خلّي الخيار الصح هو الأسهل.']
  ];
  var LAWS2 = [
    ['🔁', 'حلقة العادة', 'كل عادة إلها 3 أجزاء: إشارة بتطلق التصرف، روتين (التصرف نفسه)، ومكافأة بتخلي دماغك يتذكر الحلقة. مع التكرار الدماغ بيوقف يفكر وبيصير التصرف تلقائي. لتغيّر عادة، لازم تعرف أجزاءها الثلاثة.'],
    ['🔑', 'القاعدة الذهبية لتغيير العادة', 'ما فيك تمحي عادة سيئة، بس فيك تبدّلها: خلّي نفس الإشارة ونفس المكافأة، وغيّر الروتين بالنص. إذا بتدخّن لما تتوتر لأنك بدك ترتاح، دوّر على شي تاني بيعطيك نفس الراحة: مشي، مي، تنفّس.'],
    ['🎯', 'شو المكافأة الحقيقية؟', 'كتير مرات يلي منشتهيه مش الشي نفسه. يلي بياكل حلو العصر ممكن يكون بدّو استراحة أو حديث مع حدا. جرّب مكافآت مختلفة لتعرف شو يلي عم تدوّر عليه فعلاً.'],
    ['🔍', 'اكتشف الإشارة', 'أغلب الإشارات بتنقسم لخمسة: المكان، الوقت، الحالة النفسية، الناس يلي حواليك، وآخر شي صار قبل. سجّل هالخمسة كل ما تجيك الرغبة، وبعد كم مرة رح يبيّن النمط.'],
    ['🧲', 'الاشتهاء هو المحرّك', 'العادة بتصير قوية لما الدماغ يبلّش يشتهي المكافأة قبل ما يوصلها. لهيك اربط العادة الحلوة بمكافأة بتحبها فوراً، لحتى دماغك يشتهيها.'],
    ['🧱', 'العادات المحورية', 'في عادات إذا تغيّرت بتسحب معها عادات تانية. الرياضة أشهرها: يلي بيتمرن بيصير ياكل أحسن، ينام أحسن، ويدخّن أقل. ركّز على عادة محورية وحدة وخلّيها أولويتك.'],
    ['🏅', 'الانتصارات الصغيرة', 'نجاح صغير بيعطيك إحساس إنك قادر، وهالإحساس بيفتح الطريق لنجاح أكبر. احتفل بكل ✓ مهما كانت صغيرة.'],
    ['💪', 'قوة الإرادة متل العضلة', 'الإرادة بتتعب على آخر النهار، بس كمان بتقوى مع التمرين. وأحسن طريقة إنك تخطط مسبقاً للحظات الصعبة: «إذا صار كذا، رح أعمل كذا». هيك ما بتحتاج تقرر وإنت تعبان.'],
    ['🤝', 'الإيمان والمجموعة', 'التغيير بيثبت أكتر لما تآمن إنه ممكن، وهالإيمان بيكبر لما تكون مع ناس عم يتغيّروا متلك. خبّر صاحب بهدفك أو اعمل معه عقد عادة.']
  ];
  var CUES = { time: '⏰ الوقت', place: '📍 المكان', feel: '😵 شعور', people: '👥 ناس', before: '↩️ شي صار قبل' };
  var FEELS = { stress: 'متوتر', bored: 'زهقان', tired: 'تعبان', sad: 'زعلان', happy: 'مبسوط', social: 'مع ناس' };
  var REWARDS = { relax: 'راحة وهدوء', fun: 'تسلية', energy: 'طاقة', social: 'ونسة مع ناس', escape: 'هروب من ضغط', taste: 'طعم حلو' };
  var REPLACE = { relax: '5 أنفاس عميقة أو مشي 5 دقايق', fun: 'فيديو قصير أو أغنية بتحبها', energy: 'كاسة مي باردة وحركة دقيقتين', social: 'اتصال أو رسالة لصاحب', escape: 'اكتب شو مضايقك بسطرين', taste: 'فاكهة أو تمر أو علكة بلا سكر' };
  var QUOTES = [
    ['ما بترتفع لمستوى أهدافك، بتنزل لمستوى أنظمتك.', 'جيمس كلير'],
    ['كل فعل بتعمله هو صوت للشخص يلي بدك تصيره.', 'جيمس كلير'],
    ['النجاح هو نتيجة عادات يومية، مش تحوّلات بتصير مرة بالعمر.', 'جيمس كلير'],
    ['كل ما يُقاس يتحسّن.', 'بيتر دراكر'],
    ['ما فيك تمحي عادة سيئة، بس فيك تبدّلها.', 'تشارلز دويغ'],
    ['التغيير ممكن يصير، إذا فهمت كيف بتشتغل العادة.', 'تشارلز دويغ']
  ];

  /* ---------------- habit logic ---------------- */
  function W(v) { return v === 1 || v === 2 || v === 3; }
  function isDue(h, date) { return h.days.indexOf(parseD(date).getDay()) >= 0 && date >= h.created; }
  function habitsDue(date) { return S.habits.filter(function (h) { return !h.archived && isDue(h, date); }); }
  function hStats(h) {
    var today = todayStr(), streak = 0, best = 0, run = 0, wins = 0, due = 0, d;
    // current streak: consecutive due-days done, counting back (today counts only if done)
    d = today;
    if (isDue(h, d) && !W(h.log[d])) d = addDays(d, -1);
    for (var guard = 0; guard < 800 && d >= h.created; guard++) {
      if (isDue(h, d)) { if (W(h.log[d])) streak++; else break; }
      d = addDays(d, -1);
    }
    var span = Math.min(30, daysBetween(h.created, today) + 1);
    for (var i = span - 1; i >= 0; i--) {
      d = addDays(today, -i);
      if (!isDue(h, d)) continue;
      if (d === today && !W(h.log[d])) continue;
      due++; if (W(h.log[d])) wins++;
    }
    d = h.created;
    while (d <= today) {
      if (isDue(h, d)) { if (W(h.log[d])) { run++; best = Math.max(best, run); } else if (d < today) run = 0; }
      d = addDays(d, 1);
    }
    var votes = Object.keys(h.log).filter(function (k) { return h.log[k] === 1 || h.log[k] === 2; }).length;
    // never miss twice: the previous due day was missed
    var prev = addDays(today, -1), g2 = 0;
    while (!isDue(h, prev) && prev >= h.created && g2++ < 7) prev = addDays(prev, -1);
    var missedLast = prev >= h.created && isDue(h, prev) && !W(h.log[prev]);
    return { streak: streak, best: best, rate: due ? Math.round(wins / due * 100) : 0, votes: votes, missedLast: missedLast };
  }
  function dots(h) {
    var out = '';
    for (var i = 6; i >= 0; i--) {
      var d = addDays(todayStr(), -i), v = h.log[d];
      out += '<i class="' + (!isDue(h, d) ? 'off' : v === 3 ? 'shield' : v === 2 ? 'win tiny' : v === 1 ? 'win' : (v === 0 || d < todayStr()) && d >= h.created ? 'miss' : '') + '"></i>';
    }
    return '<div class="dots">' + out + '</div>';
  }

  /* ---------------- challenges ---------------- */
  function chEnd(c) { return addDays(c.start, c.days - 1); }
  function chActive(c, date) { date = date || todayStr(); return !c.archived && date >= c.start && date <= chEnd(c); }
  function chDayNum(c, date) { return daysBetween(c.start, date || todayStr()) + 1; }
  function chStats(c) {
    var today = todayStr(), last = today < chEnd(c) ? today : chEnd(c);
    var elapsed = Math.max(0, daysBetween(c.start, last) + 1), wins = 0, best = 0, run = 0, d;
    for (var i = 0; i < elapsed; i++) {
      d = addDays(c.start, i);
      if (c.log[d] === 1) { wins++; run++; best = Math.max(best, run); } else if (c.log[d] === 0 || d < today) run = 0;
    }
    var streakNow = 0; d = last;
    if (c.log[d] !== 1 && c.log[d] !== 0) d = addDays(d, -1);
    while (d >= c.start && c.log[d] === 1) { streakNow++; d = addDays(d, -1); }
    var y = addDays(today, -1);
    return { elapsed: elapsed, wins: wins, rate: elapsed ? Math.round(wins / elapsed * 100) : 0, best: best, streak: streakNow, left: Math.max(0, daysBetween(today, chEnd(c))), missedYesterday: y >= c.start && c.log[y] !== 1 && today <= chEnd(c) };
  }
  function chChain(c) {
    var today = todayStr(), cells = '';
    for (var i = 0; i < c.days; i++) {
      var d = addDays(c.start, i), v = c.log[d];
      cells += '<i class="' + (v === 1 ? 'win' : v === 0 ? 'miss' : d < today ? 'skip' : d === today ? 'now' : '') + '"></i>';
    }
    return '<div class="chain" style="--n:' + Math.min(c.days, 10) + '">' + cells + '</div>';
  }
  function chById(id) { return S.challenges.filter(function (x) { return x.id === id; })[0]; }
  function hById(id) { return S.habits.filter(function (x) { return x.id === id; })[0]; }

  /* ================= v3: habit psychology + reminders ================= */
  var PUSH_FN = 'https://lwnjdcwlxbanjbkmbvoc.supabase.co/functions/v1/habits-push';
  var NATIVE = IS_ANDROID_APP && typeof window.GMAndroid.setSchedule === 'function';
  var LEVELS = [[0, 'بذرة', '🌱'], [10, 'برعم', '🌿'], [30, 'متعوّد', '💪'], [70, 'ملتزم', '🔥'], [150, 'منضبط', '🧱'], [300, 'نظام حياة', '🏛️'], [600, 'أسطورة العادات', '👑']];
  var MILESTONES = {
    7: ['أسبوع كامل! 🎉', 'أول 7 أيام هي الأصعب، وإنت عملتها. ربحت 🛡️ يوم حماية بيحمي سلسلتك إذا غبت يوم.'],
    21: ['21 يوم! 🔥', 'صرت بنص الطريق. العادة عم تتحوّل من قرار بتاخده كل يوم لشي بتعمله بشكل طبيعي.'],
    30: ['شهر كامل! 🏅', 'شهر التزام يعني إنك صرت فعلاً شخص مختلف. كمّل، التلقائية صارت قريبة.'],
    66: ['66 يوم: صارت تلقائية! 🧠', 'دراسة من جامعة لندن لقت إنه بالمتوسط بتاخد العادة 66 يوم لتصير تلقائية. هلق صارت جزء منك، مش شي بتجبر حالك عليه.'],
    100: ['100 يوم! 👑', 'قلّة قليلة بتوصل لهون. إنت هلق مثال للناس يلي حواليك.'],
    180: ['نص سنة! 🏛️', 'هي مش عادة، هي نظام حياة.'],
    365: ['سنة كاملة! 🌟', 'تذكّر قوة 1%: إنت هلق أحسن بكتير من يوم بلّشت.']
  };
  var PRAISE = ['صوت جديد لهويتك ✅', 'عاش! كل مرة بتعملها بتصير أسهل 💪', 'هيك بتنبنى الهوية، خطوة خطوة 🧱', 'برافو! دماغك عم يتعلّم إنه هاد إنت 🧠', '1% أحسن من مبارح 📈'];
  var REVIEW_Q = {
    forgot: ['نسيت', 'فعّل تذكير بوقت العادة، واربطها بعادة بتعملها أصلاً: «بعد ما أشرب القهوة…». الإشارة الواضحة أقوى من الذاكرة.'],
    notime: ['ما كان في وقت', 'صغّرها لنسخة الدقيقتين. الهدف هلق إنك تظهر كل يوم، مش إنك تعمل الكتير.'],
    motive: ['ما كان عندي حماس', 'اربطها بشي بتحبه (تجميع الإغراءات): اسمع البودكاست المفضّل بس وإنت عم تعملها. وتذكّر: الحماس بيجي بعد البداية، مش قبلها.'],
    env: ['المحيط ما ساعدني', 'صمّم محيطك: حط الشي يلي بتحتاجه قدام عينك (الكتاب على المخدة، الشنطة جنب الباب)، وخبّي يلي بيشتّتك.'],
    hard: ['كانت صعبة كتير', 'خفّف الصعوبة. عادة صغيرة بتستمر أحسن من عادة كبيرة بتوقف بعد أسبوع.'],
    good: ['كان أسبوع ممتاز 🔥', 'ممتاز! لا تزيد كتير دفعة وحدة. إذا بدك تكبّر، زيد 10% بس.']
  };

  function levelOf(v) { var i = 0; while (i < LEVELS.length - 1 && v >= LEVELS[i + 1][0]) i++; return { i: i, name: LEVELS[i][1], ic: LEVELS[i][2], from: LEVELS[i][0], to: i < LEVELS.length - 1 ? LEVELS[i + 1][0] : null }; }
  function totalVotes() { return S.habits.reduce(function (a, h) { return a + hStats(h).votes; }, 0); }
  function t12(t) { var m = /^(\d{1,2}):(\d{2})/.exec(t || ''); if (!m) return ''; var hh = +m[1]; return ((hh % 12) || 12) + ':' + m[2] + (hh < 12 ? ' ص' : ' م'); }
  function weekKey(d) { d = d || todayStr(); return addDays(d, -parseD(d).getDay()); }

  /* ---- confetti + celebration (instant reward = law 4) ---- */
  function confetti() {
    var box = document.createElement('div'); box.className = 'confetti';
    var cols = ['#ffb800', '#ffffff', '#25d366', '#ffd866'];
    for (var i = 0; i < 26; i++) {
      var p = document.createElement('i');
      p.style.left = (5 + Math.random() * 90) + '%'; p.style.background = cols[i % cols.length];
      p.style.animationDelay = (Math.random() * 0.25) + 's'; p.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px'); p.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 1600);
  }
  function celebrate(h, tiny) {
    var s = hStats(h), id = h.identity ? h.identity.replace(/^أنا /, '') : '';
    confetti(); if (navigator.vibrate) navigator.vibrate([15, 40, 15]);
    // shields: one per 7-day streak, max 3
    var aw = S.awarded[h.id] || 0;
    if (aw > s.streak) aw = s.streak - (s.streak % 7);
    if (s.streak >= 7 && s.streak % 7 === 0 && s.streak > aw) { aw = s.streak; if (S.shields < 3) { S.shields++; } }
    S.awarded[h.id] = aw;
    var got = S.badges[h.id] || (S.badges[h.id] = []);
    if (MILESTONES[s.streak] && got.indexOf(s.streak) < 0) { got.push(s.streak); save(); return setTimeout(function () { milestoneSheet(h, s.streak); }, 450); }
    save();
    toast(tiny ? '⚡ نسخة صغيرة بس السلسلة محمية! المهم تظهر كل يوم' : s.missedLast ? 'رجعت عالطريق 💪 هيك ما فوّتت مرتين' : (id ? '🗳️ +1 صوت إنك ' + id : PRAISE[Math.floor(Math.random() * PRAISE.length)]));
  }
  function milestoneSheet(h, n) {
    var m = MILESTONES[n];
    confetti();
    openSheet('<div class="mile"><div class="mile-n">' + num(n) + '</div><small>يوم ورا بعض</small><h2>' + m[0] + '</h2><p>' + h.icon + ' ' + esc(h.name) + '</p><p class="muted">' + m[1] + '</p>' +
      '<div class="actions2"><button class="btn" data-act="habitShare" data-id="' + h.id + '">شارك إنجازك</button><button class="btn ghost" data-close>كمّل 💪</button></div></div>');
  }

  /* ---- shields: protect a streak from one missed day ---- */
  function applyShields() {
    var t = todayStr(); if (S.seen === t) return; S.seen = t;
    var y = addDays(t, -1), used = [];
    S.habits.forEach(function (h) {
      if (h.archived || S.shields < 1 || !isDue(h, y) || h.log[y] !== undefined || y < h.created) return;
      var n = 0, d = addDays(y, -1);
      for (var g = 0; g < 400 && d >= h.created; g++) { if (isDue(h, d)) { if (W(h.log[d])) n++; else break; } d = addDays(d, -1); }
      if (n >= 3) { h.log[y] = 3; S.shields--; used.push(h.icon + ' ' + h.name); }
    });
    save();
    if (used.length) setTimeout(function () { toast('🛡️ استخدمنا يوم حماية: سلسلة ' + used.join('، ') + ' لسا عايشة!'); }, 700);
  }

  /* ---- urge surfing for quit habits ---- */
  var urgeTimer = null;
  function urgeSheet(h) {
    openSheet('<h2>🌊 ركوب موجة الرغبة</h2><p class="muted" style="margin-top:-4px">الرغبة متل الموجة: بتعلى، بتوصل للقمة، وبتنزل لحالها خلال دقايق. ما لازم تحاربها، بس راقبها وتنفّس معي.</p>' +
      (h.why ? '<div class="idbox tip"><small>تذكّر ليش بدك تتركها</small><b>' + esc(h.why) + '</b></div>' : '') +
      '<div class="field"><label>🔍 شو صار هلق؟ (منكتشف النمط سوا)</label>' + chips('ucue', CUES, null) + '</div>' +
      '<div class="field"><label>شو حاسس؟</label>' + chips('ufeel', FEELS, null) + '</div>' +
      (h.lalt || h.lrew ? '<div class="idbox"><small>الروتين البديل (نفس المكافأة)</small><b>' + esc(h.lalt || REPLACE[h.lrew]) + '</b></div>' : '') +
      '<div class="breath"><div class="bcircle" id="bc"><span id="bt">جاهز؟</span></div><div class="bclock num" id="bk">3:00</div></div>' +
      '<button class="btn" id="ub">ابدأ 3 دقايق</button>' +
      '<button class="btn ghost" id="uslip" style="margin-top:8px">زلّيت هالمرة 😔</button>' +
      (h.cue ? '<p class="hint" style="margin-top:10px">💡 البديل يلي خططتله: <b>' + esc(h.cue) + '</b></p>' : ''), function (b) {
      bindChips(b);
      var logU = function (slip) { (h.ulog = h.ulog || []).push({ at: Date.now(), cue: chipVal(b, 'ucue') || '', feel: chipVal(b, 'ufeel') || '', slip: slip ? 1 : 0 }); if (h.ulog.length > 120) h.ulog = h.ulog.slice(-120); save(); };
      $('#uslip', b).addEventListener('click', function () {
        logU(true); var t = todayStr(); if (isDue(h, t) && W(h.log[t])) { delete h.log[t]; }
        save(); syncReminders(); closeSheet(); keepScroll(render);
        toast('مش نهاية العالم. سجّلناها لنفهم الإشارة. المهم لا تفوّت مرتين 💪');
      });
      $('#ub', b).addEventListener('click', function () {
        var btn = this; if (btn.hasAttribute('data-close')) return; logU(false); btn.disabled = true; btn.textContent = 'تنفّس…';
        var left = 180, phase = 0, ph = [['شهيق', 4, 'in'], ['احبس', 4, 'hold'], ['زفير', 6, 'out']], pl = 0;
        var step = function () {
          var bc = $('#bc'), bt = $('#bt'), bk = $('#bk'); if (!bc) { clearInterval(urgeTimer); return; }
          if (pl <= 0) { var p = ph[phase % 3]; phase++; pl = p[1]; bc.className = 'bcircle ' + p[2]; bt.textContent = p[0]; }
          bk.textContent = Math.floor(left / 60) + ':' + pad(left % 60); pl--; left--;
          if (left < 0) {
            clearInterval(urgeTimer); urgeTimer = null;
            h.urges = (h.urges || 0) + 1; save(); confetti();
            bt.textContent = 'قدرت عليها!'; bc.className = 'bcircle'; btn.disabled = false; btn.textContent = 'تمام 💪'; btn.setAttribute('data-close', '');
            toast('🌊 الموجة مرقت! قاومت ' + h.urges + ' رغبة لهلق');
          }
        };
        step(); urgeTimer = setInterval(step, 1000);
      });
    });
  }

  /* ---- weekly review (Sunday) ---- */
  function scorecardSheet() {
    S.scorecard = S.scorecard || [];
    var draw = function (b) {
      $('#scl', b).innerHTML = S.scorecard.length ? S.scorecard.map(function (x, i) {
        return '<div class="scrow"><span class="n">' + esc(x.t) + '</span><span class="sv">' + ['+', '=', '-'].map(function (v) { return '<button type="button" class="' + (x.v === v ? 'on v' + (v === '+' ? 'p' : v === '-' ? 'm' : 'z') : '') + '" data-i="' + i + '" data-v="' + v + '">' + v + '</button>'; }).join('') + '</span>' +
          (x.v === '-' ? '<button type="button" class="tinybtn" data-mk="quit" data-i="' + i + '">بدّلها</button>' : '') + '<button type="button" class="x" data-del="' + i + '">×</button></div>';
      }).join('') : '<p class="muted" style="font-size:13px">مثلاً: بصحى وبمسك الموبايل، بشرب قهوة، بفطر، بروح عالشغل…</p>';
      var c = { '+': 0, '=': 0, '-': 0 }; S.scorecard.forEach(function (x) { c[x.v]++; });
      $('#scs', b).innerHTML = S.scorecard.length ? '<span class="vp">+ ' + c['+'] + '</span><span class="vz">= ' + c['='] + '</span><span class="vm">− ' + c['-'] + '</span>' : '';
    };
    openSheet('<h2>📋 بطاقة تقييم العادات</h2><p class="muted" style="margin-top:-4px">ما تحكم على حالك، بس لاحظ. <b>+</b> بتقرّبك من هويتك، <b>=</b> عادية، <b>−</b> بتبعدك.</p>' +
      '<form class="row-add" id="scf"><input name="t" maxlength="60" placeholder="شو بتعمل بعدين؟" required><button class="btn sm" type="submit">+</button></form>' +
      '<div class="scsum" id="scs"></div><div id="scl"></div>', function (b) {
      draw(b);
      $('#scf', b).addEventListener('submit', function (e) { e.preventDefault(); var v = this.t.value.trim(); if (!v) return; S.scorecard.push({ t: v, v: '=' }); this.t.value = ''; save(); draw(b); });
      $('#scl', b).addEventListener('click', function (e) {
        var t = e.target;
        if (t.hasAttribute('data-v')) { S.scorecard[+t.getAttribute('data-i')].v = t.getAttribute('data-v'); save(); draw(b); }
        else if (t.hasAttribute('data-del')) { S.scorecard.splice(+t.getAttribute('data-del'), 1); save(); draw(b); }
        else if (t.hasAttribute('data-mk')) { var x = S.scorecard[+t.getAttribute('data-i')]; habitForm({ icon: '🚫', name: 'بدون ' + x.t, kind: 'quit' }); }
      });
    });
  }
  function reviewDue() { var t = todayStr(), wd = parseD(t).getDay(); return S.habits.length && (wd === 0 || wd === 1) && !S.reviews[weekKey(t)] && daysBetween(S.profile.created, t) >= 5; }
  function reviewCard() {
    if (!reviewDue()) return '';
    return '<section class="card review"><h3><span>🗓️ مراجعة الأسبوع</span><span class="sub">دقيقة وحدة</span></h3><p class="muted" style="margin:0 0 10px;font-size:13px">يلي بيراجع عاداته كل أسبوع بيعرف شو عم ينجح وشو لازم يتعدّل.</p><button class="btn sm" data-act="review">ابدأ المراجعة</button></section>';
  }
  function reviewSheet() {
    var t = todayStr(), rows = [], best = null;
    S.habits.filter(function (h) { return !h.archived; }).forEach(function (h) {
      var due = 0, win = 0;
      for (var i = 1; i <= 7; i++) { var d = addDays(t, -i); if (d >= h.created && isDue(h, d)) { due++; if (W(h.log[d])) win++; } }
      if (!due) return; var r = Math.round(win / due * 100); rows.push([h, win, due, r]); if (!best || r > best[3]) best = [h, win, due, r];
    });
    var avg = rows.length ? Math.round(rows.reduce(function (a, r) { return a + r[3]; }, 0) / rows.length) : 0;
    openSheet('<h2>🗓️ مراجعة الأسبوع</h2>' +
      '<div class="chstats big"><span>التزامك<b>' + num(avg + '%') + '</b></span><span>أصوات لهويتك<b>' + num(rows.reduce(function (a, r) { return a + r[1]; }, 0)) + '</b></span><span>🛡️ حماية<b>' + num(S.shields) + '</b></span></div>' +
      rows.map(function (r) { return '<div class="hbar"><span class="n">' + r[0].icon + ' ' + esc(r[0].name) + '</span><span class="t"><i style="width:' + r[3] + '%"></i></span><em>' + num(r[1] + '/' + r[2]) + '</em></div>'; }).join('') +
      (best ? '<div class="idbox tip"><small>نجمة الأسبوع ⭐</small><b>' + best[0].icon + ' ' + esc(best[0].name) + '</b></div>' : '') +
      '<div class="field"><label>شو كان أكتر شي صعّب عليك هالأسبوع؟</label><div class="chips" data-chips="q">' + Object.keys(REVIEW_Q).map(function (k) { return chip(k, REVIEW_Q[k][0], false); }).join('') + '</div></div>' +
      '<div id="rtip"></div><button class="btn" id="rdone">خلّصت المراجعة ✅</button>', function (b) {
      bindChips(b, function () { var k = chipVal(b, 'q'); $('#rtip', b).innerHTML = k ? '<div class="idbox tip"><small>نصيحة للأسبوع الجاي</small><b>' + REVIEW_Q[k][1] + '</b></div>' : ''; });
      $('#rdone', b).addEventListener('click', function () { S.reviews[weekKey(t)] = { at: t, avg: avg, q: chipVal(b, 'q') }; save(); closeSheet(); keepScroll(render); confetti(); toast('أسبوع جديد، بداية جديدة 🌱'); });
    });
  }

  /* ---- reminders: one schedule for web push (server) and the Android app (on-device) ---- */
  function atMs(d, t) { var p = d.split('-'), m = /^(\d{1,2}):(\d{2})/.exec(t || ''); if (!m) return 0; return new Date(+p[0], +p[1] - 1, +p[2], +m[1], +m[2], 0).getTime(); }
  function buildItems() {
    var n = S.notif, out = [], now = Date.now(), t = todayStr(), name = S.profile ? S.profile.name : '';
    var hs = S.habits.filter(function (h) { return !h.archived; });
    if (!hs.length) return out;
    for (var k = 0; k < 4; k++) {
      var d = addDays(t, k), due = hs.filter(function (h) { return isDue(h, d); }), ids = due.map(function (h) { return h.id; });
      if (due.length && n.morning) {
        var y = addDays(d, -1), yd = hs.filter(function (h) { return isDue(h, y) && y >= h.created; }).map(function (h) { return h.id; });
        out.push({ at: atMs(d, n.morning), d: d, all: [], t: 'صباح الخير ' + name + ' ☀️', b: 'عاداتك اليوم: ' + due.map(function (h) { return h.icon + ' ' + h.name; }).join('، ') + '. كل وحدة صوت للشخص يلي بدك تصيره.', g: 'gmh-morning' });
        if (yd.length) out.push({ at: atMs(d, n.morning) + 60000, d: y, all: yd, t: '🔁 لا تفوّت مرتين', b: 'مبارح فاتتك عادة. يوم واحد ما بيخرب شي، بس اليوم مهم: حتى نسخة الدقيقتين بتكفي.', g: 'gmh-rescue' });
      }
      due.forEach(function (h) {
        if (!h.time) return;
        var body = (h.stack ? h.stack + ': ' : '') + (h.kind === 'quit' ? 'خليك قوي اليوم. ' : '') + (h.tiny ? 'ابدأ بس بـ «' + h.tiny + '»' : 'يلا، دقيقتين بس 💪');
        out.push({ at: atMs(d, h.time), d: d, all: [h.id], t: '⏰ ' + h.icon + ' ' + h.name, b: body, g: 'gmh-h-' + h.id });
      });
      if (due.length && n.evening) out.push({ at: atMs(d, n.evening), d: d, all: ids, t: '🔥 حمي سلسلتك', b: 'لسا في عادات ما علّمت عليها اليوم. حتى النسخة الصغيرة بتحافظ على السلسلة.', g: 'gmh-evening' });
    }
    // comeback (fresh start) if the app is not opened for a while
    [4, 7].forEach(function (k) { out.push({ at: atMs(addDays(t, k), n.evening || '20:00'), d: addDays(t, k), all: [], t: 'اشتقنالك ' + name + ' 👋', b: 'غياب يوم أو يومين ما بيخرب شي. رجعتك اليوم هي أهم عادة، ابدأ بعادة وحدة صغيرة.', g: 'gmh-back' }); });
    return out.filter(function (x) { return x.at > now; }).sort(function (a, b) { return a.at - b.at; }).slice(0, 200);
  }
  function doneMap() { var o = {}, t = todayStr(); [t, addDays(t, -1)].forEach(function (d) { o[d] = S.habits.filter(function (h) { return W(h.log[d]); }).map(function (h) { return h.id; }); }); return o; }
  var syncT = null;
  function syncReminders(now) {
    if (!S.notif.on) return;
    clearTimeout(syncT);
    syncT = setTimeout(function () {
      var payload = { items: buildItems(), done: doneMap() };
      if (NATIVE) { try { window.GMAndroid.setSchedule(JSON.stringify(payload)); } catch (e) {} return; }
      if (!S.notif.sub) return;
      fetch(PUSH_FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'sync', sub: S.notif.sub, items: payload.items, done: payload.done }) }).catch(function () {});
    }, now ? 0 : 1200);
  }
  function b64u(s) { var p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function notifSupport() {
    if (NATIVE) return 'native';
    if (IS_ANDROID_APP) return 'oldapk';
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    if (ios && !standalone) return 'ios-install';
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'none';
    return 'web';
  }
  function enableNotif(cb) {
    var sup = notifSupport();
    if (sup === 'native') {
      var r = ''; try { r = window.GMAndroid.notifPermission(); } catch (e) {}
      S.notif.on = true; S.notif.mode = 'native'; save(); syncReminders(true); cb && cb(true);
      toast(r === 'asking' ? 'وافق على الإشعارات بالنافذة يلي طلعت 👆' : '🔔 التذكيرات مفعّلة!');
      return;
    }
    if (sup === 'oldapk') { toast('حمّل النسخة الجديدة من التطبيق لتشتغل التذكيرات'); openExternal(SITE + '/habits/GM_Habits.apk'); return; }
    if (sup === 'ios-install') { openSheet('<h2>🔔 التذكيرات على الآيفون</h2><p>الآيفون بيبعت إشعارات بس للتطبيق المثبّت على الشاشة الرئيسية:</p><ol class="steps"><li>اضغط زر المشاركة <b>⬆︎</b> بأسفل Safari</li><li>اختار <b>إضافة إلى الشاشة الرئيسية</b></li><li>افتح GM Habits من الأيقونة الجديدة، وفعّل التذكيرات من هناك</li></ol><p class="muted" style="font-size:12px">بدها iOS 16.4 أو أحدث.</p>'); return; }
    if (sup === 'none') { toast('متصفحك ما بيدعم الإشعارات، جرّب Chrome'); return; }
    Notification.requestPermission().then(function (p) {
      if (p !== 'granted') { toast('لازم توافق على الإشعارات من إعدادات المتصفح'); return; }
      return Promise.all([navigator.serviceWorker.ready, fetch(PUSH_FN).then(function (r) { return r.json(); })]).then(function (a) {
        var reg = a[0];
        return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(a[1].publicKey) }); });
      }).then(function (sub) {
        S.notif.sub = JSON.parse(JSON.stringify(sub)); S.notif.on = true; S.notif.mode = 'web'; save(); syncReminders(true); cb && cb(true);
        toast('🔔 التذكيرات مفعّلة!');
      });
    }).catch(function () { toast('ما زبط التفعيل، جرّب مرة تانية'); });
  }
  function disableNotif() {
    if (NATIVE) { try { window.GMAndroid.setSchedule(JSON.stringify({ items: [], done: {} })); } catch (e) {} }
    else if (S.notif.sub) fetch(PUSH_FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'off', endpoint: S.notif.sub.endpoint }) }).catch(function () {});
    S.notif.on = false; save();
  }
  function testNotif() {
    if (NATIVE) { try { window.GMAndroid.testNotify('🔔 GM Habits', 'هيك رح توصلك التذكيرات. يلا نبني عادات 💪'); } catch (e) {} return; }
    if (!S.notif.sub) return;
    fetch(PUSH_FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'test', sub: S.notif.sub }) }).then(function () { toast('بعتنا إشعار تجربة 🔔'); }).catch(function () { toast('ما زبط، تأكد من النت'); });
  }
  function notifCard() {
    if (S.notif.on || !S.habits.length || S.notif.hideCard === todayStr()) return '';
    var sup = notifSupport(); if (sup === 'none') return '';
    return '<section class="card notifcard"><div class="nc-ic">🔔</div><div class="nc-t"><b>خلّي التطبيق يذكّرك</b><small>الناس يلي بيحددوا وقت للعادة ("الساعة 7 بعد القهوة") بيلتزموا أكتر بمرتين. فعّل التذكيرات وحدد وقت لكل عادة.</small>' +
      '<div class="actions2" style="margin-top:8px"><button class="btn sm" data-act="notifOn">فعّل التذكيرات</button><button class="btn sm ghost" data-act="notifLater">بعدين</button></div></div></section>';
  }
  function notifSettings() {
    var n = S.notif, sup = notifSupport();
    openSheet('<h2>🔔 التذكيرات</h2>' +
      (n.on ? '<p class="hint">✅ التذكيرات مفعّلة على هالجهاز.</p>' : '<p class="hint">التذكيرات مطفية.</p>') +
      '<form class="form" id="nf"><div class="row2">' + field('☀️ تذكير الصبح', '<input name="morning" type="time" value="' + esc(n.morning || '') + '">') + field('🔥 حماية السلسلة بالمسا', '<input name="evening" type="time" value="' + esc(n.evening || '') + '">') + '</div>' +
      '<p class="muted" style="font-size:12px;margin:-4px 0 8px">تذكير المسا بيوصلك بس إذا في عادات لسا ما علّمت عليها. ولكل عادة فيك تحدد وقت خاص من «تعديل العادة».</p>' +
      '<button class="btn" type="submit">' + (n.on ? 'حفظ' : 'فعّل التذكيرات') + '</button>' +
      (n.on ? '<div class="actions2"><button class="btn ghost" type="button" data-act="notifTest">إشعار تجربة</button><button class="btn ghost" type="button" data-act="notifOff">أطفي التذكيرات</button></div>' : '') +
      (sup === 'ios-install' ? '<p class="muted" style="font-size:12px">على الآيفون: ثبّت التطبيق على الشاشة الرئيسية أول.</p>' : '') + '</form>', function (b) {
      $('#nf', b).addEventListener('submit', function (e) {
        e.preventDefault(); n.morning = this.morning.value; n.evening = this.evening.value; save();
        if (n.on) { syncReminders(true); closeSheet(); toast('تم الحفظ ✅'); } else enableNotif(function () { closeSheet(); render(); });
      });
    });
  }

  /* ---------------- icons ---------------- */
  var I = {
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
    fit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/></svg>',
    stats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M6 16l4-5 3 3 5-7"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
  };

  /* ---------------- shell ---------------- */
  var tab = 'today';
  function render() {
    var app = $('#app');
    if (!S.profile) { app.innerHTML = onboardView(); bindOnboard(); return; }
    var titles = { today: 'عاداتي اليوم', challenges: 'التحديات', fit: 'النادي', progress: 'تقدّمي' };
    app.innerHTML =
      '<div class="shell"><header class="topbar"><div class="t"><img src="assets/img/logo.png" alt=""><div>' + titles[tab] + '<small class="en">GM HABITS</small></div></div>' +
      '<button class="iconbtn" data-act="settings" aria-label="الإعدادات">' + I.gear + '</button></header>' +
      '<main class="page" id="page"></main>' +
      '<nav class="tabbar five">' + tabBtn('today', 'اليوم', I.today) + tabBtn('challenges', 'التحديات', I.target) + tabBtn('fit', 'النادي', I.fit) + tabBtn('progress', 'تقدّمي', I.stats) + '</nav></div>';
    ({ today: todayView, challenges: challengesView, fit: fitView, progress: progressView })[tab]($('#page'));
  }
  function tabBtn(k, t, ic) { return '<button class="tab' + (tab === k ? ' on' : '') + '" data-tab="' + k + '">' + ic + '<span>' + t + '</span></button>'; }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]');
    if (t) { tab = t.getAttribute('data-tab'); closeSheet(); render(); window.scrollTo(0, 0); return; }
    var a = e.target.closest('[data-act]');
    if (a) { var fn = ACTIONS[a.getAttribute('data-act')]; if (fn) fn(a, e); return; }
    if (e.target.closest('[data-close]')) closeSheet();
  });

  function field(l, inner) { return '<div class="field"><label>' + l + '</label>' + inner + '</div>'; }
  function chip(v, t, on) { return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-v="' + v + '">' + t + '</button>'; }
  function chips(name, map, val, extraCls) {
    return '<div class="chips ' + (extraCls || '') + '" data-chips="' + name + '">' + Object.keys(map).map(function (k) { return chip(k, map[k], val != null && String(val) === String(k)); }).join('') + '</div>';
  }
  function bindChips(root, onChange) {
    $$('[data-chips]', root).forEach(function (g) {
      g.addEventListener('click', function (e) {
        var c = e.target.closest('.chip'); if (!c) return;
        if (g.hasAttribute('data-multi')) c.classList.toggle('on');
        else { $$('.chip', g).forEach(function (x) { x.classList.remove('on'); }); c.classList.add('on'); }
        if (onChange) onChange(g.getAttribute('data-chips'));
      });
    });
  }
  function chipVal(root, name) { var c = $('[data-chips="' + name + '"] .chip.on', root); return c ? c.getAttribute('data-v') : null; }
  function chipVals(root, name) { return $$('[data-chips="' + name + '"] .chip.on', root).map(function (c) { return c.getAttribute('data-v'); }); }
  function ring(pct, size) {
    var r = 36, c = 2 * Math.PI * r;
    return '<svg viewBox="0 0 86 86" style="width:' + (size || 86) + 'px;height:' + (size || 86) + 'px;flex:none"><circle cx="43" cy="43" r="' + r + '" stroke="#222" stroke-width="9" fill="none"/>' +
      '<circle cx="43" cy="43" r="' + r + '" stroke="#ffb800" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="' + (c * pct / 100) + ' ' + c + '" transform="rotate(-90 43 43)"/>' +
      '<text x="43" y="50" text-anchor="middle" fill="#fff" font-size="19" font-weight="900" font-family="inherit">' + pct + '%</text></svg>';
  }
  function quoteOfDay() { var q = QUOTES[daysBetween('2024-01-01', todayStr()) % QUOTES.length]; return '<div class="bigquote">«' + q[0] + '»<small>' + q[1] + '</small></div>'; }
  function waLink(text) { return 'https://wa.me/' + COACH_WA + '?text=' + encodeURIComponent(text); }
  function coachCta(title, sub) {
    return '<section class="cta"><div class="bg"></div><div class="c"><h3>' + (title || 'بدك نتائج أسرع؟ تدرّب مع جورج أونلاين') + '</h3>' +
      '<p>' + (sub || 'برنامج تمرين وتغذية مفصّل إلك، ومتابعة أسبوعية.') + '</p>' +
      '<button class="btn" data-act="coach">احكي مع جورج</button></div></section>';
  }
  function installHint() {
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    var standalone = window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    if (!ios && /android/i.test(navigator.userAgent) && !standalone && !IS_ANDROID_APP)
      return '<div class="install"><span style="font-size:22px">🤖</span><div><b>عندك أندرويد؟</b> نزّل التطبيق وخلّيه على شاشتك. <a class="gold" href="GM_Habits.apk" download><b>تحميل APK</b></a></div></div>';
    if (!ios || standalone || IS_ANDROID_APP) return '';
    return '<div class="install"><span style="font-size:22px">📲</span><div><b>ثبّت التطبيق على الآيفون:</b> اضغط زر المشاركة <b>⬆︎</b> بأسفل Safari ثم <b>إضافة إلى الشاشة الرئيسية</b>.</div></div>';
  }

  /* ---------------- onboarding ---------------- */
  function onboardView() {
    return '<div class="onboard"><div class="onboard-bg"></div><div class="onboard-inner">' +
      '<div class="brand"><img src="assets/img/logo.png" alt="George Mousa"></div>' +
      '<h1>عادات صغيرة،<br><span>نتائج كبيرة</span></h1>' +
      '<p class="lead">تطبيق مجاني من الكوتش George Mousa لبناء العادات الصح وترك العادات السيئة، مبني على أفكار كتاب "العادات الذرية".</p>' +
      '<form class="form" id="onb">' +
      field('اسمك', '<input name="name" required placeholder="شو اسمك؟">') +
      '<div class="field"><label>مين الشخص يلي بدك تصيره؟ (اختار أكتر من وحدة)</label><div class="chips" data-chips="identity" data-multi>' +
      Object.keys(IDENTITIES).map(function (k, i) { return chip(k, IDENTITIES[k], i < 2); }).join('') + '</div></div>' +
      '<div class="field"><label>بتتمرن أو بدك تبلّش تتمرن؟</label>' + chips('trains', { 1: 'إي 💪', 0: 'لا هلق' }, 1) + '</div>' +
      '<button class="btn" type="submit">يلا نبلّش</button>' +
      '<button class="btn ghost" type="button" data-act="import">عندي نسخة احتياطية</button>' +
      '</form></div></div>';
  }
  function bindOnboard() {
    var f = $('#onb'); bindChips(f);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      S.profile = { name: f.name.value.trim(), identity: chipVals(f, 'identity'), trains: chipVal(f, 'trains') === '1', created: todayStr() };
      save(); tab = 'today'; render(); toast('أهلاً ' + S.profile.name + '! ابدأ بعادة وحدة صغيرة 🌱');
      setTimeout(function () { ACTIONS.addHabit(); }, 400);
    });
  }

  /* ---------------- today ---------------- */
  function todayView(page) {
    var today = todayStr(), due = habitsDue(today), done = due.filter(function (h) { return W(h.log[today]); }).length;
    var pct = due.length ? Math.round(done / due.length * 100) : 0;
    var d = new Date();
    page.innerHTML =
      installHint() +
      '<section class="hero"><div class="hero-bg"></div><div class="hero-c">' +
      '<span class="pill">' + WDAYS[d.getDay()] + ' ' + fmtDate(today) + '</span>' +
      '<div class="hi">أهلاً ' + esc(S.profile.name) + ' 👋</div><h2>1% أحسن من مبارح</h2>' + heroBadges() + '</div></section>' +
      notifCard() + reviewCard() +
      (due.length ? '<section class="card daytop">' + ring(pct, 76) + '<div class="txt"><b>' + num(done) + ' من ' + num(due.length) + ' عادات اليوم</b><small>' +
        (pct === 100 ? 'يوم كامل! كل ✓ صوت لهويتك الجديدة 🔥' : 'كل عادة بتعملها هي صوت للشخص يلي بدك تصيره.') + '</small></div></section>' : '') +
      '<div class="section-title"><b>عاداتي</b><button class="btn sm ghost" data-act="addHabit">+ عادة</button></div>' +
      (due.length ? '<div class="habits" id="hlist">' + due.slice().sort(function (a, b) { return (b.keystone ? 1 : 0) - (a.keystone ? 1 : 0); }).map(habitCard).join('') + '</div>' :
        '<div class="card empty">🌱 ما في عادات لليوم.<br>ابدأ بعادة وحدة صغيرة كتير، أصغر مما بتتخيّل.<br><br><button class="btn sm" data-act="addHabit">أضف أول عادة</button></div>') +
      chTodayCard() +
      (S.profile.trains ? fitStrip() : '') +
      '<section class="card">' + quoteOfDay() + '</section>' +
      (S.habits.length >= 2 ? coachCta() : '');
  }
  function heroBadges() {
    var lv = levelOf(totalVotes());
    return '<div class="hbadges"><button class="hb" data-tab="progress">' + lv.ic + ' ' + lv.name + '</button>' + (S.shields ? '<span class="hb" title="أيام حماية">🛡️ ' + num(S.shields) + '</span>' : '') + '<button class="hb" data-act="notifSet">' + (S.notif.on ? '🔔' : '🔕') + '</button></div>';
  }
  function habitCard(h) {
    var today = todayStr(), on = W(h.log[today]), s = hStats(h);
    return '<div class="habit-card' + (on ? ' done' : '') + '" id="h-' + h.id + '">' +
      '<span class="chic">' + h.icon + '</span>' +
      '<button class="hmain" data-act="habitOpen" data-id="' + h.id + '"><b>' + (h.keystone ? '<span class="kstag">🧱 محورية</span>' : '') + esc(h.name) + '</b><small>' +
      (h.stack ? esc(h.stack) : h.cue ? esc(h.cue) : (h.kind === 'quit' ? 'عادة بدّي أتركها' : '')) + '</small>' +
      '<div style="display:flex;align-items:center;gap:8px">' + dots(h) + (s.streak ? '<span class="hstreak">🔥 ' + num(s.streak) + '</span>' : '') +
      (s.missedLast && !on ? '<span class="missed">لا تفوّت مرتين!</span>' : '') + (h.time && !on ? '<span class="htime">⏰ ' + t12(h.time) + '</span>' : '') + '</div>' +
      (!on && h.tiny && h.kind !== 'quit' ? '<span class="tinybtn" data-act="habitTiny" data-id="' + h.id + '">⚡ يوم صعب؟ «' + esc(h.tiny) + '» بتكفي</span>' : '') +
      (h.kind === 'quit' ? '<span class="tinybtn urge" data-act="urge" data-id="' + h.id + '">🌊 عندي رغبة هلق</span>' : '') + '</button>' +
      '<button class="check' + (on ? ' on' : '') + '" data-act="habitToggle" data-id="' + h.id + '" aria-label="تم">✓</button></div>';
  }
  function fitStrip() {
    var t = todayStr(), w = S.fit.water[t] || 0, wk = S.fit.workouts[t];
    return '<section class="card" id="fitstrip"><h3><span>💪 لياقة اليوم</span><button class="sub" data-tab="fit">كل التفاصيل ←</button></h3>' +
      '<div class="water"><div class="glasses">' + glasses(w) + '</div><div class="pm"><button data-act="water" data-v="-1">−</button><button data-act="water" data-v="1">+</button></div></div>' +
      '<div style="margin-top:10px">' + (wk ? '<span class="streak">✅ ' + WK_TYPES[wk.type] + (wk.min ? ' · ' + num(wk.min) + ' دقيقة' : '') + '</span>' : '<button class="btn sm" data-act="logWorkout">+ سجّل تمرين اليوم</button>') + '</div></section>';
  }
  function glasses(n) { var o = ''; for (var i = 0; i < S.fit.waterGoal; i++) o += '<i class="' + (i < n ? 'f' : '') + '"></i>'; if (n > S.fit.waterGoal) o += '<b class="gold" style="font-size:13px">+' + (n - S.fit.waterGoal) + '</b>'; return o; }

  function chTodayCard() {
    var date = todayStr(), act = S.challenges.filter(function (c) { return chActive(c, date); });
    if (!act.length) return '';
    return '<section class="card" id="chToday"><h3><span>🎯 تحدّياتك</span><span class="sub">التزمت اليوم؟</span></h3><div class="list">' +
      act.map(function (c) {
        var v = c.log[date];
        return '<div class="chrow"><div class="chname"><span class="chic">' + c.icon + '</span><div><b>' + esc(c.title) + '</b><small>اليوم ' + num(chDayNum(c, date)) + ' من ' + num(c.days) + '</small></div></div>' +
          '<div class="yn"><button type="button" class="' + (v === 1 ? 'on yes' : '') + '" data-act="chMark" data-id="' + c.id + '" data-d="' + date + '" data-v="1">✓</button>' +
          '<button type="button" class="' + (v === 0 ? 'on no' : '') + '" data-act="chMark" data-id="' + c.id + '" data-d="' + date + '" data-v="0">✗</button></div></div>';
      }).join('') + '</div></section>';
  }

  /* ---------------- habit form ---------------- */
  function habitPicker() {
    var cat = 'fit';
    var draw = function (b) {
      $('#tpl', b).innerHTML = TEMPLATES.filter(function (t) { return t.c === cat; }).map(function (t) {
        var i = TEMPLATES.indexOf(t);
        return '<button class="preset" data-act="habitTpl" data-i="' + i + '"><span>' + t.icon + '</span><b>' + t.name + '</b><small>' + (t.kind === 'quit' ? 'ترك عادة' : 'بناء عادة') + '</small></button>';
      }).join('') + '<button class="preset custom" data-act="habitCustom"><span>✍️</span><b>عادة خاصة فيك</b><small>اكتبها بنفسك</small></button>';
    };
    openSheet('<h2>أضف عادة</h2><p class="hint" style="margin:0 0 10px">💡 ابدأ بعادة وحدة أو اتنين بس. القليل يلي بيستمر أحسن من الكتير يلي بيوقف.</p>' +
      '<div class="catrow chips" data-chips="cat">' + Object.keys(HCATS).map(function (k) { return chip(k, HCATS[k], k === cat); }).join('') + '</div>' +
      '<div class="presets" id="tpl"></div>', function (b) {
      bindChips(b, function () { cat = chipVal(b, 'cat'); draw(b); }); draw(b);
    });
  }
  var DAYMAP = { 6: 'السبت', 0: 'الأحد', 1: 'الاثنين', 2: 'الثلاثاء', 3: 'الأربعاء', 4: 'الخميس', 5: 'الجمعة' };
  function habitForm(p) {
    p = p || {};
    var days = p.days || [0, 1, 2, 3, 4, 5, 6];
    openSheet('<h2>' + (p.id ? 'تعديل العادة' : 'عادة جديدة') + '</h2><form class="form" id="hf">' +
      '<div class="field"><label>الأيقونة</label><div class="chips icons" data-chips="icon">' + ICONS.map(function (i) { return chip(i, i, i === (p.icon || '🎯')); }).join('') + '</div></div>' +
      field('اسم العادة', '<input name="name" required maxlength="40" value="' + esc(p.name || '') + '" placeholder="مثلاً: قراءة 10 صفحات">') +
      '<div class="field"><label>النوع</label>' + chips('kind', { build: 'بدّي أبني عادة', quit: 'بدّي أترك عادة' }, p.kind || 'build') + '</div>' +
      '<div class="field"><label>أيام العادة</label><div class="chips dayschips" data-chips="days" data-multi>' +
      [6, 0, 1, 2, 3, 4, 5].map(function (k) { return chip(k, DAYMAP[k], days.indexOf(k) >= 0); }).join('') + '</div></div>' +
      '<p class="hint">🪪 <b>الهوية:</b> ركّز على مين بدك تصير، مش بس على النتيجة.</p>' +
      field('أنا شخص...', '<input name="identity" maxlength="80" value="' + esc(p.identity || '') + '" placeholder="أنا شخص بيقرأ كل يوم">') +
      '<p class="hint">👀 <b>خلّيها واضحة:</b> اربطها بعادة بتعملها أصلاً (تكديس العادات).</p>' +
      field('بعد ما...', '<input name="stack" maxlength="80" value="' + esc(p.stack || '') + '" placeholder="بعد ما أشرب قهوة الصبح">') +
      field('إمتى ووين؟', '<input name="cue" maxlength="80" value="' + esc(p.cue || '') + '" placeholder="الساعة 7 على الكنباية">') +
      field('⏰ وقت التذكير (اختياري)', '<input name="time" type="time" value="' + esc(p.time || '') + '">') +
      '<p class="hint">✨ <b>خلّيها جذابة:</b> اربطها بشي بتحبه، أو كافئ حالك بعدها.</p>' +
      field('بس أعملها، بسمح لحالي...', '<input name="bundle" maxlength="80" value="' + esc(p.bundle || '') + '" placeholder="أشرب قهوتي المفضّلة / أسمع البودكاست">') +
      field('ليش هالعادة مهمة إلك؟', '<input name="why" maxlength="100" value="' + esc(p.why || '') + '" placeholder="لأني بدي كون قدوة لولادي">') +
      '<div class="loopbox" id="loopq"' + ((p.kind || 'build') === 'quit' ? '' : ' hidden') + '><p class="hint">🔁 <b>حلقة العادة:</b> ما فيك تمحيها، بس فيك تبدّلها. خلّي الإشارة والمكافأة، وغيّر الروتين.</p>' +
      '<div class="field"><label>شو بيطلقها عادةً؟</label>' + chips('lcue', CUES, p.lcue || null) + '</div>' +
      '<div class="field"><label>شو المكافأة الحقيقية يلي بتدوّر عليها؟</label>' + chips('lrew', REWARDS, p.lrew || null) + '</div>' +
      field('الروتين البديل (نفس المكافأة، تصرف أحسن)', '<input name="lalt" maxlength="80" value="' + esc(p.lalt || '') + '" placeholder="بمشي 5 دقايق وبشرب مي">') + '</div>' +
      '<p class="hint">💪 <b>خطة اللحظة الصعبة:</b> قرّر هلق، لحتى ما تحتاج إرادة بعدين.</p>' +
      field('إذا... رح...', '<input name="ifthen" maxlength="100" value="' + esc(p.ifthen || '') + '" placeholder="إذا رجعت تعبان، رح أعمل نسخة الدقيقتين بس">') +
      '<label class="ks"><input type="checkbox" name="keystone"' + (p.keystone ? ' checked' : '') + '> <span>🧱 عادة محورية <small>عادة إذا ثبتت بتسحب معها غيرها (متل الرياضة أو النوم). بتطلع أول وحدة.</small></span></label>' +
      '<p class="hint">⚡ <b>خلّيها سهلة:</b> شو النسخة يلي بتاخد أقل من دقيقتين؟</p>' +
      field('نسخة الدقيقتين', '<input name="tiny" maxlength="80" value="' + esc(p.tiny || '') + '" placeholder="أقرأ صفحة وحدة">') +
      '<button class="btn" type="submit">' + (p.id ? 'حفظ' : 'أضف العادة 🌱') + '</button></form>', function (b) {
      var f = $('#hf', b); bindChips(f, function () { $('#loopq', f).hidden = chipVal(f, 'kind') !== 'quit'; var r = chipVal(f, 'lrew'); if (r && !f.lalt.value) f.lalt.placeholder = REPLACE[r]; });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var dd = chipVals(f, 'days').map(Number);
        if (!dd.length) return toast('اختار يوم واحد على الأقل');
        var data = { icon: chipVal(f, 'icon') || '🎯', name: f.name.value.trim(), kind: chipVal(f, 'kind') || 'build', days: dd, identity: f.identity.value.trim(), stack: f.stack.value.trim(), cue: f.cue.value.trim(), tiny: f.tiny.value.trim(), time: f.time.value || '', bundle: f.bundle.value.trim(), why: f.why.value.trim(), ifthen: f.ifthen.value.trim(), keystone: f.keystone.checked, lcue: chipVal(f, 'lcue') || '', lrew: chipVal(f, 'lrew') || '', lalt: f.lalt.value.trim() };
        if (!data.name) return;
        if (p.id) Object.assign(hById(p.id), data);
        else S.habits.push(Object.assign({ id: uid(), created: todayStr(), log: {} }, data));
        save(); syncReminders(); closeSheet(); tab = 'today'; render(); toast(p.id ? 'تم الحفظ ✅' : 'انضافت العادة! ابدأ بنسخة الدقيقتين 💪');
        if (data.time && !S.notif.on) setTimeout(function () { notifSettings(); }, 600);
      });
    });
  }
  function autoBar(s) {
    var n = Math.min(66, s.votes), pct = Math.round(n / 66 * 100);
    var next = [7, 21, 30, 66].filter(function (x) { return x > s.streak; })[0];
    return '<div class="autobar"><div class="ab-h"><b>🧠 رحلة التلقائية</b><span>' + num(n) + ' / 66</span></div><div class="t"><i style="width:' + pct + '%"></i></div>' +
      '<small>' + (n >= 66 ? 'صارت العادة جزء منك 👑' : 'بالمتوسط 66 مرة لتصير العادة تلقائية. ' + (next ? 'الوسام الجاي: ' + next + ' يوم ورا بعض.' : '')) + '</small></div>';
  }
  function levelUpBox(h) {
    if (h.kind === 'quit') return '';
    var t = todayStr(), due = 0, win = 0;
    for (var i = 1; i <= 14; i++) { var d = addDays(t, -i); if (d >= h.created && isDue(h, d)) { due++; if (h.log[d] === 1) win++; } }
    if (due < 8 || win / due < 0.9) return '';
    return '<div class="idbox tip lvup"><small>🎚️ قاعدة المستوى المناسب</small><b>التزمت ' + num(win + '/' + due) + ' آخر أسبوعين. العادة صارت سهلة عليك، والملل هو العدو الجاي. جاهز تكبّرها 10% بس؟</b><button class="btn sm" data-act="habitEdit" data-id="' + h.id + '">كبّرها شوي</button></div>';
  }
  function patternBox(h) {
    var L = h.ulog || []; if (L.length < 3) return h.kind === 'quit' ? '<p class="muted" style="font-size:12px">🔍 سجّل 3 رغبات على الأقل (من زر 🌊) لنكشفلك النمط: إمتى وليش بتجيك.</p>' : '';
    var top = function (key, map) { var c = {}; L.forEach(function (x) { if (x[key]) c[x[key]] = (c[x[key]] || 0) + 1; }); var k = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; })[0]; return k ? map[k] : ''; };
    var band = { 0: 'الصبح', 1: 'الضهر', 2: 'العصر', 3: 'المسا', 4: 'بالليل' }, bc = {};
    L.forEach(function (x) { var hr = new Date(x.at).getHours(), k = hr < 11 ? 0 : hr < 14 ? 1 : hr < 18 ? 2 : hr < 22 ? 3 : 4; bc[k] = (bc[k] || 0) + 1; });
    var tb = Object.keys(bc).sort(function (a, b) { return bc[b] - bc[a]; })[0];
    var slips = L.filter(function (x) { return x.slip; }).length, beat = L.length - slips;
    return '<div class="pattern"><b>🔍 النمط يلي اكتشفناه</b><p>أغلب رغباتك بتجي <b class="gold">' + band[tb] + '</b>' + (top('feel', FEELS) ? '، لما تكون <b class="gold">' + top('feel', FEELS) + '</b>' : '') + (top('cue', CUES) ? '، وإشارتها الأكثر: <b class="gold">' + top('cue', CUES) + '</b>' : '') + '.</p>' +
      '<small>قاومت ' + num(beat) + ' من ' + num(L.length) + ' مرة. خطّط بديلك لهاد الوقت بالذات.</small></div>';
  }
  function habitDetail(h) {
    var s = hStats(h), today = todayStr(), cells = '';
    for (var i = 34; i >= 0; i--) {
      var d = addDays(today, -i), v = h.log[d], due = isDue(h, d);
      cells += '<i class="' + (!due ? 'skip' : v === 3 ? 'shield' : v === 2 ? 'win tiny' : v === 1 ? 'win' : v === 0 ? 'miss' : d === today ? 'now' : '') + '"' + (due ? ' data-act="habitCell" data-id="' + h.id + '" data-d="' + d + '"' : '') + ' title="' + fmtDate(d) + '"></i>';
    }
    openSheet('<h2>' + h.icon + ' ' + esc(h.name) + '</h2>' +
      '<div class="chstats big"><span>السلسلة الحالية<b>' + num(s.streak) + '</b></span><span>أطول سلسلة<b>' + num(s.best) + '</b></span><span>آخر 30 يوم<b>' + num(s.rate + '%') + '</b></span></div>' +
      '<div class="idbox tip"><small>أصوات لهويتك</small><b>🗳️ ' + num(s.votes) + ' مرة صوّتت إنك ' + esc(h.identity ? h.identity.replace(/^أنا /, '') : 'الشخص يلي بدك تصيره') + '</b></div>' +
      '<div class="chain" style="--n:7">' + cells + '</div>' +
      '<p class="muted" style="font-size:12px;margin:6px 0 12px">آخر 5 أسابيع. اضغط على أي يوم لتعدّله: 🟩 عملتها · 🟥 ما عملتها</p>' +
      (h.identity ? '<div class="idbox"><small>هويتك</small><b>' + esc(h.identity) + '</b></div>' : '') +
      (h.stack || h.cue ? '<div class="idbox"><small>خطتك</small><b>' + esc([h.stack, h.cue].filter(Boolean).join('، ')) + '</b></div>' : '') +
      (h.tiny ? '<div class="idbox"><small>نسخة الدقيقتين</small><b>' + esc(h.tiny) + '</b></div>' : '') +
      (h.bundle ? '<div class="idbox"><small>مكافأتك</small><b>' + esc(h.bundle) + '</b></div>' : '') +
      (h.why ? '<div class="idbox"><small>ليش مهمة إلك</small><b>' + esc(h.why) + '</b></div>' : '') +
      (h.time ? '<div class="idbox"><small>التذكير</small><b>⏰ ' + t12(h.time) + (S.notif.on ? '' : ' (التذكيرات مطفية)') + '</b></div>' : '') +
      (h.ifthen ? '<div class="idbox"><small>خطة اللحظة الصعبة</small><b>' + esc(h.ifthen) + '</b></div>' : '') +
      (h.kind === 'quit' && (h.lcue || h.lrew || h.lalt) ? '<div class="loopview"><span><small>الإشارة</small><b>' + (CUES[h.lcue] || '؟') + '</b></span><i>←</i><span class="alt"><small>الروتين الجديد</small><b>' + esc(h.lalt || REPLACE[h.lrew] || '؟') + '</b></span><i>←</i><span><small>المكافأة</small><b>' + (REWARDS[h.lrew] || '؟') + '</b></span></div>' : '') +
      autoBar(s) + levelUpBox(h) + patternBox(h) +
      (h.kind === 'quit' ? '<div class="idbox tip"><small>رغبات قاومتها</small><b>🌊 ' + num(h.urges || 0) + '</b></div><button class="btn ghost" data-act="urge" data-id="' + h.id + '">🌊 عندي رغبة هلق</button>' : '') +
      '<div class="actions2"><button class="btn ghost" data-act="habitEdit" data-id="' + h.id + '">تعديل</button><button class="btn ghost" data-act="habitShare" data-id="' + h.id + '">شارك إنجازك</button></div>' +
      '<button class="btn ghost" data-act="contract" data-id="' + h.id + '">🤝 عقد عادة مع صاحب</button>' +
      '<button class="btn danger" data-act="habitDelete" data-id="' + h.id + '">حذف العادة</button>');
  }

  /* ---------------- challenges view ---------------- */
  function challengesView(page) {
    var cs = S.challenges.filter(function (c) { return !c.archived; });
    var active = cs.filter(function (c) { return todayStr() <= chEnd(c); }), done = cs.filter(function (c) { return todayStr() > chEnd(c); });
    page.innerHTML =
      '<section class="hero"><div class="hero-bg"></div><div class="hero-c"><span class="pill">تحدّى حالك</span><h2>التحديات</h2><div class="hi">أيام محددة، هدف واضح، وسلسلة ما بدك تكسرها</div></div></section>' +
      '<button class="btn" data-act="chNew">+ ابدأ تحدّي</button>' +
      (active.length ? active.map(chCard).join('') : '<div class="card empty">اختار تحدّي جاهز متل "30 يوم بدون سكر"، أو اعمل تحدّي خاص فيك.</div>') +
      (done.length ? '<section class="card"><h3>تحديات خلصت 🏁</h3><div class="list">' + done.map(function (c) {
        var s = chStats(c);
        return '<button class="li dayrow" data-act="chOpen" data-id="' + c.id + '"><div><div class="v">' + c.icon + ' ' + esc(c.title) + '</div><div class="d">' + fmtDate(c.start) + ' · ' + num(c.days) + ' يوم</div></div><span class="score ' + scoreClass(s.rate) + '">' + num(s.rate + '%') + '</span></button>';
      }).join('') + '</div></section>' : '') +
      coachCta('خلّصت التحدي؟ خلّي جورج يكمّل معك', 'حوّل الالتزام لنتيجة حقيقية ببرنامج تدريب وتغذية خاص فيك.');
  }
  function chCard(c) {
    var s = chStats(c), today = todayStr(), started = today >= c.start, v = c.log[today];
    return '<section class="card chcard"><button class="chhead" data-act="chOpen" data-id="' + c.id + '"><span class="chic big">' + c.icon + '</span><div><b>' + esc(c.title) + '</b><small>' +
      (started ? 'اليوم ' + num(chDayNum(c)) + ' من ' + num(c.days) + ' · باقي ' + num(s.left) + ' يوم' : 'بيبلش ' + fmtDate(c.start)) + '</small></div><span class="streak">🔥 ' + num(s.streak) + '</span></button>' +
      (s.missedYesterday && started ? '<div class="warn">⚠️ فوّتت مبارح. القاعدة الذهبية: <b>لا تفوّت مرتين</b>.</div>' : '') + chChain(c) +
      '<div class="chstats"><span>الالتزام <b>' + num(s.rate + '%') + '</b></span><span>أطول سلسلة <b>' + num(s.best) + '</b></span><span>أيام ناجحة <b>' + num(s.wins) + '</b></span></div>' +
      (started ? '<div class="yn wide"><button type="button" class="' + (v === 1 ? 'on yes' : '') + '" data-act="chMark" data-id="' + c.id + '" data-d="' + today + '" data-v="1">✓ التزمت اليوم</button>' +
        '<button type="button" class="' + (v === 0 ? 'on no' : '') + '" data-act="chMark" data-id="' + c.id + '" data-d="' + today + '" data-v="0">✗ ما التزمت</button></div>' : '') + '</section>';
  }
  function chForm(p) {
    p = p || {};
    openSheet('<h2>' + (p.id ? 'تعديل التحدي' : 'تحدّي جديد') + '</h2><form class="form" id="chf">' +
      '<div class="field"><label>الأيقونة</label><div class="chips icons" data-chips="icon">' + ICONS.map(function (i) { return chip(i, i, i === (p.icon || '🎯')); }).join('') + '</div></div>' +
      field('اسم التحدي', '<input name="title" required maxlength="40" value="' + esc(p.title || '') + '" placeholder="مثلاً: شهر بدون سكر">') +
      '<div class="field"><label>نوع التحدي</label>' + chips('kind', { quit: 'بدّي أترك عادة', build: 'بدّي أبني عادة' }, p.kind || 'quit') + '</div>' +
      '<div class="field"><label>المدة (أيام)</label>' + chips('days', CH_DURATIONS, p.days || 30) + '</div>' +
      field('هويتك الجديدة', '<input name="identity" maxlength="80" value="' + esc(p.identity || '') + '" placeholder="أنا شخص ...">') +
      field('خطتك: إمتى ووين وكيف؟', '<textarea name="plan" rows="2" maxlength="160" placeholder="لما ... رح ...">' + esc(p.plan || '') + '</textarea>') +
      '<p class="hint">💡 يلي بيكتب خطة واضحة (شو، إمتى، ووين) احتمال يلتزم أعلى بكتير.</p>' +
      field('تاريخ البداية', '<input name="start" type="date" required value="' + (p.start || todayStr()) + '">') +
      '<button class="btn" type="submit">' + (p.id ? 'حفظ' : 'ابدأ التحدي 🚀') + '</button></form>', function (b) {
      var f = $('#chf', b); bindChips(f);
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var data = { icon: chipVal(f, 'icon') || '🎯', title: f.title.value.trim(), kind: chipVal(f, 'kind') || 'quit', days: +(chipVal(f, 'days') || 30), identity: f.identity.value.trim(), plan: f.plan.value.trim(), start: f.start.value || todayStr(), tip: p.tip || '' };
        if (!data.title) return;
        if (p.id) Object.assign(chById(p.id), data); else S.challenges.push(Object.assign({ id: uid(), log: {} }, data));
        save(); closeSheet(); tab = 'challenges'; render(); toast(p.id ? 'تم الحفظ ✅' : 'بلّش التحدي! 💪');
      });
    });
  }

  /* ---------------- fitness ---------------- */
  var WK_TYPES = { strength: 'قوة 🏋️', cardio: 'كارديو 🏃', walk: 'مشي 🚶', sport: 'رياضة ⚽', mobility: 'مرونة 🧘', rest: 'راحة 😌' };
  function weekDates() {
    var t = todayStr(), dow = parseD(t).getDay(), start = addDays(t, -((dow + 1) % 7)); // week starts Saturday
    var out = []; for (var i = 0; i < 7; i++) out.push(addDays(start, i)); return out;
  }
  function fitView(page) {
    if (!S.profile.trains) {
      page.innerHTML = '<section class="hero"><div class="hero-bg"></div><div class="hero-c"><span class="pill">لياقة</span><h2>جاهز تبلّش تتمرن؟</h2></div></section>' +
        '<div class="card empty">فعّل قسم اللياقة لتسجّل تمارينك وشرب المي ووزنك، وتحسب سعراتك وبروتينك ببلاش.<br><br><button class="btn sm" data-act="enableFit">فعّل قسم اللياقة</button></div>' + coachCta();
      return;
    }
    var t = todayStr(), wk = weekDates(), count = wk.filter(function (d) { var w = S.fit.workouts[d]; return w && w.type !== 'rest'; }).length;
    var tw = S.fit.workouts[t], water = S.fit.water[t] || 0;
    var ws = S.fit.weights.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    page.innerHTML =
      '<section class="hero"><div class="hero-bg"></div><div class="hero-c"><span class="pill">' + num(count) + ' من ' + num(S.fit.weekGoal) + ' تمارين هالأسبوع</span><h2>كل تمرين بيحسب</h2></div></section>' +
      '<section class="card"><h3><span>🗓️ تمارين الأسبوع</span><span class="sub">الهدف ' + num(S.fit.weekGoal) + '</span></h3><div class="week">' +
      wk.map(function (d) { var w = S.fit.workouts[d]; return '<div class="' + (w && w.type !== 'rest' ? 'on' : '') + (d === t ? ' today' : '') + '">' + WD_SHORT[parseD(d).getDay()] + '<b>' + (w ? WK_TYPES[w.type].split(' ')[1] : '·') + '</b></div>'; }).join('') + '</div>' +
      '<div style="margin-top:12px">' + (tw ? '<button class="btn ghost" data-act="logWorkout">✅ ' + WK_TYPES[tw.type] + (tw.min ? ' · ' + num(tw.min) + ' دقيقة' : '') + ' (تعديل)</button>' : '<button class="btn" data-act="logWorkout">+ سجّل تمرين اليوم</button>') + '</div></section>' +
      '<section class="card"><h3><span>💧 المي اليوم</span><span class="sub">' + num(water) + ' / ' + num(S.fit.waterGoal) + ' كاسات</span></h3><div class="water"><div class="glasses">' + glasses(water) + '</div><div class="pm"><button data-act="water" data-v="-1">−</button><button data-act="water" data-v="1">+</button></div></div></section>' +
      '<section class="card"><h3><span>⚖️ الوزن</span><button class="btn sm ghost" data-act="addWeight">+ وزن</button></h3>' +
      (ws.length ? '<div class="stats" style="margin-bottom:8px"><div class="stat"><b>' + num(r1(ws[ws.length - 1].kg)) + '</b><span>الحالي</span></div><div class="stat"><b>' + num(signed(ws[ws.length - 1].kg - ws[0].kg)) + '</b><span>من البداية</span></div><div class="stat"><b>' + num(ws.length) + '</b><span>قراءة</span></div></div>' + weightChart(ws) : '<div class="empty">سجّل وزنك مرة بالأسبوع، الصبح وقبل الأكل.</div>') + '</section>' +
      '<section class="card" id="calc"><h3><span>🧮 حاسبة السعرات والبروتين</span><span class="sub">مجاناً</span></h3>' +
      '<form class="form" id="cf"><div class="field"><label>الجنس</label>' + chips('sex', { m: 'ذكر', f: 'أنثى' }, (S.calc && S.calc.sex) || 'm') + '</div>' +
      '<div class="row2">' + field('العمر', '<input name="age" type="number" inputmode="numeric" min="14" max="90" value="' + ((S.calc && S.calc.age) || '') + '" required>') + field('الطول (سم)', '<input name="h" type="number" inputmode="numeric" min="120" max="230" value="' + ((S.calc && S.calc.h) || '') + '" required>') + '</div>' +
      '<div class="row2">' + field('الوزن (كغ)', '<input name="w" type="number" inputmode="decimal" step="0.1" min="30" max="300" value="' + ((S.calc && S.calc.w) || (ws.length ? ws[ws.length - 1].kg : '')) + '" required>') +
      field('النشاط', '<select name="act"><option value="1.2">قليل (مكتب)</option><option value="1.375">خفيف (1-3 تمارين)</option><option value="1.55" selected>متوسط (3-5 تمارين)</option><option value="1.725">عالي (6-7 تمارين)</option></select>') + '</div>' +
      '<div class="field"><label>هدفك</label>' + chips('goal', { cut: 'خسارة دهون', keep: 'ثبات', bulk: 'بناء عضل' }, (S.calc && S.calc.goal) || 'cut') + '</div>' +
      '<button class="btn" type="submit">احسب</button></form><div id="cres"></div></section>' +
      coachCta('بدك برنامج غذائي وتمرين مفصّل إلك؟', 'الحاسبة بداية. مع جورج بتاخد خطة كاملة ومتابعة أسبوعية لحد ما توصل لهدفك.');
    var f = $('#cf'); bindChips(f);
    if (S.calc && S.calc.act) f.act.value = S.calc.act;
    f.addEventListener('submit', function (e) { e.preventDefault(); calc(f); });
    if (S.calc && S.calc.w) calc(f, true);
  }
  function calc(f, silent) {
    var sex = chipVal(f, 'sex'), age = +f.age.value, h = +f.h.value, w = +f.w.value, act = +f.act.value, goal = chipVal(f, 'goal');
    if (!(age && h && w)) return;
    S.calc = { sex: sex, age: age, h: h, w: w, act: f.act.value, goal: goal }; save();
    var bmr = 10 * w + 6.25 * h - 5 * age + (sex === 'm' ? 5 : -161), tdee = bmr * act;
    var cal = Math.round((goal === 'cut' ? tdee * 0.8 : goal === 'bulk' ? tdee * 1.1 : tdee) / 10) * 10;
    var protein = Math.round(w * (goal === 'cut' ? 2 : 1.8)), water = r1(w * 0.035);
    $('#cres').innerHTML = '<div class="result"><div><b>' + num(cal) + '</b><span>سعرة باليوم</span></div><div><b dir="ltr">' + num(protein) + 'g</b><span>بروتين باليوم</span></div><div><b dir="ltr">' + num(water) + 'L</b><span>مي باليوم</span></div></div>' +
      '<p class="muted" style="font-size:12px;margin:8px 0 0">معدل الحرق اليومي التقريبي ' + num(Math.round(tdee)) + ' سعرة. هي أرقام تقريبية كبداية، والخطة الدقيقة بتختلف من شخص لشخص.</p>';
    if (!silent) $('#cres').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function weightChart(w) {
    if (w.length < 2) return '';
    var W = 340, H = 150, pl = 30, pr = 8, pt = 10, pb = 22;
    var ys = w.map(function (x) { return x.kg; }), min = Math.min.apply(null, ys), max = Math.max.apply(null, ys), padv = Math.max(0.5, (max - min) * 0.15); min -= padv; max += padv;
    var t0 = parseD(w[0].date).getTime(), t1 = parseD(w[w.length - 1].date).getTime(), span = Math.max(1, t1 - t0);
    var X = function (d) { return pl + (parseD(d).getTime() - t0) / span * (W - pl - pr); }, Y = function (v) { return pt + (max - v) / (max - min) * (H - pt - pb); };
    var pts = w.map(function (x) { return X(x.date).toFixed(1) + ',' + Y(x.kg).toFixed(1); }).join(' ');
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" direction="ltr"><text x="' + (pl - 4) + '" y="' + (Y(max - padv) + 4) + '" fill="#777" font-size="10" text-anchor="end">' + r1(max - padv) + '</text><text x="' + (pl - 4) + '" y="' + (Y(min + padv) + 4) + '" fill="#777" font-size="10" text-anchor="end">' + r1(min + padv) + '</text>' +
      '<polyline points="' + pts + '" fill="none" stroke="#ffb800" stroke-width="2.5" stroke-linejoin="round"/>' +
      w.map(function (x) { return '<circle cx="' + X(x.date) + '" cy="' + Y(x.kg) + '" r="3" fill="#000" stroke="#ffb800" stroke-width="2"/>'; }).join('') +
      '<text x="' + pl + '" y="' + (H - 6) + '" fill="#777" font-size="10">' + fmtShort(w[0].date) + '</text><text x="' + (W - pr) + '" y="' + (H - 6) + '" fill="#777" font-size="10" text-anchor="end">' + fmtShort(w[w.length - 1].date) + '</text></svg>';
  }

  /* ---------------- progress & learn ---------------- */
  function levelCard(v) {
    var lv = levelOf(v), pct = lv.to ? Math.round((v - lv.from) / (lv.to - lv.from) * 100) : 100;
    var badges = []; Object.keys(S.badges).forEach(function (id) { var h = hById(id); if (h) S.badges[id].forEach(function (n) { badges.push('<span class="badge">' + h.icon + ' ' + num(n) + '</span>'); }); });
    return '<section class="card level"><div class="lv-top"><span class="lv-ic">' + lv.ic + '</span><div><small>مستواك</small><b>' + lv.name + '</b></div><span class="lv-sh">🛡️ ' + num(S.shields) + '</span></div>' +
      '<div class="t"><i style="width:' + pct + '%"></i></div><small class="muted">' + (lv.to ? 'باقي ' + num(lv.to - v) + ' صوت للمستوى الجاي' : 'وصلت لأعلى مستوى 👑') + ' · كل 7 أيام ورا بعض بتربح 🛡️ يوم حماية (حد أقصى 3)</small>' +
      (badges.length ? '<div class="badges">' + badges.join('') + '</div>' : '') + '</section>';
  }
  function progressView(page) {
    var hs = S.habits.filter(function (h) { return !h.archived; });
    var votes = hs.reduce(function (a, h) { return a + hStats(h).votes; }, 0);
    var days = Math.max(1, daysBetween(S.profile.created, todayStr()) + 1);
    var last7 = 0, due7 = 0;
    for (var i = 0; i < 7; i++) { var d = addDays(todayStr(), -i); habitsDue(d).forEach(function (h) { if (i === 0 && !W(h.log[d])) return; due7++; if (W(h.log[d])) last7++; }); }
    var rate7 = due7 ? Math.round(last7 / due7 * 100) : 0;
    page.innerHTML =
      '<div class="stats"><div class="stat"><b>' + num(votes) + '</b><span>صوت لهويتك 🗳️</span></div><div class="stat"><b>' + num(rate7 + '%') + '</b><span>التزام آخر 7 أيام</span></div><div class="stat"><b>' + num(days) + '</b><span>يوم مع التطبيق</span></div></div>' +
      levelCard(votes) +
      '<section class="card"><h3><span>📋 بطاقة تقييم العادات</span><span class="sub">الوعي قبل التغيير</span></h3><p class="muted" style="font-size:13px;margin:0 0 10px">اكتب شو بتعمل بيومك العادي من الصبح للمسا، وقيّم كل شي: بيقرّبك من الشخص يلي بدك تصيره ولا بيبعدك؟</p>' +
      '<button class="btn sm" data-act="scorecard">' + ((S.scorecard || []).length ? 'افتح بطاقتي (' + S.scorecard.length + ')' : 'ابدأ البطاقة') + '</button></section>' +
      (S.profile.identity && S.profile.identity.length ? '<section class="card"><h3>🪪 الشخص يلي عم تصيره</h3><div class="chips">' + S.profile.identity.map(function (k) { return '<span class="chip on">' + (IDENTITIES[k] || k) + '</span>'; }).join('') + '</div></section>' : '') +
      '<section class="card"><h3>📊 التزامك بكل عادة <span class="sub">آخر 30 يوم</span></h3>' +
      (hs.length ? hs.map(function (h) { var s = hStats(h); return '<div class="hbar"><span class="n">' + h.icon + ' ' + esc(h.name) + '</span><span class="t"><i style="width:' + s.rate + '%"></i></span><em>' + num(s.rate + '%') + '</em></div>'; }).join('') : '<div class="empty">أضف عادات لتشوف تقدّمك هون.</div>') + '</section>' +
      '<section class="card"><h3>📈 قوة 1% <span class="sub">التحسّن المركّب</span></h3>' + compoundChart(days) +
      '<p class="muted" style="font-size:13px;margin:8px 0 0">لو تحسّنت 1% كل يوم، بعد سنة بتكون أحسن بحوالي <b class="gold">37 ضعف</b>. إنت هلق باليوم ' + num(days) + ' من رحلتك.</p></section>' +
      '<div class="section-title"><b>📘 تعلّم: مبادئ العادات الذرية</b></div>' +
      '<div class="learn">' + LAWS.map(function (l, i) { return '<details class="lcard"' + (i === 0 ? ' open' : '') + '><summary><span>' + l[0] + '</span>' + l[1] + '</summary><p>' + l[2] + '</p></details>'; }).join('') + '</div>' +
      '<div class="section-title"><b>📗 تعلّم: قوة العادات</b></div>' +
      '<div class="learn">' + LAWS2.map(function (l) { return '<details class="lcard"><summary><span>' + l[0] + '</span>' + l[1] + '</summary><p>' + l[2] + '</p></details>'; }).join('') + '</div>' +
      '<p class="muted" style="font-size:12px;margin:0">الأفكار مستوحاة من كتابي "العادات الذرية" لجيمس كلير و"قوة العادات" لتشارلز دويغ. ننصحك تقرأهن.</p>' +
      coachCta() +
      '<button class="btn ghost" data-act="shareApp">شارك التطبيق مع صاحبك 🤝</button>';
  }
  function compoundChart(day) {
    var W = 340, H = 150, pl = 8, pr = 8, pt = 12, pb = 22, max = Math.pow(1.01, 365);
    var X = function (d) { return pl + d / 365 * (W - pl - pr); }, Y = function (v) { return pt + (1 - v / max) * (H - pt - pb); };
    var up = [], down = [];
    for (var d = 0; d <= 365; d += 5) { up.push(X(d).toFixed(1) + ',' + Y(Math.pow(1.01, d)).toFixed(1)); down.push(X(d).toFixed(1) + ',' + Y(Math.pow(0.99, d)).toFixed(1)); }
    var cd = Math.min(365, day);
    return '<svg class="compound" viewBox="0 0 ' + W + ' ' + H + '" direction="ltr">' +
      '<polyline points="' + up.join(' ') + '" fill="none" stroke="#25d366" stroke-width="2.5"/><polyline points="' + down.join(' ') + '" fill="none" stroke="#ff5b5b" stroke-width="2" stroke-dasharray="4 3"/>' +
      '<circle cx="' + X(cd) + '" cy="' + Y(Math.pow(1.01, cd)) + '" r="5" fill="#ffb800"/>' +
      '<text x="' + (W - pr) + '" y="' + (pt + 4) + '" fill="#25d366" font-size="11" text-anchor="end">1.01³⁶⁵ = 37.8</text>' +
      '<text x="' + (W - pr) + '" y="' + (H - pb - 4) + '" fill="#ff5b5b" font-size="11" text-anchor="end">0.99³⁶⁵ = 0.03</text>' +
      '<text x="' + pl + '" y="' + (H - 6) + '" fill="#777" font-size="10">اليوم 1</text><text x="' + (W - pr) + '" y="' + (H - 6) + '" fill="#777" font-size="10" text-anchor="end">سنة</text></svg>';
  }

  /* ---------------- sheets & platform ---------------- */
  function openSheet(html, onMount) {
    $('#sheet-body').innerHTML = html; $('#sheet').hidden = false; document.body.style.overflow = 'hidden';
    $('.sheet-panel').scrollTop = 0;
    if (onMount) onMount($('#sheet-body'));
  }
  function closeSheet() { if (urgeTimer) { clearInterval(urgeTimer); urgeTimer = null; } $('#sheet').hidden = true; $('#sheet-body').innerHTML = ''; document.body.style.overflow = ''; }
  function openExternal(url) {
    if (IS_ANDROID_APP && window.GMAndroid.openUrl) { window.GMAndroid.openUrl(url); return; }
    var w = window.open(url, '_blank'); if (!w) location.href = url;
  }
  function downloadText(name, text) {
    if (IS_ANDROID_APP && window.GMAndroid.saveFile) { var where = window.GMAndroid.saveFile(name, text); toast(where ? 'انحفظ الملف في: ' + where : 'تعذّر حفظ الملف'); return; }
    var blob = new Blob([text], { type: 'application/json' });
    if (navigator.canShare && navigator.share) {
      try { var file = new File([blob], name, { type: blob.type }); if (navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).catch(function () {}); return; } } catch (e) {}
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
  }
  function pickFile(accept, cb) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept; inp.style.display = 'none'; document.body.appendChild(inp);
    inp.addEventListener('change', function () { cb(inp.files && inp.files[0]); inp.remove(); }); inp.click();
  }
  function shareText(text) {
    if (navigator.share) { navigator.share({ text: text }).catch(function () {}); return; }
    openExternal('https://wa.me/?text=' + encodeURIComponent(text));
  }
  function keepScroll(fn) { var y = window.scrollY; fn(); window.scrollTo(0, y); }

  var ACTIONS = {
    addHabit: habitPicker,
    habitTpl: function (el) { var t = TEMPLATES[+el.getAttribute('data-i')]; habitForm({ icon: t.icon, name: t.name, kind: t.kind, days: t.days, identity: t.identity, stack: t.stack, cue: t.cue, tiny: t.tiny, keystone: t.c === 'fit' && t.name === 'تمرين', lalt: t.kind === 'quit' ? t.cue : '' }); },
    habitCustom: function () { habitForm({}); },
    habitToggle: function (el) {
      var h = hById(el.getAttribute('data-id')), t = todayStr(); if (!h) return;
      if (W(h.log[t])) delete h.log[t]; else h.log[t] = 1;
      save(); syncReminders();
      if (h.log[t] === 1) celebrate(h, false);
      keepScroll(render);
    },
    habitTiny: function (el, e) {
      if (e) e.stopPropagation();
      var h = hById(el.getAttribute('data-id')), t = todayStr(); if (!h) return;
      h.log[t] = 2; save(); syncReminders(); celebrate(h, true); keepScroll(render);
    },
    urge: function (el, e) { if (e) e.stopPropagation(); var h = hById(el.getAttribute('data-id')); if (h) urgeSheet(h); },
    review: function () { reviewSheet(); },
    scorecard: function () { scorecardSheet(); },
    contract: function (el) {
      var h = hById(el.getAttribute('data-id')); if (!h) return;
      openSheet('<h2>🤝 عقد العادة</h2><p class="muted">الالتزام قدام حدا بيخلي الخسارة مؤلمة، وهاد بيساعدك تكمّل. اختار صاحب يراقبك، وحط "عقوبة" بسيطة إذا قصّرت.</p><form class="form" id="ctf">' +
        field('اسم صاحبك', '<input name="who" required maxlength="30" placeholder="مثلاً: سامر">') +
        field('إذا فوّتت يومين ورا بعض...', '<input name="pen" required maxlength="80" placeholder="بعزمه على قهوة">') +
        '<button class="btn" type="submit">ابعت العقد على واتساب</button></form>', function (b) {
        $('#ctf', b).addEventListener('submit', function (e) {
          e.preventDefault();
          var txt = '🤝 عقد عادة\nأنا ' + S.profile.name + '، ملتزم إني ' + h.icon + ' ' + h.name + (h.time ? ' الساعة ' + t12(h.time) : '') + ' كل يوم.\n' + (h.identity ? '🪪 ' + h.identity + '\n' : '') + 'إذا فوّتت يومين ورا بعض: ' + this.pen.value.trim() + '.\nيا ' + this.who.value.trim() + '، إنت الشاهد. حاسبني 💪\n\n(من تطبيق GM Habits المجاني: ' + SITE + '/#app)';
          closeSheet(); openExternal('https://wa.me/?text=' + encodeURIComponent(txt));
        });
      });
    },
    notifOn: function () { if (S.habits.some(function (h) { return h.time; })) enableNotif(function () { render(); }); else notifSettings(); },
    notifLater: function () { S.notif.hideCard = todayStr(); save(); keepScroll(render); },
    notifSet: function () { notifSettings(); },
    notifOff: function () { disableNotif(); closeSheet(); render(); toast('التذكيرات مطفية'); },
    notifTest: function () { testNotif(); },
    habitOpen: function (el) { var h = hById(el.getAttribute('data-id')); if (h) habitDetail(h); },
    habitCell: function (el) {
      var h = hById(el.getAttribute('data-id')), d = el.getAttribute('data-d'); if (!h) return;
      if (d > todayStr()) return;
      h.log[d] = h.log[d] === 1 ? 0 : h.log[d] === 0 ? undefined : 1;
      if (h.log[d] === undefined) delete h.log[d];
      if (d < h.created) h.created = d;
      save(); syncReminders(); habitDetail(h); if (tab === 'today') keepScroll(render);
    },
    habitEdit: function (el) { var h = hById(el.getAttribute('data-id')); if (h) habitForm(h); },
    habitShare: function (el) {
      var h = hById(el.getAttribute('data-id')); if (!h) return; var s = hStats(h);
      shareText(h.icon + ' ' + h.name + '\n🔥 سلسلة ' + s.streak + ' يوم · التزام ' + s.rate + '%\n' + (h.identity ? '🪪 ' + h.identity + '\n' : '') + '\nعم تابع عاداتي بتطبيق GM Habits المجاني من الكوتش George Mousa 👇\n' + SITE + '/#app');
    },
    habitDelete: function (el) {
      if (!confirm('حذف العادة وكل سجلها؟')) return;
      var id = el.getAttribute('data-id'); S.habits = S.habits.filter(function (x) { return x.id !== id; }); save(); closeSheet(); render();
    },
    chNew: function () {
      openSheet('<h2>اختار تحدّي</h2><div class="presets">' +
        CH_PRESETS.map(function (p, i) { return '<button class="preset" data-act="chPreset" data-i="' + i + '"><span>' + p.icon + '</span><b>' + p.title + '</b><small>' + (p.kind === 'quit' ? 'ترك عادة' : 'بناء عادة') + '</small></button>'; }).join('') +
        '<button class="preset custom" data-act="chCustom"><span>✍️</span><b>تحدّي خاص فيك</b><small>اكتبه بنفسك</small></button></div>');
    },
    chPreset: function (el) { var p = CH_PRESETS[+el.getAttribute('data-i')]; chForm({ icon: p.icon, title: p.title, kind: p.kind, days: p.days, identity: p.identity, plan: p.plan, tip: p.tip }); },
    chCustom: function () { chForm({}); },
    chMark: function (el) {
      var c = chById(el.getAttribute('data-id')); if (!c) return;
      var d = el.getAttribute('data-d'), v = +el.getAttribute('data-v');
      if (c.log[d] === v) delete c.log[d]; else c.log[d] = v;
      save(); var s = chStats(c);
      if (c.log[d] === 1) toast(d === chEnd(c) ? '🏁 خلّصت التحدي! التزامك ' + s.rate + '%' : s.streak > 1 && s.streak % 7 === 0 ? '🔥 ' + s.streak + ' يوم ورا بعض!' : 'صوت جديد لهويتك ✅');
      else if (c.log[d] === 0) toast('مش مشكلة. المهم لا تفوّت مرتين 💪');
      keepScroll(render);
    },
    chOpen: function (el) {
      var c = chById(el.getAttribute('data-id')); if (!c) return; var s = chStats(c);
      openSheet('<h2>' + c.icon + ' ' + esc(c.title) + '</h2>' +
        '<div class="chstats big"><span>الالتزام<b>' + num(s.rate + '%') + '</b></span><span>السلسلة الحالية<b>' + num(s.streak) + '</b></span><span>أطول سلسلة<b>' + num(s.best) + '</b></span></div>' + chChain(c) +
        '<p class="muted" style="font-size:12px;margin:6px 0 12px">من ' + fmtDate(c.start) + ' إلى ' + fmtDate(chEnd(c)) + ' · 🟩 التزمت · 🟥 ما التزمت</p>' +
        (c.identity ? '<div class="idbox"><small>هويتك</small><b>' + esc(c.identity) + '</b></div>' : '') +
        (c.plan ? '<div class="idbox"><small>خطتك</small><b>' + esc(c.plan) + '</b></div>' : '') +
        (c.tip ? '<div class="idbox tip"><small>نصيحة</small><b>' + esc(c.tip) + '</b></div>' : '') +
        '<div class="actions2"><button class="btn ghost" data-act="chEdit" data-id="' + c.id + '">تعديل</button><button class="btn ghost" data-act="chShare" data-id="' + c.id + '">شارك التحدي</button></div>' +
        '<button class="btn danger" data-act="chDelete" data-id="' + c.id + '">حذف التحدي</button>');
    },
    chEdit: function (el) { var c = chById(el.getAttribute('data-id')); if (c) chForm(c); },
    chShare: function (el) {
      var c = chById(el.getAttribute('data-id')); if (!c) return; var s = chStats(c);
      shareText('🎯 تحدّي: ' + c.title + '\n📅 اليوم ' + Math.min(chDayNum(c), c.days) + ' من ' + c.days + '\n🔥 سلسلة ' + s.streak + ' يوم\n\nتحدّاني! نزّل تطبيق GM Habits المجاني من الكوتش George Mousa 👇\n' + SITE + '/#app');
    },
    chDelete: function (el) {
      if (!confirm('حذف التحدي وكل سجله؟')) return;
      var id = el.getAttribute('data-id'); S.challenges = S.challenges.filter(function (x) { return x.id !== id; }); save(); closeSheet(); render();
    },
    water: function (el) {
      var t = todayStr(), n = Math.max(0, (S.fit.water[t] || 0) + +el.getAttribute('data-v'));
      S.fit.water[t] = n; save();
      if (n === S.fit.waterGoal && +el.getAttribute('data-v') > 0) toast('💧 وصلت لهدف المي اليوم!');
      keepScroll(render);
    },
    logWorkout: function () {
      var t = todayStr(), w = S.fit.workouts[t] || {};
      openSheet('<h2>تمرين اليوم</h2><form class="form" id="wf"><div class="field"><label>نوع التمرين</label>' + chips('type', WK_TYPES, w.type || 'strength') + '</div>' +
        field('المدة (دقيقة)', '<input name="min" type="number" inputmode="numeric" min="0" max="400" value="' + (w.min || '') + '" placeholder="45">') +
        '<button class="btn" type="submit">حفظ</button>' + (w.type ? '<button class="btn danger" type="button" data-act="delWorkout">مسح تمرين اليوم</button>' : '') + '</form>', function (b) {
        var f = $('#wf', b); bindChips(f);
        f.addEventListener('submit', function (e) {
          e.preventDefault(); S.fit.workouts[t] = { type: chipVal(f, 'type'), min: +f.min.value || 0 }; save(); closeSheet(); keepScroll(render);
          toast(S.fit.workouts[t].type === 'rest' ? 'الراحة جزء من التمرين 😌' : 'عاش! تمرين جديد بالسجل 💪');
        });
      });
    },
    delWorkout: function () { delete S.fit.workouts[todayStr()]; save(); closeSheet(); render(); },
    addWeight: function () {
      openSheet('<h2>سجّل وزنك</h2><form class="form" id="wtf"><div class="row2">' + field('الوزن (كغ)', '<input name="kg" type="number" inputmode="decimal" step="0.1" min="30" max="300" required>') +
        field('التاريخ', '<input name="date" type="date" value="' + todayStr() + '" max="' + todayStr() + '" required>') + '</div><button class="btn" type="submit">حفظ</button></form>', function (b) {
        var f = $('#wtf', b);
        f.addEventListener('submit', function (e) {
          e.preventDefault(); var kg = parseFloat(f.kg.value), d = f.date.value || todayStr(); if (!(kg > 0)) return;
          S.fit.weights = S.fit.weights.filter(function (x) { return x.date !== d; }); S.fit.weights.push({ date: d, kg: kg }); save(); closeSheet(); render(); toast('تم ✅');
        });
      });
    },
    enableFit: function () { S.profile.trains = true; save(); render(); },
    coach: function () { openExternal(waLink('مرحبا كوتش جورج 👋 أنا ' + (S.profile ? S.profile.name : '') + '، جيت من تطبيق GM Habits ومهتم بالتدريب أونلاين.')); },
    shareApp: function () { shareText('عم استخدم تطبيق GM Habits المجاني لبناء عادات أحسن وتحديات متل 30 يوم بدون سكر 💪\nنزّله من هون 👇\n' + SITE + '/#app'); },
    settings: function () {
      var p = S.profile;
      openSheet('<h2>الإعدادات</h2><form class="form" id="sf">' + field('الاسم', '<input name="name" required value="' + esc(p.name) + '">') +
        '<div class="field"><label>الهوية يلي عم تبنيها</label><div class="chips" data-chips="identity" data-multi>' + Object.keys(IDENTITIES).map(function (k) { return chip(k, IDENTITIES[k], (p.identity || []).indexOf(k) >= 0); }).join('') + '</div></div>' +
        '<div class="field"><label>قسم اللياقة</label>' + chips('trains', { 1: 'مفعّل', 0: 'مخفي' }, p.trains ? 1 : 0) + '</div>' +
        '<div class="row2">' + field('هدف المي (كاسات)', '<input name="waterGoal" type="number" min="4" max="16" value="' + S.fit.waterGoal + '">') + field('تمارين بالأسبوع', '<input name="weekGoal" type="number" min="1" max="7" value="' + S.fit.weekGoal + '">') + '</div>' +
        '<button class="btn" type="submit">حفظ</button>' +
        '<button class="btn ghost" type="button" data-act="notifSet">🔔 التذكيرات ' + (S.notif.on ? '(مفعّلة)' : '(مطفية)') + '</button>' +
        '<div class="actions2"><button class="btn ghost" type="button" data-act="export">نسخة احتياطية</button><button class="btn ghost" type="button" data-act="import">استرجاع نسخة</button></div>' +
        '<button class="btn ghost" type="button" data-act="coach">تواصل مع الكوتش جورج</button>' +
        '<button class="btn ghost" type="button" data-act="site">موقع George Mousa</button>' +
        '<button class="btn danger" type="button" data-act="reset">مسح كل البيانات</button>' +
        '<p class="muted" style="margin:0;font-size:12px;text-align:center">بياناتك محفوظة على جهازك. إذا فعّلت التذكيرات بننحفظ بس أوقات التذكير وأسماء العادات لنبعتلك الإشعار.<br>GM Habits v3.1 · مجاني من George Mousa Online Coaching</p></form>', function (b) {
        var f = $('#sf', b); bindChips(f);
        f.addEventListener('submit', function (e) {
          e.preventDefault(); p.name = f.name.value.trim(); p.identity = chipVals(f, 'identity'); p.trains = chipVal(f, 'trains') === '1';
          S.fit.waterGoal = Math.max(4, +f.waterGoal.value || 8); S.fit.weekGoal = Math.max(1, Math.min(7, +f.weekGoal.value || 4));
          save(); closeSheet(); render(); toast('تم الحفظ ✅');
        });
      });
    },
    site: function () { openExternal(SITE); },
    export: function () { downloadText('GM_Habits_' + todayStr() + '.json', JSON.stringify({ app: 'gm-habits', v: 1, exported: new Date().toISOString(), state: S })); },
    import: function () {
      pickFile('application/json,.json', function (file) {
        if (!file) return; var r = new FileReader();
        r.onload = function () {
          try { var d = JSON.parse(r.result); if (!d || d.app !== 'gm-habits' || !d.state) throw 0; S = Object.assign(blank(), d.state); S.fit = Object.assign(blank().fit, S.fit || {}); save(); closeSheet(); tab = 'today'; render(); toast('تم استرجاع بياناتك ✅'); }
          catch (e) { toast('الملف غير صالح'); }
        };
        r.readAsText(file);
      });
    },
    reset: function () { if (!confirm('متأكد؟ رح ينمسح كل شي.')) return; S = blank(); save(); closeSheet(); render(); }
  };

  window.gmBack = function () {
    if (!$('#sheet').hidden) { closeSheet(); return true; }
    if (S.profile && tab !== 'today') { tab = 'today'; render(); return true; }
    return false;
  };

  if (S.profile) applyShields();
  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !IS_ANDROID_APP) navigator.serviceWorker.register('sw.js').catch(function () {});
  syncReminders();
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && S.profile) { var was = S.seen; applyShields(); if (was !== S.seen) render(); syncReminders(); } });
})();
