"use server";

import type { Profile } from "@prisma/client";
import { nutritionDay } from "@/lib/nutrition-date";
import { prisma } from "@/lib/prisma";
import { getProfile } from "@/lib/profile";
import { revalidatePath } from "next/cache";
import { analyzeFoodImage, analyzeFoodText, type FoodAnalysisResult } from "@/lib/gemini";

const MAX_CALORIES = 10000;
const MAX_MACRO_GRAMS = 1000;
const MAX_HEALTH_SCORE = 10;

function requireNutritionDay(input: string) {
  const day = nutritionDay(input);
  if (!day) throw new Error("Ngày không hợp lệ");
  return day;
}

async function storedGoalDate(profile: Profile, input: string) {
  const { start, end, noon } = requireNutritionDay(input);
  const existing = await prisma.nutritionGoal.findFirst({
    where: { profile, date: { gte: start, lt: end } },
    orderBy: { date: "asc" },
    select: { date: true },
  });
  return existing?.date ?? noon;
}

function sanitizeNutritionValue(
  value: number | undefined,
  label: string,
  max: number
): number | null {
  if (value === undefined) return null;
  if (!Number.isFinite(value)) {
    throw new Error(`${label} không hợp lệ`);
  }
  if (value < 0) {
    throw new Error(`${label} không được âm`);
  }
  if (value > max) {
    throw new Error(`${label} vượt quá giới hạn cho phép`);
  }
  return value;
}

export async function analyzeFood(
  imageBase64: string,
  mimeType: string
): Promise<{ ok: true; data: FoodAnalysisResult } | { ok: false; error: string }> {
  try {
    const data = await analyzeFoodImage(imageBase64, mimeType);
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Lỗi không xác định",
    };
  }
}

export async function analyzeFoodByText(
  foodName: string
): Promise<{ ok: true; data: FoodAnalysisResult } | { ok: false; error: string }> {
  try {
    const data = await analyzeFoodText(foodName);
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Lỗi không xác định",
    };
  }
}

export async function addFoodLog(data: {
  name: string;
  servingDescription?: string;
  calories?: number;
  protein?: number;
  fat?: number;
  carbs?: number;
  fiber?: number;
  healthyScore?: number;
  mealType?: string;
  notes?: string;
  date: string;
}) {
  const name = data.name.trim();
  if (!name) {
    throw new Error("Tên món ăn là bắt buộc");
  }

  const log = await prisma.foodLog.create({
    data: {
      profile: await getProfile(),
      name,
      servingDescription: data.servingDescription?.trim() || null,
      calories: sanitizeNutritionValue(data.calories, "Calories", MAX_CALORIES),
      protein: sanitizeNutritionValue(data.protein, "Protein", MAX_MACRO_GRAMS),
      fat: sanitizeNutritionValue(data.fat, "Fat", MAX_MACRO_GRAMS),
      carbs: sanitizeNutritionValue(data.carbs, "Carbs", MAX_MACRO_GRAMS),
      fiber: sanitizeNutritionValue(data.fiber, "Fiber", MAX_MACRO_GRAMS),
      healthyScore: sanitizeNutritionValue(data.healthyScore, "Healthy score", MAX_HEALTH_SCORE),
      mealType: data.mealType ?? "other",
      notes: data.notes?.trim() || null,
      date: requireNutritionDay(data.date).noon,
    },
  });
  revalidatePath("/food");
  revalidatePath("/stats");
  revalidatePath("/calendar");
  return log;
}

export async function deleteFoodLog(id: string) {
  await prisma.foodLog.delete({ where: { id, profile: await getProfile() } });
  revalidatePath("/food");
  revalidatePath("/stats");
  revalidatePath("/calendar");
}

export async function saveNutritionGoal(data: {
  date: string;
  calories?: number;
  protein?: number;
  fat?: number;
  carbs?: number;
  fiber?: number;
  waterGoalMl?: number;
}) {
  const profile = await getProfile();
  const date = await storedGoalDate(profile, data.date);

  const MAX_WATER_ML = 10000;
  const waterGoalMl =
    data.waterGoalMl !== undefined
      ? Math.max(0, Math.min(MAX_WATER_ML, Math.round(data.waterGoalMl)))
      : undefined;

  const fields = {
    calories: sanitizeNutritionValue(data.calories, "Mục tiêu calories", MAX_CALORIES),
    protein: sanitizeNutritionValue(data.protein, "Mục tiêu protein", MAX_MACRO_GRAMS),
    fat: sanitizeNutritionValue(data.fat, "Mục tiêu fat", MAX_MACRO_GRAMS),
    carbs: sanitizeNutritionValue(data.carbs, "Mục tiêu carbs", MAX_MACRO_GRAMS),
    fiber: sanitizeNutritionValue(data.fiber, "Mục tiêu fiber", MAX_MACRO_GRAMS),
    ...(waterGoalMl !== undefined ? { waterGoalMl } : {}),
  };

  const goal = await prisma.nutritionGoal.upsert({
    where: { profile_date: { profile, date } },
    create: { profile, date, ...fields },
    update: fields,
  });

  revalidatePath("/food");
  revalidatePath("/stats");
  revalidatePath("/calendar");
  return goal;
}

