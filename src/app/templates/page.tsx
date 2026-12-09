import { prisma } from "@/lib/prisma";
import { exerciseCatalogWhere, getProfile } from "@/lib/profile";
import TemplatesView from "@/components/TemplatesView";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  const profile = await getProfile();
  const [templates, exercises] = await Promise.all([
    prisma.template.findMany({
      where: { profile },
      orderBy: { createdAt: "asc" },
      include: {
        exercises: {
          orderBy: { order: "asc" },
          include: { exercise: true },
        },
      },
    }),
    prisma.exercise.findMany({
      where: exerciseCatalogWhere(profile),
      orderBy: [{ muscleGroup: "asc" }, { name: "asc" }],
    }),
  ]);

  return <TemplatesView templates={templates} exercises={exercises} />;
}
