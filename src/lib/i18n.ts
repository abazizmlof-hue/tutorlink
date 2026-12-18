export type Lang = "ar" | "fr" | "en";

export function pickName(
  item: { nameAr: string; nameFr: string; nameEn: string } | null | undefined,
  lang: Lang
): string {
  if (!item) return "";
  if (lang === "fr") return item.nameFr || item.nameAr;
  if (lang === "en") return item.nameEn || item.nameAr;
  return item.nameAr;
}

export const DAY_LABELS: Record<string, Record<Lang, string>> = {
  SATURDAY: { ar: "السبت", fr: "Samedi", en: "Saturday" },
  SUNDAY: { ar: "الأحد", fr: "Dimanche", en: "Sunday" },
  MONDAY: { ar: "الاثنين", fr: "Lundi", en: "Monday" },
  TUESDAY: { ar: "الثلاثاء", fr: "Mardi", en: "Tuesday" },
  WEDNESDAY: { ar: "الأربعاء", fr: "Mercredi", en: "Wednesday" },
  THURSDAY: { ar: "الخميس", fr: "Jeudi", en: "Thursday" },
  FRIDAY: { ar: "الجمعة", fr: "Vendredi", en: "Friday" },
};

export const DAY_ORDER = [
  "SATURDAY",
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
] as const;

export const BOOKING_STATUS_LABELS: Record<string, Record<Lang, string>> = {
  OPEN: { ar: "متاح للتسجيل", fr: "Places disponibles", en: "Open for enrollment" },
  LIMITED: { ar: "أماكن محدودة", fr: "Places limitées", en: "Limited seats" },
  FULL: { ar: "الفوج مكتمل (معلن فقط)", fr: "Complet (informatif)", en: "Full (schedule only)" },
};

export const AVAILABILITY_LABELS: Record<string, Record<Lang, string>> = {
  AVAILABLE: { ar: "متاح لاستقبال التلاميذ", fr: "Disponible", en: "Available" },
  LIMITED: { ar: "متاح بأماكن محدودة", fr: "Disponibilité limitée", en: "Limited availability" },
  UNAVAILABLE: { ar: "غير متاح حالياً", fr: "Indisponible", en: "Unavailable" },
};

export const TEACHING_MODE_LABELS: Record<string, Record<Lang, string>> = {
  IN_PERSON: { ar: "حضوري", fr: "En présentiel", en: "In-person" },
  ONLINE: { ar: "عن بعد", fr: "En ligne", en: "Online" },
  BOTH: { ar: "حضوري وعن بعد", fr: "Présentiel & En ligne", en: "In-person & Online" },
};

export const LESSON_TYPE_LABELS: Record<string, Record<Lang, string>> = {
  INDIVIDUAL: { ar: "دروس فردية", fr: "Cours individuels", en: "Individual" },
  GROUP: { ar: "أفواج صغيرة", fr: "En groupe", en: "Small groups" },
  BOTH: { ar: "فردي وأفواج", fr: "Individuel & Groupe", en: "Individual & Group" },
};

export const SUB_STATUS_LABELS: Record<string, Record<Lang, string>> = {
  ACTIVE: { ar: "نشط", fr: "Actif", en: "Active" },
  PENDING: { ar: "قيد الانتظار", fr: "En attente", en: "Pending" },
  EXPIRED: { ar: "منتهي", fr: "Expiré", en: "Expired" },
  SUSPENDED: { ar: "موقوف", fr: "Suspendu", en: "Suspended" },
  NONE: { ar: "بدون اشتراك", fr: "Aucun", en: "None" },
  TRIAL: { ar: "تجربة مجانية", fr: "Essai gratuit", en: "Free trial" },
};

export const DICT: Record<
  Lang,
  {
    brand: string;
    tagline: string;
    nav: {
      home: string;
      search: string;
      joinTeacher: string;
      signIn: string;
      signUp: string;
      signOut: string;
      teacherDashboard: string;
      ownerDashboard: string;
      notifications: string;
    };
    hero: {
      badge: string;
      title: string;
      subtitle: string;
      ctaSearch: string;
      ctaJoin: string;
    };
    search: {
      title: string;
      subject: string;
      allSubjects: string;
      level: string;
      allLevels: string;
      year: string;
      allYears: string;
      wilaya: string;
      allWilayas: string;
      commune: string;
      allCommunes: string;
      keyword: string;
      keywordPlaceholder: string;
      searchBtn: string;
      resetBtn: string;
      noResults: string;
      viewProfile: string;
      reviewsCount: string;
    };
  }
