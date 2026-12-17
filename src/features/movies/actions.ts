"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/server/auth/authorization";
import { prisma } from "@/server/db/client";

const movieIdSchema = z.string().cuid();
const reviewSchema = z.object({
  movieId: movieIdSchema,
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().max(4000).optional(),
});

export async function toggleMovieFavourite(formData: FormData) {
  const user = await requireAuth("/favourites");
  const movieId = movieIdSchema.parse(formData.get("movieId"));
  const existing = await prisma.favourite.findFirst({
    where: { userId: user.id, movieId },
    select: { id: true },
  });
  if (existing) {
    await prisma.favourite.delete({ where: { id: existing.id } });
  } else {
    try {
      await prisma.favourite.create({ data: { userId: user.id, movieId } });
    } catch (error) {
      if (!(
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "P2002"
      ))
        throw error;
    }
  }
  revalidatePath(`/movies`);
  revalidatePath(`/favourites`);
}

export async function submitMovieReview(formData: FormData) {
  const user = await requireAuth("/favourites");
  const input = reviewSchema.parse({
    movieId: formData.get("movieId"),
    rating: formData.get("rating"),
    title: formData.get("title") || undefined,
    body: formData.get("body") || undefined,
  });
  await prisma.review.upsert({
    where: { userId_movieId: { userId: user.id, movieId: input.movieId } },
    create: {
      userId: user.id,
      movieId: input.movieId,
      rating: input.rating,
      title: input.title || null,
      body: input.body || null,
    },
    update: {
      rating: input.rating,
      title: input.title || null,
      body: input.body || null,
    },
  });
  revalidatePath(`/movies`);
}
