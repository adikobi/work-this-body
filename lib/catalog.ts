import type { Exercise } from "./exercises";

export type Position = "standing" | "chair" | "floor" | "bed";
export const positions: Position[] = ["standing", "chair", "floor", "bed"];

const CHAIR = ["sit-to-stand", "slow-sit-down", "seated-knee-extension"];
const FLOOR = ["plank", "childs-pose", "childs-pose-side", "hip-flexor-stretch"];

export function positionOf(e: Exercise): Position {
  if (e.cat === "bed") return "bed";
  if (e.cat === "face" || CHAIR.includes(e.id)) return "chair";
  const { joint, y } = e.motion.pin;
  if (e.id === "incline-pushup") return "standing";
  if (joint === "hip") return y < 90 ? "standing" : "floor";
  // lying poses have a negative torso angle
  return joint === "wristF" || FLOOR.includes(e.id) || e.motion.keys[0][0] < 0 ? "floor" : "standing";
}

const en = {
  today: "What are we doing today?", browse: "Browse all exercises", mine: "Your workout", ready: "Ready-made workouts", saved: "Saved workouts",
  start: "Start workout", startOne: "Start", add: "Add", added: "Added", remove: "Remove", up: "Move up", save: "Save", name: "Workout name",
  clear: "Clear", search: "Search exercises", area: "Body area", position: "Position", level: "Level", all: "All", none: "No exercises match. Try fewer filters.",
  back: "Back", home: "Home", from: "Start position", to: "End position", steps: "How to do it", exit: "Exit", next: "Next", finished: "Workout complete",
  min: "min", standing: "Standing", chair: "Seated or chair", floor: "Floor", bed: "Bed",
};
const he: typeof en = {
  today: "מה עושים היום?", browse: "לכל התרגילים", mine: "האימון שלכם", ready: "אימונים מוכנים", saved: "אימונים שמורים",
  start: "התחילו אימון", startOne: "התחלה", add: "הוסיפו", added: "נוסף", remove: "הסירו", up: "הזיזו למעלה", save: "שמרו", name: "שם לאימון",
  clear: "נקו", search: "חיפוש תרגיל", area: "אזור בגוף", position: "תנוחה", level: "רמה", all: "הכול", none: "לא נמצאו תרגילים. נסו פחות מסננים.",
  back: "חזרה", home: "בית", from: "תנוחת פתיחה", to: "תנוחת סיום", steps: "איך מבצעים", exit: "יציאה", next: "הבא", finished: "סיימתם את האימון",
  min: "דק׳", standing: "עמידה", chair: "ישיבה או כיסא", floor: "רצפה", bed: "מיטה",
};
const more = {
  en: { resume: "Resume workout", undo: "Undo", edit: "Edit", prev: "Previous", skip: "Skip", quit: "Leave the workout?", stay: "Stay", auto: "Continue automatically", today: "done today", reset: "Clear filters", settings: "Settings", now: "Start now", upNext: "Up next", done: "Done" },
  he: { resume: "המשיכו באימון", undo: "ביטול", edit: "עריכה", prev: "הקודם", skip: "דלגו", quit: "לצאת מהאימון?", stay: "להישאר", auto: "המשך אוטומטי", today: "הושלמו היום", reset: "ניקוי מסננים", settings: "הגדרות", now: "התחילו עכשיו", upNext: "הבא בתור", done: "סיום" },
};
export const ui = { en: { ...en, ...more.en }, he: { ...he, ...more.he } };
