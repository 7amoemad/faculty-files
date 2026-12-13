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

  /* أسماء المواد بالعربي. المفتاح = اسم الفولدر جوه files
     لو مادة مش موجودة هنا، هيظهر اسمها زي اسم الفولدر. */
  courseNames: {
    "data-science":          { ar: "مقدمة في علم البيانات", en: "Introduction to Data Sciences", code: "DS" },
    "programming-1":         { ar: "برمجة 1",                en: "Programming 1",               code: "CS" },
    "discrete-math":         { ar: "رياضيات متقطعة",         en: "Discrete Mathematics",        code: "MA" },
    "computer-organization": { ar: "تنظيم الحاسب",          en: "Computer Organization",       code: "CS" }
  }
};
