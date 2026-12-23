-- Temple Stories becomes a FEEDBACK tool: questions have types (choice, stars, smileys, text/voice)
-- and no correct answer. The old quiz questions and quiz answers no longer apply, so they are removed;
-- `npm run db:seed` then loads the standard feedback questions for every temple.
DELETE FROM "answers";
DELETE FROM "questions";

-- CreateEnum
CREATE TYPE "QuestionType" AS ENUM ('SINGLE', 'MULTI', 'STARS', 'SMILEYS', 'TEXT');

-- DropIndex
DROP INDEX "answers_session_id_client_key_key";

-- AlterTable
ALTER TABLE "answers" DROP COLUMN "chosen_index",
DROP COLUMN "client_key",
DROP COLUMN "is_correct",
ADD COLUMN     "choices" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN     "rating" INTEGER,
ADD COLUMN     "skipped" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "text_value" TEXT,
ADD COLUMN     "voice_note_id" TEXT;

-- AlterTable
ALTER TABLE "questions" DROP COLUMN "correct_index",
ADD COLUMN     "exclusive_options" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN     "required" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "type" "QuestionType" NOT NULL DEFAULT 'SINGLE';

-- AlterTable
ALTER TABLE "temples" DROP COLUMN "require_correct";

-- CreateTable
CREATE TABLE "voice_notes" (
    "id" TEXT NOT NULL,
    "session_id" UUID NOT NULL,
    "mime" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "voice_notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "voice_notes_session_id_idx" ON "voice_notes"("session_id");

-- CreateIndex
CREATE UNIQUE INDEX "answers_voice_note_id_key" ON "answers"("voice_note_id");

-- CreateIndex
CREATE UNIQUE INDEX "answers_session_id_question_id_key" ON "answers"("session_id", "question_id");

-- AddForeignKey
ALTER TABLE "answers" ADD CONSTRAINT "answers_voice_note_id_fkey" FOREIGN KEY ("voice_note_id") REFERENCES "voice_notes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voice_notes" ADD CONSTRAINT "voice_notes_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

