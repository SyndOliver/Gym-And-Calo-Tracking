-- Existing records inherit ADMIN1. Child records retain ownership through their parent.
-- Tables absent in older installations are created by the subsequent Prisma schema sync.
DO $migration$
BEGIN
  PERFORM pg_advisory_xact_lock(2026120701);
  IF to_regtype('"Profile"') IS NULL THEN
    CREATE TYPE "Profile" AS ENUM ('ADMIN1', 'ADMIN2');
  END IF;

  IF to_regclass('"Exercise"') IS NOT NULL THEN
    ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "profile" "Profile" NOT NULL DEFAULT 'ADMIN1';
    CREATE INDEX IF NOT EXISTS "Exercise_profile_muscleGroup_idx" ON "Exercise"("profile", "muscleGroup");
    CREATE UNIQUE INDEX IF NOT EXISTS "Exercise_profile_name_key" ON "Exercise"("profile", "name");
    DROP INDEX IF EXISTS "Exercise_name_key";
    DROP INDEX IF EXISTS "Exercise_muscleGroup_idx";
  END IF;

  IF to_regclass('"Workout"') IS NOT NULL THEN
    ALTER TABLE "Workout" ADD COLUMN IF NOT EXISTS "profile" "Profile" NOT NULL DEFAULT 'ADMIN1';
    CREATE INDEX IF NOT EXISTS "Workout_profile_startedAt_idx" ON "Workout"("profile", "startedAt");
    DROP INDEX IF EXISTS "Workout_startedAt_idx";
  END IF;

  IF to_regclass('"Template"') IS NOT NULL THEN
    ALTER TABLE "Template" ADD COLUMN IF NOT EXISTS "profile" "Profile" NOT NULL DEFAULT 'ADMIN1';
    CREATE INDEX IF NOT EXISTS "Template_profile_idx" ON "Template"("profile");
  END IF;

  IF to_regclass('"BodyMetric"') IS NOT NULL THEN
    ALTER TABLE "BodyMetric" ADD COLUMN IF NOT EXISTS "profile" "Profile" NOT NULL DEFAULT 'ADMIN1';
    CREATE INDEX IF NOT EXISTS "BodyMetric_profile_date_idx" ON "BodyMetric"("profile", "date");
    DROP INDEX IF EXISTS "BodyMetric_date_idx";
  END IF;

  IF to_regclass('"FoodLog"') IS NOT NULL THEN
    ALTER TABLE "FoodLog" ADD COLUMN IF NOT EXISTS "profile" "Profile" NOT NULL DEFAULT 'ADMIN1';
    CREATE INDEX IF NOT EXISTS "FoodLog_profile_date_idx" ON "FoodLog"("profile", "date");
    DROP INDEX IF EXISTS "FoodLog_date_idx";
  END IF;

  IF to_regclass('"NutritionGoal"') IS NOT NULL THEN
    ALTER TABLE "NutritionGoal" ADD COLUMN IF NOT EXISTS "profile" "Profile" NOT NULL DEFAULT 'ADMIN1';
    CREATE UNIQUE INDEX IF NOT EXISTS "NutritionGoal_profile_date_key" ON "NutritionGoal"("profile", "date");
    DROP INDEX IF EXISTS "NutritionGoal_date_idx";
    DROP INDEX IF EXISTS "NutritionGoal_date_key";
  END IF;

  IF to_regclass('"NutritionGoalTemplate"') IS NOT NULL THEN
    ALTER TABLE "NutritionGoalTemplate" ADD COLUMN IF NOT EXISTS "profile" "Profile" NOT NULL DEFAULT 'ADMIN1';
    CREATE UNIQUE INDEX IF NOT EXISTS "NutritionGoalTemplate_profile_type_key" ON "NutritionGoalTemplate"("profile", "type");
    DROP INDEX IF EXISTS "NutritionGoalTemplate_type_key";
  END IF;

  IF to_regclass('"FavoriteMeal"') IS NOT NULL THEN
    ALTER TABLE "FavoriteMeal" ADD COLUMN IF NOT EXISTS "profile" "Profile" NOT NULL DEFAULT 'ADMIN1';
    CREATE INDEX IF NOT EXISTS "FavoriteMeal_profile_idx" ON "FavoriteMeal"("profile");
  END IF;
END;
$migration$;
