import { prisma } from "@/lib/prisma";
import { exerciseCatalogWhere, getProfile } from "@/lib/profile";
import ExerciseLibrary from "@/components/ExerciseLibrary";

export const dynamic = "force-dynamic";

export default async function ExercisesPage() {
  const profile = await getProfile();
  const exercises = await prisma.exercise.findMany({
    where: exerciseCatalogWhere(profile),
    orderBy: [{ muscleGroup: "asc" }, { name: "asc" }],
  });
  return <ExerciseLibrary exercises={exercises} profile={profile} />;
}
