ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "telegram_chat_id" varchar(40);
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "telegram_username" varchar(80);
