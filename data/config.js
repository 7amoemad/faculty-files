/* ============================================================
   إعدادات الموقع — عدّل من هنا بس
   ============================================================ */
window.SITE_CONFIG = {

  /* اسم الكلية زي ما يظهر فوق */
  facultyAr: "كلية الحاسبات",
  facultyEn: "Faculty of Computers",

  /* اسم الريبو على GitHub: "اسم-حسابك/اسم-الريبو"
     سيبها فاضية "" وانت شغال على النسخة التجريبية على جهازك.
     أول ما تحطها، الموقع هيقرأ الملفات من الريبو أوتوماتيك. */
  repo: "7amoemad/faculty-files",
  branch: "main",

  /* اسم الفولدر اللي فيه الملفات (متغيّرهاش) */
  filesRoot: "files",

  /* المواد اللي تظهر في الموقع. الترتيب هنا هو ترتيب ظهورها.
     key = اسم الفولدر اللي هتحط فيه ملفات المادة جوه files
     عايز تضيف مادة؟ ضيف سطر زي اللي تحت واعمل فولدر بنفس الـ key. */
  courses: [
    { key: "computer-systems",       ar: "نظم الحاسب",            en: "Computer Systems",            code: "CS" },
    { key: "linear-algebra",         ar: "الجبر الخطي",           en: "Linear Algebra",              code: "MA" },
    { key: "critical-thinking",      ar: "التفكير الناقد",        en: "Critical Thinking",           code: "" },
    { key: "data-science",           ar: "مقدمة في علم البيانات", en: "Introduction to Data Science", code: "DS" },
    { key: "probability-statistics", ar: "الاحتمالات والإحصاء",   en: "Probability and Statistics",   code: "ST" }
  ]
};
