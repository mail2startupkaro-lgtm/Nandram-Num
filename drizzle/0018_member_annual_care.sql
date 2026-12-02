ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "profile_id" text;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "member_subscriptions" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"user_id" text NOT NULL REFERENCES "users"("id") ON DELETE cascade,
	"profile_id" text NOT NULL UNIQUE REFERENCES "client_profiles"("id") ON DELETE cascade,
	"plan_code" varchar(30) DEFAULT 'MEMBER_ANNUAL' NOT NULL,
	"payment_id" text,
	"starts_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"question_limit" integer DEFAULT 12 NOT NULL,
	"questions_used" integer DEFAULT 0 NOT NULL,
	"granted_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "member_subs_user_idx" ON "member_subscriptions" USING btree ("user_id","ends_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "member_questions" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"subscription_id" text NOT NULL REFERENCES "member_subscriptions"("id") ON DELETE cascade,
	"user_id" text NOT NULL REFERENCES "users"("id") ON DELETE cascade,
	"profile_id" text NOT NULL REFERENCES "client_profiles"("id") ON DELETE cascade,
	"member_name" text NOT NULL,
	"topic" varchar(40) DEFAULT 'general' NOT NULL,
	"question" text NOT NULL,
	"answer" text,
	"answered_by" text DEFAULT 'Acharya Prashant' NOT NULL,
	"answered_at" timestamp with time zone,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "member_questions_profile_idx" ON "member_questions" USING btree ("profile_id","created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "member_questions_status_idx" ON "member_questions" USING btree ("status","created_at");
