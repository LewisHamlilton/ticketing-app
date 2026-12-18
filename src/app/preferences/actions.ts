"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { AuditoriumFormat } from "@/generated/prisma/client";
import { requireAuth } from "@/server/auth/authorization";
import { saveUserPreferences } from "@/server/services/account";

const schema = z.object({
  preferredCityId: z.string().max(100).nullable(),
  preferredFormats: z.array(z.nativeEnum(AuditoriumFormat)).max(20),
  genreIds: z.array(z.string().min(1).max(100)).max(50),
  emailUpdates: z.boolean(),
});

export async function savePreferencesAction(formData: FormData) {
  const user = await requireAuth("/preferences");
  const parsed = schema.safeParse({
    preferredCityId: String(formData.get("preferredCityId") ?? "") || null,
    preferredFormats: formData.getAll("preferredFormats").map(String),
    genreIds: formData.getAll("genreIds").map(String),
    emailUpdates: formData.get("emailUpdates") === "on",
  });
  if (!parsed.success) throw new Error("Preference values are invalid.");
  await saveUserPreferences({ userId: user.id, ...parsed.data });
  revalidatePath("/preferences");
  revalidatePath("/movies");
  redirect("/preferences?saved=1");
}
