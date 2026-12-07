import type { Profile } from "@prisma/client";
import { cookies } from "next/headers";

export const PROFILE_COOKIE = "gym-profile";
export const PROFILES = [
  { id: "ADMIN1", label: "Admin 1" },
  { id: "ADMIN2", label: "Admin 2" },
] as const;

export async function getProfile(): Promise<Profile> {
  return (await cookies()).get(PROFILE_COOKIE)?.value === "ADMIN2" ? "ADMIN2" : "ADMIN1";
}
