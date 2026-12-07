import { nutritionDayKey } from "@/lib/nutrition-date";
import { prisma } from "@/lib/prisma";
import { getProfile } from "@/lib/profile";
import CalendarView from "@/components/CalendarView";
import { calculateVolume } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const profile = await getProfile();
  const since = new Date();
  since.setFullYear(since.getFullYear() - 1);

  const [workouts, foodLogs, nutritionGoals] = await Promise.all([
    prisma.workout.findMany({
      where: { profile },
      orderBy: { startedAt: "desc" },
      take: 365,
      include: {
        exercises: {
          include: { exercise: true, sets: true },
        },
      },
    }),
    prisma.foodLog.findMany({
      where: { profile, date: { gte: since } },
      select: { date: true, calories: true },
    }),
    prisma.nutritionGoal.findMany({
      where: { profile, date: { gte: since } },
      select: { date: true, caloriesOut: true },
      orderBy: { date: "desc" },
    }),
  ]);

  const items = workouts.map((w) => ({
    id: w.id,
    name: w.name,
    startedAt: w.startedAt,
    finishedAt: w.finishedAt,
    durationSec: w.durationSec,
    muscleGroups: Array.from(new Set(w.exercises.map((e) => e.exercise.muscleGroup))),
    exerciseCount: w.exercises.length,
    totalSets: w.exercises.reduce((s, e) => s + e.sets.length, 0),
    totalVolume: w.exercises.reduce(
      (s, e) => s + e.sets.reduce((ss, st) => ss + calculateVolume(st.reps, st.weight), 0),
      0
    ),
  }));

  const foodCalsByDay: Record<string, number> = {};
  for (const log of foodLogs) {
    const key = nutritionDayKey(log.date);
    foodCalsByDay[key] = (foodCalsByDay[key] ?? 0) + (log.calories ?? 0);
  }

  const caloriesOutByDay: Record<string, number> = {};
  for (const g of nutritionGoals) {
    if (g.caloriesOut != null) {
      caloriesOutByDay[nutritionDayKey(g.date)] = g.caloriesOut;
    }
  }

  return <CalendarView items={items} foodCalsByDay={foodCalsByDay} caloriesOutByDay={caloriesOutByDay} />;
}