export async function logWater(date: string, ml: number) {
  if (!Number.isFinite(ml) || Math.abs(ml) > 10000) {
    throw new Error("Lượng nước không hợp lệ");
  }
  const delta = Math.round(ml);
  const profile = await getProfile();
  const goalDate = await storedGoalDate(profile, date);
  const waterLogMl = await prisma.$transaction(async (tx) => {
    const goal = await tx.nutritionGoal.upsert({
      where: { profile_date: { profile, date: goalDate } },
      create: { profile, date: goalDate, waterLogMl: 0 },
      update: { date: goalDate },
      select: { id: true },
    });
    const [updated] = await tx.$queryRaw<{ waterLogMl: number }[]>`
      UPDATE "NutritionGoal"
      SET "waterLogMl" = LEAST(10000, GREATEST(0, COALESCE("waterLogMl", 0) + ${delta})),
          "updatedAt" = CURRENT_TIMESTAMP AT TIME ZONE 'UTC'
      WHERE id = ${goal.id}
      RETURNING "waterLogMl"
    `;
    return updated.waterLogMl;
  });

  revalidatePath("/food");
  return waterLogMl;
}

export async function getNutritionGoalTemplates() {
  const templates = await prisma.nutritionGoalTemplate.findMany({ where: { profile: await getProfile() } });
  return templates;
}

export async function saveNutritionGoalTemplate(data: {
  type: "workout_day" | "rest_day";
  name: string;
  calories?: number;
  protein?: number;
  fat?: number;
  carbs?: number;
  fiber?: number;
  waterGoalMl?: number;
}) {
  const MAX_WATER_ML = 10000;

  const fields = {
    name: data.name.trim(),
    calories: sanitizeNutritionValue(data.calories, "Calories", MAX_CALORIES),
    protein: sanitizeNutritionValue(data.protein, "Protein", MAX_MACRO_GRAMS),
    fat: sanitizeNutritionValue(data.fat, "Fat", MAX_MACRO_GRAMS),
    carbs: sanitizeNutritionValue(data.carbs, "Carbs", MAX_MACRO_GRAMS),
    fiber: sanitizeNutritionValue(data.fiber, "Fiber", MAX_MACRO_GRAMS),
    waterGoalMl:
      data.waterGoalMl !== undefined
        ? Math.max(0, Math.min(MAX_WATER_ML, Math.round(data.waterGoalMl)))
        : 2000,
  };

  const profile = await getProfile();
  const tpl = await prisma.nutritionGoalTemplate.upsert({
    where: { profile_type: { profile, type: data.type } },
    create: { profile, type: data.type, ...fields },
    update: fields,
  });

  revalidatePath("/food");
  return tpl;
}

export async function saveCaloriesOut(date: string, caloriesOut: number) {
  if (!Number.isFinite(caloriesOut) || caloriesOut < 0 || caloriesOut > 20000) {
    throw new Error("Calories tiêu thụ không hợp lệ");
  }
  const profile = await getProfile();
  const parsedDate = await storedGoalDate(profile, date);
  const value = Math.round(caloriesOut);

  await prisma.nutritionGoal.upsert({
    where: { profile_date: { profile, date: parsedDate } },
    create: { profile, date: parsedDate, caloriesOut: value },
    update: { caloriesOut: value },
  });

  revalidatePath("/calendar");
  revalidatePath("/stats");
}

// ===== Món ăn yêu thích (Favorites) =====

export async function addFavoriteMeal(data: {
  name: string;
  servingDescription?: string;
  calories?: number;
  protein?: number;
  fat?: number;
  carbs?: number;
  fiber?: number;
  mealType?: string;
}) {
  const name = data.name.trim();
  if (!name) throw new Error("Tên món ăn là bắt buộc");

  const meal = await prisma.favoriteMeal.create({
    data: {
      profile: await getProfile(),
      name,
      servingDescription: data.servingDescription?.trim() || null,
      calories: sanitizeNutritionValue(data.calories, "Calories", MAX_CALORIES),
      protein: sanitizeNutritionValue(data.protein, "Protein", MAX_MACRO_GRAMS),
      fat: sanitizeNutritionValue(data.fat, "Fat", MAX_MACRO_GRAMS),
      carbs: sanitizeNutritionValue(data.carbs, "Carbs", MAX_MACRO_GRAMS),
      fiber: sanitizeNutritionValue(data.fiber, "Fiber", MAX_MACRO_GRAMS),
      mealType: data.mealType ?? "other",
    },
  });
  revalidatePath("/food");
  return meal;
}

export async function deleteFavoriteMeal(id: string) {
  await prisma.favoriteMeal.delete({ where: { id, profile: await getProfile() } });
  revalidatePath("/food");
}
