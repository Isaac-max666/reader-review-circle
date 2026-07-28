import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { z } from "zod";
import { db } from "../../db/index.js";
import { bookSubmissions } from "../../db/schema.js";

// Replaces the old Supabase Storage upload + `book_submissions` insert used by
// src/routes/submit.tsx. The uploaded file is stored in Netlify Blobs (the
// "book-submissions" store) and the metadata row is written via Drizzle to
// Netlify Database. See supabase/migrations/*.sql for the original schema and
// validation rules this mirrors.

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB
const ACCEPTED_EXT = [".pdf", ".doc", ".docx"];

const schema = z.object({
  first_name: z.string().trim().min(1).max(80),
  last_name: z.string().trim().min(1).max(80),
  book_title: z.string().trim().min(1).max(200),
  author_email: z.string().trim().email().max(255),
  description: z.string().trim().min(20).max(2000),
  genre: z.string().trim().min(1).max(80),
  draft_number: z.string().trim().min(1).max(40),
  word_count: z
    .number({ invalid_type_error: "Enter a number" })
    .int()
    .positive()
    .max(2_000_000),
});

export default async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const form = await req.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return Response.json({ error: "Please upload your book file" }, { status: 400 });
    }

    const lowerName = file.name.toLowerCase();
    if (!ACCEPTED_EXT.some((ext) => lowerName.endsWith(ext))) {
      return Response.json(
        { error: "File must be a PDF or Word document (.pdf, .doc, .docx)" },
        { status: 400 },
      );
    }
    if (file.size > MAX_FILE_BYTES) {
      return Response.json({ error: "File must be 25 MB or smaller" }, { status: 400 });
    }

    const payload = {
      first_name: String(form.get("first_name") ?? ""),
      last_name: String(form.get("last_name") ?? ""),
      book_title: String(form.get("book_title") ?? ""),
      author_email: String(form.get("author_email") ?? ""),
      description: String(form.get("description") ?? ""),
      genre: String(form.get("genre") ?? ""),
      draft_number: String(form.get("draft_number") ?? ""),
      word_count: Number(form.get("word_count")),
    };

    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      const [firstIssue] = parsed.error.issues;
      return Response.json(
        { error: firstIssue?.message ?? "Invalid submission", issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `${crypto.randomUUID()}-${safeName}`;

    const store = getStore("book-submissions");
    await store.set(filePath, await file.arrayBuffer(), {
      metadata: { contentType: file.type || "application/octet-stream", fileName: file.name },
    });

    const [inserted] = await db
      .insert(bookSubmissions)
      .values({
        firstName: data.first_name,
        lastName: data.last_name,
        bookTitle: data.book_title,
        authorEmail: data.author_email,
        description: data.description,
        genre: data.genre,
        draftNumber: data.draft_number,
        wordCount: data.word_count,
        filePath,
        fileName: file.name,
      })
      .returning();

    return Response.json({ submission: inserted, filePath }, { status: 201 });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
};

export const config: Config = {
  path: "/api/submit-book",
};
