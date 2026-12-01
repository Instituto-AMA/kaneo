ALTER TABLE "milestone" ADD COLUMN "checkpoints" jsonb DEFAULT '[]'::jsonb NOT NULL;
