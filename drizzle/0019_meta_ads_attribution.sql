ALTER TABLE "site_visits" ADD COLUMN IF NOT EXISTS "adset" varchar(120);
--> statement-breakpoint
ALTER TABLE "site_visits" ADD COLUMN IF NOT EXISTS "ad_name" varchar(120);
--> statement-breakpoint
ALTER TABLE "site_visits" ADD COLUMN IF NOT EXISTS "has_fbclid" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "site_visits_meta_idx" ON "site_visits" ("is_entry", "created_at", "source");
