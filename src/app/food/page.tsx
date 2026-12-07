import { nutritionDay, nutritionDayKey } from "@/lib/nutrition-date";
import { prisma } from "@/lib/prisma";
import { getProfile } from "@/lib/profile";
import PageHeader from "@/components/PageHeader";
import FoodLogView from "@/components/FoodLogView";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ date?: string }>;
};

export default async function FoodPage({ searchParams }: Props) {
  const profile = await getProfile();
  const params = await searchParams;

  const today = nutritionDayKey(new Date());
  const selectedDate = params.date && nutritionDay(params.date) ? params.date : today;
  const { start, end } = nutritionDay(selectedDate)!;

  const [logs, goal, templates, favorites] = await Promise.all([
    prisma.foodLog.findMany({
      where: { profile, date: { gte: start, lt: end } },
      orderBy: { date: "asc" },
    }),
    prisma.nutritionGoal.findFirst({
      where: { profile, date: { gte: start, lt: end } },
      orderBy: { date: "asc" },
    }),
    prisma.nutritionGoalTemplate.findMany({ where: { profile } }),
    prisma.favoriteMeal.findMany({
      where: { profile },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dinh dưỡng"
        subtitle="Theo dõi calories & macros"
        emoji="🍽️"
      />
      <FoodLogView
        initialLogs={logs}
        initialDate={selectedDate}
        initialGoal={
          goal
            ? {
                calories: goal.calories,
                protein: goal.protein,
                fat: goal.fat,
                carbs: goal.carbs,
                fiber: goal.fiber,
                waterGoalMl: goal.waterGoalMl,
                waterLogMl: goal.waterLogMl,
              }
            : null
        }
        initialTemplates={templates.map((t) => ({
          id: t.id,
          type: t.type,
          name: t.name,
          calories: t.calories,
          protein: t.protein,
          fat: t.fat,
          carbs: t.carbs,
          fiber: t.fiber,
          waterGoalMl: t.waterGoalMl,
        }))}
        initialFavorites={favorites.map((f) => ({
          id: f.id,
          name: f.name,
          servingDescription: f.servingDescription,
          calories: f.calories,
          protein: f.protein,
          fat: f.fat,
          carbs: f.carbs,
          fiber: f.fiber,
          mealType: f.mealType,
        }))}
      />
    </div>
  );
}
