CREATE TABLE "book_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"book_title" text NOT NULL,
	"author_email" text NOT NULL,
	"file_path" text NOT NULL,
	"file_name" text NOT NULL,
	"description" text NOT NULL,
	"genre" text NOT NULL,
	"draft_number" text NOT NULL,
	"word_count" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
