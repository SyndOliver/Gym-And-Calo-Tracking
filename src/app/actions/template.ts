"use server";

import { prisma } from "@/lib/prisma";
import { exerciseCatalogWhere, getProfile } from "@/lib/profile";
import { revalidatePath } from "next/cache";

export async function createTemplate(data: {
  name: string;
  description?: string;
  emoji?: string;
  exerciseIds: string[];
}) {
  const profile = await getProfile();
  await checkTemplateExercises(profile, data.exerciseIds);
  const tpl = await prisma.template.create({
    data: {
      profile,
      name: data.name,
      description: data.description,
      emoji: data.emoji || "💪",
      exercises: {
        create: data.exerciseIds.map((eid, idx) => ({
          exerciseId: eid,
          order: idx,
        })),
      },
    },
  });
  revalidatePath("/templates");
  return tpl;
}

export async function deleteTemplate(id: string) {
  await prisma.template.delete({ where: { id, profile: await getProfile() } });
  revalidatePath("/templates");
}

export async function updateTemplateExercise(
  id: string,
  data: { defaultSets?: number; defaultReps?: number; restSeconds?: number }
) {
  await prisma.templateExercise.update({ where: { id, template: { profile: await getProfile() } }, data });
}

export async function updateTemplate(
  id: string,
  data: {
    name: string;
    description?: string;
    emoji?: string;
    exerciseIds: string[];
  }
) {
  const profile = await getProfile();
  await checkTemplateExercises(profile, data.exerciseIds);
  await prisma.$transaction([
    prisma.templateExercise.deleteMany({ where: { templateId: id, template: { profile } } }),
    prisma.template.update({
      where: { id, profile },
      data: {
        name: data.name,
        description: data.description || null,
        emoji: data.emoji || "💪",
        exercises: {
          create: data.exerciseIds.map((eid, idx) => ({
            exerciseId: eid,
            order: idx,
          })),
        },
      },
    }),
  ]);
  revalidatePath("/templates");
}

async function checkTemplateExercises(profile: Awaited<ReturnType<typeof getProfile>>, ids: string[]) {
  const count = await prisma.exercise.count({
    where: { ...exerciseCatalogWhere(profile), id: { in: ids } },
  });
  if (count !== new Set(ids).size) throw new Error("Có bài tập không khả dụng trong thư viện");
}
