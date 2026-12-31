import type { Locale } from "./config";

const en = {
  goal: "What do you want to work on?", level: "Level", all: "All", quick: "Ready-made workouts",
  add: "+ Add", added: "✓ Added", details: "Try / details", mine: "My workout", edit: "Edit", hide: "Hide",
  emptyHint: "Add exercises, or tap a ready-made workout.", none: "No exercises match. Clear a filter.",
  back: "← Exercises", how: "How to", cues: "Focus", why: "Benefits", upNext: "Up next",
  startsIn: (n: number) => `Starts in ${n}s`, wait: "Wait", resume: "Continue", finished: "Workout finished. Well done!",
};
const he: typeof en = {
  goal: "על מה תרצו לעבוד?", level: "רמה", all: "הכול", quick: "אימונים מוכנים",
  add: "+ הוספה", added: "✓ נוסף", details: "פרטים וניסיון", mine: "האימון שלי", edit: "עריכה", hide: "הסתרה",
  emptyHint: "הוסיפו תרגילים, או בחרו אימון מוכן.", none: "אין תרגילים מתאימים. נקו סינון.",
  back: "→ לתרגילים", how: "איך מבצעים", cues: "דגשים", why: "יתרונות", upNext: "הבא בתור",
  startsIn: (n) => `מתחיל בעוד ${n} שנ׳`, wait: "חכו", resume: "המשיכו", finished: "האימון הושלם. כל הכבוד!",
};
export const uxText: Record<Locale, typeof en> = { en, he };
