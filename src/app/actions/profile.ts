"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PROFILE_COOKIE, PROFILES } from "@/lib/profile";

export async function switchProfile(formData: FormData) {
  const profile = PROFILES.find(({ id }) => id === formData.get("profile"));
  if (!profile) return;

  (await cookies()).set(PROFILE_COOKIE, profile.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  redirect("/");
}
