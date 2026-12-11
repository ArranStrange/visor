import { FilmSimFormState } from "@/features/film-sims/types/filmSim";

export type FilmSimUploadMode = "publish" | "draft";

/**
 * What's missing before the form can be submitted.
 *
 * A draft only needs a name: it's hidden from everyone else, and its point is
 * to get a recipe into the wallet quickly. Publishing needs tags and at least
 * one sample image, because nothing goes public without a picture (the server
 * enforces the picture rule too).
 */
export function validateFilmSimUpload(
  formState: Pick<FilmSimFormState, "title" | "tags" | "uploadedImageUrls">,
  mode: FilmSimUploadMode
): string[] {
  const errors: string[] = [];
  if (!formState.title.trim()) errors.push("Name is required");
  if (mode === "draft") return errors;

  if (!formState.tags.length) errors.push("Please add at least one tag");
  if (!formState.uploadedImageUrls.length)
    errors.push("Please add at least one sample image");
  return errors;
}
