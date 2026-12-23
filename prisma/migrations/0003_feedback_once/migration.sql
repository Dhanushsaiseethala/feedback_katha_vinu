-- Feedback is now asked once, with all questions together, at 30 s of video.
-- interval_seconds now means "ask feedback at this many seconds".
ALTER TABLE "temples" ALTER COLUMN "interval_seconds" SET DEFAULT 30;
UPDATE "temples" SET "interval_seconds" = 30 WHERE "interval_seconds" = 25;
