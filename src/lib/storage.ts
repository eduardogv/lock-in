import { useQuery } from "@tanstack/react-query";
import { supabase } from "./supabase";

const BUCKET_NAME = "media";

export async function uploadMediaFile(
  userId: string,
  category: "clips" | "tasks",
  file: File
): Promise<string> {
  const extMatch = file.name.match(/\.([a-zA-Z0-9]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : "png";
  const uniqueId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  const storagePath = `${userId}/${category}/${uniqueId}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET_NAME).upload(storagePath, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type || undefined,
  });

  if (error) {
    throw error;
  }

  return storagePath;
}

export async function removeMediaFile(storagePath: string | null | undefined): Promise<void> {
  if (!storagePath) return;
  const { error } = await supabase.storage.from(BUCKET_NAME).remove([storagePath]);
  if (error) {
    console.warn("Failed to remove storage object:", error.message);
  }
}

export async function getSignedMediaUrl(storagePath: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(storagePath, 60 * 60);

  if (error || !data?.signedUrl) {
    return null;
  }
  return data.signedUrl;
}

export function useSignedMediaUrl(storagePath: string | null | undefined) {
  return useQuery({
    queryKey: ["signed-media", storagePath],
    queryFn: () => getSignedMediaUrl(storagePath!),
    enabled: Boolean(storagePath),
    staleTime: 1000 * 60 * 45,
    gcTime: 1000 * 60 * 55,
  });
}
