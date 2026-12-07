import { prisma } from "@/lib/prisma";
import { getProfile } from "@/lib/profile";
import BodyMetricsView from "@/components/BodyMetricsView";

export const dynamic = "force-dynamic";

export default async function BodyPage() {
  const profile = await getProfile();
  const metrics = await prisma.bodyMetric.findMany({
    where: { profile },
    orderBy: { date: "desc" },
    select: {
      id: true,
      date: true,
      weight: true,
      height: true,
      age: true,
      gender: true,
      bodyFat: true,
      muscle: true,
      chest: true,
      waist: true,
      hip: true,
      arm: true,
      thigh: true,
      waterPercent: true,
      visceralFat: true,
      boneMineralKg: true,
      proteinKg: true,
      skeletalMuscleKg: true,
      notes: true,
    },
  });
  return <BodyMetricsView metrics={metrics} />;
}
