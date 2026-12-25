import { createHash } from "crypto";
export const teacherIdOf = (email: string) =>
  createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 24);
export const RECORD_COLLECTIONS = [
  "practiceRecords_reading",
  "practiceRecords_discussion",
  "practiceRecords_writing",
  "practiceRecords_language_activity",
];