> = {
  ar: {
    brand: "TutorLink",
    tagline: "منصة ربط أساتذة الدروس الخصوصية بالتلاميذ وأوليائهم في الجزائر",
    nav: {
      home: "الرئيسية",
      search: "البحث عن أستاذ",
      joinTeacher: "انضم كأستاذ",
      signIn: "تسجيل الدخول",
      signUp: "إنشاء حساب",
      signOut: "تسجيل الخروج",
      teacherDashboard: "لوحة الأستاذ",
      ownerDashboard: "لوحة الأونر",
      notifications: "الإشعارات",
    },
    hero: {
      badge: "المنصة التعليمية الأولى للدروس الخصوصية في الجزائر",
      title: "اعثر على الأستاذ المناسب لنجاحك الدراسي بسهولة وثقة",
      subtitle:
        "ابحث حسب المادة، الطور والسنة الدراسية، والولاية والبلدية. تصفح جداول الحصص الأسبوعية، تقييمات التلاميذ الموثوقة، وتواصل مباشرة مع أفضل الأساتذة.",
      ctaSearch: "ابحث عن أستاذ الآن",
      ctaJoin: "انضم كأستاذ",
    },
    search: {
      title: "ابحث عن أستاذك في 58 ولاية",
      subject: "المادة الدراسية",
      allSubjects: "كل المواد",
      level: "المستوى التعليمي",
      allLevels: "كل المستويات",
      year: "السنة الدراسية",
      allYears: "كل السنوات",
      wilaya: "الولاية",
      allWilayas: "كل الولايات",
      commune: "البلدية",
      allCommunes: "كل البلديات",
      keyword: "بحث بالاسم",
      keywordPlaceholder: "اسم الأستاذ أو التخصص...",
      searchBtn: "بحث عن الأساتذة",
      resetBtn: "إعادة ضبط",
      noResults: "لم يتم العثور على أساتذة مطابقين لخيارات البحث الحالية.",
      viewProfile: "عرض الملف الشخصي",
      reviewsCount: "تقييم",
    },
  },
  fr: {
    brand: "TutorLink",
    tagline: "Relier les enseignants particuliers aux élèves et parents en Algérie",
    nav: {
      home: "Accueil",
      search: "Rechercher",
      joinTeacher: "Devenir enseignant",
      signIn: "Connexion",
      signUp: "Inscription",
      signOut: "Déconnexion",
      teacherDashboard: "Espace Enseignant",
      ownerDashboard: "Console Owner",
      notifications: "Notifications",
    },
    hero: {
      badge: "Plateforme éducative de cours particuliers en Algérie",
      title: "Trouvez le bon professeur pour votre réussite scolaire",
      subtitle:
        "Filtrez par matière, niveau, année scolaire, wilaya et commune. Consultez les emplois du temps hebdomadaires et les avis vérifiés.",
      ctaSearch: "Trouver un professeur",
      ctaJoin: "Devenir enseignant",
    },
    search: {
      title: "Recherche avancée dans 58 wilayas",
      subject: "Matière",
      allSubjects: "Toutes les matières",
      level: "Niveau",
      allLevels: "Tous les niveaux",
      year: "Année scolaire",
      allYears: "Toutes les années",
      wilaya: "Wilaya",
      allWilayas: "Toutes les wilayas",
      commune: "Commune",
      allCommunes: "Toutes les communes",
      keyword: "Nom",
      keywordPlaceholder: "Nom du professeur...",
      searchBtn: "Rechercher",
      resetBtn: "Réinitialiser",
      noResults: "Aucun professeur trouvé pour ces critères.",
      viewProfile: "Voir le profil",
      reviewsCount: "avis",
    },
  },
  en: {
    brand: "TutorLink",
    tagline: "Connecting private tutors with students and parents across Algeria",
    nav: {
      home: "Home",
      search: "Find Tutors",
      joinTeacher: "Join as a Teacher",
      signIn: "Sign In",
      signUp: "Sign Up",
      signOut: "Sign Out",
      teacherDashboard: "Teacher Dashboard",
      ownerDashboard: "Owner Dashboard",
      notifications: "Notifications",
    },
    hero: {
      badge: "Algeria's Private Tutoring & Schedule Directory",
      title: "Find the Right Private Tutor by Subject, Level & Wilaya",
      subtitle:
        "Search across all 58 Algerian wilayas, view verified student reviews, inspect weekly schedules, and contact teachers directly.",
      ctaSearch: "Search Tutors",
      ctaJoin: "Join as a Teacher",
    },
    search: {
      title: "Find Tutors Across 58 Wilayas",
      subject: "Subject",
      allSubjects: "All Subjects",
      level: "Education Level",
      allLevels: "All Levels",
      year: "School Year",
      allYears: "All Years",
      wilaya: "Wilaya",
      allWilayas: "All Wilayas",
      commune: "Commune",
      allCommunes: "All Communes",
      keyword: "Keyword",
      keywordPlaceholder: "Teacher name or specialty...",
      searchBtn: "Search Tutors",
      resetBtn: "Reset",
      noResults: "No active teachers matched your selected filters.",
      viewProfile: "View Profile",
      reviewsCount: "reviews",
    },
  },
};
