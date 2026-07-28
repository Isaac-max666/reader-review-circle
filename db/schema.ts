import { pgTable, uuid, text, integer, timestamp } from "drizzle-orm/pg-core";

// Mirrors the original Supabase `public.book_submissions` table
// (see supabase/migrations/*.sql for the historical Postgres source).
export const bookSubmissions = pgTable("book_submissions", {
  id: uuid().defaultRandom().primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  bookTitle: text("book_title").notNull(),
  authorEmail: text("author_email").notNull(),
  filePath: text("file_path").notNull(),
  fileName: text("file_name").notNull(),
  description: text("description").notNull(),
  genre: text("genre").notNull(),
  draftNumber: text("draft_number").notNull(),
  wordCount: integer("word_count").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
