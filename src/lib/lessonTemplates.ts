export interface TemplateSlideSeed {
  layout: string;
  duration: number;
  title: string;
  subtitle: string;
  icon: string;
  speaker_notes: string;
  content: Record<string, unknown>;
}

export interface LessonTemplate {
  id: string;
  emoji: string;
  name: string;
  subject: string;
  grade: string;
  surface: "whiteboard" | "chalkboard" | "cinema";
  desc: string;
  slides: TemplateSlideSeed[];
}

export const LESSON_TEMPLATES: LessonTemplate[] = [
  {
    id: "geo-pro",
    emoji: "🌍",
    name: "قالب الجغرافيا والخرائط",
    subject: "دراسات اجتماعية",
    grade: "الثالث الإعدادي",
    surface: "cinema",
    desc: "غلاف + تضاريس + مقارنة قارات + أرقام + سؤال خريطة",
    slides: [
      {
        layout: "cover",
        duration: 5,
        title: "درس الجغرافيا الجديد",
        subtitle: "دراسات اجتماعية • شرح مبسط بالخرائط",
        icon: "globe",
        speaker_notes: "أهلاً بكم يا أبطال! النهاردة هنفهم الدرس ونحفظ كل التضاريس والمواقع بسهولة.",
        content: { customIcon: "globe" },
      },
      {
        layout: "bullets",
        duration: 7,
        title: "الموقع الفلكي والجغرافي",
        subtitle: "أهم النقاط المتوقعة في الامتحان",
        icon: "compass",
        speaker_notes: "ركز على الحدود الشمالية والجنوبية والشرقية والغربية لأنها أساس سؤال الخريطة.",
        content: {
          customIcon: "compass",
          bullets: [
            "الموقع الجغرافي والحدود الطبيعية",
            "أهم البحار والمحيطات والمضايق",
            "أهمية الموقع الاستراتيجية والاقتصادية",
          ],
        },
      },
      {
        layout: "compare",
        duration: 8,
        title: "مقارنة سريعة للامتحان",
        subtitle: "الفرق بين الإقليمين",
        icon: "scale",
        speaker_notes: "المقارنة دي بتيجي دايماً في الامتحان، احفظ الفروق الأساسية بين العمودين.",
        content: {
          customIcon: "mountain",
          rightTitle: "السهول الفيضية",
          rightItems: ["كونتها الأنهار", "تربة خصبة صالحة للزراعة", "تركز سكاني عالٍ"],
          leftTitle: "السهول الساحلية",
          leftItems: ["تطل على البحار والمحيطات", "تضيق عند اقتراب الجبال", "أهمية تجارية وموانئ"],
        },
      },
      {
        layout: "quiz",
        duration: 7,
        title: "سؤال محافظات متوقع",
        subtitle: "اختبر فهمك يا بطل",
        icon: "target",
        speaker_notes: "وقف الفيديو ثانية وجاوب قبل ما تظهر الإجابة الصحيحة!",
        content: {
          customIcon: "target",
          quizQ: "أي من الظواهر الآتية تُعد من السهول الفيضية الخصبة؟",
          quizOpts: ["السهول المكونة بفعل الأنهار", "السهول الصخرية الصحراوية", "القمم الجبلية الجليدية"],
          quizCorrect: 0,
        },
      },
    ],
  },
  {
    id: "history-pro",
    emoji: "📜",
    name: "قالب التاريخ والأحداث",
    subject: "تاريخ",
    grade: "الثالث الإعدادي",
    surface: "chalkboard",
    desc: "غلاف + تسلسل زمني + أسباب ونتائج + سؤال امتحان",
    slides: [
      {
        layout: "cover",
        duration: 5,
        title: "درس التاريخ الجديد",
        subtitle: "الأحداث والتواريخ بأسلوب القصة",
        icon: "pyramid",
        speaker_notes: "التاريخ مش حفظ، التاريخ قصة ممتعة هنربط فيها الأسباب بالنتائج.",
        content: { customIcon: "pyramid" },
      },
      {
        layout: "timeline",
        duration: 8,
        title: "التسلسل الزمني للأحداث",
        subtitle: "رتّب الأحداث في ذهنك",
        icon: "clock",
        speaker_notes: "احفظ الترتيب الزمني ده لأنه بيسهّل عليك أي سؤال «رتب الأحداث من الأقدم للأحدث».",
        content: {
          customIcon: "scroll",
          steps: [
            "البداية والتمهيد للحدث التاريخي",
            "نقطة التحول والمعركة أو القرار الفاصل",
            "النتائج المباشرة وتأثيرها على مصر",
            "الدرس المستفاد والوضع الجديد",
          ],
        },
      },
      {
        layout: "compare",
        duration: 7,
        title: "بم تفسر vs ما النتائج المترتبة؟",
        subtitle: "مفتاح تقفيل أسئلة التاريخ",
        icon: "scale",
        speaker_notes: "خلي بالك دايماً من الفرق بين السبب (بم تفسر) والنتيجة (ما النتائج).",
        content: {
          customIcon: "scale",
          rightTitle: "الأسباب (بم تفسر)",
          rightItems: ["السبب السياسي الأول", "السبب الاقتصادي المباشر"],
          leftTitle: "النتائج المترتبة",
          leftItems: ["النتيجة الأولى على الدولة", "التغيير الاجتماعي والاقتصادي"],
        },
      },
      {
        layout: "quiz",
        duration: 6,
        title: "اختبر ذاكرتك التاريخية",
        subtitle: "سؤال امتحان",
        icon: "target",
        speaker_notes: "فكر كويس في الترتيب الزمني قبل ما تختار!",
        content: {
          customIcon: "target",
          quizQ: "ما العامل الأساسي الذي أدى إلى تحول مجرى الأحداث في الدرس؟",
          quizOpts: ["العامل الأول", "العامل الثاني الصحيح", "العامل الثالث"],
          quizCorrect: 1,
        },
      },
    ],
  },
  {
    id: "science-pro",
    emoji: "🧪",
    name: "قالب العلوم والتجارب",
    subject: "علوم",
    grade: "الثاني الإعدادي",
    surface: "whiteboard",
    desc: "غلاف + قانون/قاعدة + خطوات التجربة + سؤال تطبيقي",
    slides: [
      {
        layout: "cover",
        duration: 5,
        title: "درس العلوم الجديد",
        subtitle: "فهم علمي وتجارب عملية مبسطة",
        icon: "atom",
        speaker_notes: "أهلاً بعلماء المستقبل! النهاردة هنفهم الظاهرة العلمية ونجربها خطوة بخطوة.",
        content: { customIcon: "atom" },
      },
      {
        layout: "rule",
        duration: 7,
        title: "القانون العلمي الأساسي",
        subtitle: "احفظ العلاقة والوحدات",
        icon: "flask",
        speaker_notes: "القانون ده مفتاح حل كل المسائل في الوحدة، ركز في وحدة القياس.",
        content: {
          customIcon: "flask",
          ruleMain: "السرعة = المسافة ÷ الزمن",
          ruleSub: "وحدة القياس: متر / ثانية (م/ث) أو كم / ساعة",
        },
      },
      {
        layout: "timeline",
        duration: 7,
        title: "خطوات التجربة والاستنتاج",
        subtitle: "الملاحظة ← الاستنتاج",
        icon: "microscope",
        speaker_notes: "امشي مع التجربة خطوة خطوة عشان تستنتج القاعدة بنفسك.",
        content: {
          customIcon: "microscope",
          steps: [
            "تجهيز الأدوات والمواد المطلوبة",
            "تنفيذ الخطوة العملية بدقة",
            "تسجيل الملاحظة العلمية",
            "الاستنتاج النهائي للقاعدة",
          ],
        },
      },
      {
        layout: "quiz",
        duration: 7,
        title: "مسألة تطبيقية سريعة",
        subtitle: "اختبر فهمك للقانون",
        icon: "target",
        speaker_notes: "عوّض في القانون مباشرة واختار الإجابة الصح!",
        content: {
          customIcon: "target",
          quizQ: "جسم يقطع مسافة 100 متر في 5 ثوانٍ، تكون سرعته:",
          quizOpts: ["20 م/ث", "50 م/ث", "500 م/ث"],
          quizCorrect: 0,
        },
      },
    ],
  },
  {
    id: "math-pro",
    emoji: "📐",
    name: "قالب الرياضيات والهندسة",
    subject: "رياضيات",
    grade: "الأول الثانوي",
    surface: "chalkboard",
    desc: "غلاف + القاعدة الذهبية + خطوات الحل + تمرين سريع",
    slides: [
      {
        layout: "cover",
        duration: 5,
        title: "درس الرياضيات الجديد",
        subtitle: "فهم القوانين وحل المسائل بأسهل خطوات",
        icon: "triangle",
        speaker_notes: "الرياضيات لعبة ذكاء! بمجرد ما تفهم الفكرة الأساسية هتحل أي مسألة في ثواني.",
        content: { customIcon: "triangle" },
      },
      {
        layout: "rule",
        duration: 7,
        title: "النظرية / القانون الذهبي",
        subtitle: "احفظ الصيغة الأساسية",
        icon: "calculator",
        speaker_notes: "اكتب القانون ده في كشكول القوانين بتاعك عشان هنطبّق عليه فوراً.",
        content: {
          customIcon: "calculator",
          ruleMain: "أ² + ب² = جـ²",
          ruleSub: "مربع الوتر يساوي مجموع مربعي ضلعي القائمة",
        },
      },
      {
        layout: "timeline",
        duration: 8,
        title: "مثال محلول خطوة بخطوة",
        subtitle: "طريقة الحل النموذجية في الامتحان",
        icon: "ruler",
        speaker_notes: "اتعود تكتب المعطيات الأول ثم القانون ثم التعويض عشان تاخد الدرجة النهائية.",
        content: {
          customIcon: "ruler",
          steps: [
            "المعطيات: أ = 3 سم ، ب = 4 سم",
            "نكتب القانون: جـ² = أ² + ب²",
            "التعويض: جـ² = 9 + 16 = 25",
            "الناتج النهائي: جـ = 5 سم",
          ],
        },
      },
      {
        layout: "quiz",
        duration: 7,
        title: "تمرين سريع للبطل",
        subtitle: "حلها في 10 ثواني",
        icon: "target",
        speaker_notes: "جرب تحسبها ذهنياً قبل ما تختار!",
        content: {
          customIcon: "target",
          quizQ: "في مثلث قائم ضلعاه 6 سم و 8 سم، يكون طول الوتر:",
          quizOpts: ["10 سم", "12 سم", "14 سم"],
          quizCorrect: 0,
        },
      },
    ],
  },
  {
    id: "english-pro",
    emoji: "💬",
    name: "قالب اللغة الإنجليزية",
    subject: "لغة إنجليزية",
    grade: "تأسيس ومناهج",
    surface: "whiteboard",
    desc: "غلاف + قاعدة Grammar + مقارنة أزمنة + سؤال اختياري",
    slides: [
      {
        layout: "cover",
        duration: 5,
        title: "English Grammar & Speaking",
        subtitle: "شرح مبسط بالأمثلة العملية",
        icon: "book",
        speaker_notes: "النهاردة هنفهم القاعدة دي بطريقة بسيطة وهنعرف نستخدمها في الكلام والامتحان.",
        content: { customIcon: "chat" },
      },
      {
        layout: "rule",
        duration: 7,
        title: "القاعدة الأساسية (Structure)",
        subtitle: "التكوين الصحيح للجملة",
        icon: "star",
        speaker_notes: "ركز في ترتيب الكلمات ده لأنه أساس الجملة السليمة.",
        content: {
          customIcon: "book",
          ruleMain: "Subject + Verb + Object",
          ruleSub: "مثال: She studies English every day.",
        },
      },
      {
        layout: "compare",
        duration: 8,
        title: "الفرق بين الاستخدامين",
        subtitle: "متى نستخدم كل صيغة؟",
        icon: "scale",
        speaker_notes: "الفرق بسيط جداً، بص على الكلمات الدالة في كل عمود.",
        content: {
          customIcon: "scale",
          rightTitle: "Present Simple",
          rightItems: ["للعادات والحقائق اليومية", "always / usually / every day"],
          leftTitle: "Present Continuous",
          leftItems: ["لحدث مستمر الآن", "now / look / at the moment"],
        },
      },
      {
        layout: "quiz",
        duration: 6,
        title: "Quick Check Quiz",
        subtitle: "Choose the correct answer",
        icon: "target",
        speaker_notes: "بص على كلمة now في آخر الجملة عشان تختار الزمن الصح!",
        content: {
          customIcon: "target",
          quizQ: "Listen! The teacher ........ the lesson now.",
          quizOpts: ["explains", "is explaining", "explained"],
          quizCorrect: 1,
        },
      },
    ],
  },
  {
    id: "revision-pro",
    emoji: "🏆",
    name: "مراجعة ليلة الامتحان",
    subject: "مراجعة نهائية",
    grade: "جميع الصفوف",
    surface: "cinema",
    desc: "غلاف + أهم الأرقام + القاعدة الذهبية + 2 سؤال متوقع",
    slides: [
      {
        layout: "cover",
        duration: 5,
        title: "مراجعة ليلة الامتحان الشاملة",
        subtitle: "أهم النقاط والأسئلة المتوقعة في دقائق",
        icon: "trophy",
        speaker_notes: "أهلاً يا أبطال! المراجعة دي فيها الخلاصة اللي هتدخل بيها الامتحان وإنت مطمن 100%.",
        content: { customIcon: "trophy" },
      },
      {
        layout: "stats",
        duration: 7,
        title: "أرقام وحقائق لازم تحفظها",
        subtitle: "خلاصة الوحدة",
        icon: "chart",
        speaker_notes: "دي أهم الأرقام والنسب اللي بتيجي في أسئلة أكمل واختياري.",
        content: {
          customIcon: "chart",
          stats: [
            { value: "100%", label: "تركيز على أسئلة المحافظات" },
            { value: "3", label: "قواعد ذهبية للحل السريع" },
            { value: "10 د", label: "وقت المراجعة الكاملة" },
          ],
        },
      },
      {
        layout: "bullets",
        duration: 7,
        title: "أشهر أخطاء الطلاب (احذر منها!)",
        subtitle: "تريكات الامتحان",
        icon: "bulb",
        speaker_notes: "خلي بالك من التريكات دي عشان ما تضيعش ولا نص درجة!",
        content: {
          customIcon: "bulb",
          bullets: [
            "اقرأ رأس السؤال للآخر قبل ما تختار",
            "فرّق بين المطلوب الأول والتاني في المقارنة",
            "راجع إجاباتك قبل التسليم بـ 5 دقائق",
          ],
        },
      },
      {
        layout: "quiz",
        duration: 7,
        title: "سؤال المتفوقين (1)",
        subtitle: "متوقع بقوة في الامتحان",
        icon: "target",
        speaker_notes: "لو جاوبت السؤال ده صح يبقى إنت جاهز تقفّل الامتحان!",
        content: {
          customIcon: "target",
          quizQ: "اكتب هنا أهم سؤال متوقع في مراجعتك:",
          quizOpts: ["الاختيار الأول", "الاختيار الثاني", "الاختيار الثالث"],
          quizCorrect: 0,
        },
      },
    ],
  },
];
