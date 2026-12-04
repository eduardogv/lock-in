import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { uploadMediaFile, removeMediaFile } from "../lib/storage";
import { extractHost, buildClipToTaskPayload } from "../lib/utils";
import { useAuth } from "../context/AuthContext";
import type { Clip, ClipKanbanStatus, ClipKind, Task } from "../types/database";

export function useClips() {
  const { user } = useAuth();
  const userId = user?.id;

  return useQuery({
    queryKey: ["clips", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clips")
        .select("*")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as Clip[];
    },
    enabled: Boolean(userId),
  });
}

export interface CreateClipInput {
  kind: ClipKind;
  title?: string;
  url?: string | null;
  short_description?: string | null;
  notes?: string | null;
  og_image_url?: string | null;
  folder_id?: string | null;
  kanban_status?: ClipKanbanStatus;
  is_favorite?: boolean;
  imageFile?: File | null;
}

export function useCreateClip() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  return useMutation({
    mutationFn: async (input: CreateClipInput) => {
      if (!userId) throw new Error("Not authenticated");

      let storagePath: string | null = null;
      if (input.kind === "image" && input.imageFile) {
        storagePath = await uploadMediaFile(userId, "clips", input.imageFile);
      }

      const trimmedUrl = input.url?.trim() || null;
      const host = extractHost(trimmedUrl);
      const resolvedTitle =
        input.title?.trim() ||
        (input.kind === "image" ? input.imageFile?.name || "Saved Image" : trimmedUrl || "Untitled Clip");

      const { data, error } = await supabase
        .from("clips")
        .insert({
          user_id: userId,
          kind: input.kind,
          title: resolvedTitle,
          url: trimmedUrl,
          host: host || null,
          short_description: input.short_description?.trim() || null,
          notes: input.notes?.trim() || null,
          og_image_url: input.og_image_url?.trim() || null,
          storage_path: storagePath,
          folder_id: input.folder_id || null,
          kanban_status: input.kanban_status || "inbox",
          is_favorite: input.is_favorite ?? false,
        })
        .select("*")
        .single();

      if (error) {
        if (storagePath) await removeMediaFile(storagePath);
        throw error;
      }
      return data as Clip;
    },
    onSettled: () => {
      if (userId) queryClient.invalidateQueries({ queryKey: ["clips", userId] });
    },
  });
}

export function useUpdateClip() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<Omit<Clip, "id" | "user_id" | "created_at" | "updated_at">> & { id: string }) => {
      const payload = { ...updates };
      if (payload.url !== undefined) {
        payload.host = extractHost(payload.url) || null;
      }
      const { data, error } = await supabase
        .from("clips")
        .update(payload)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data as Clip;
    },
    onMutate: async (vars) => {
      const key = ["clips", userId];
      await queryClient.cancelQueries({ queryKey: key });
      const prev = queryClient.getQueryData<Clip[]>(key) || [];
      queryClient.setQueryData<Clip[]>(
        key,
        prev.map((c) => (c.id === vars.id ? { ...c, ...vars } : c))
      );
      return { prev, key };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) queryClient.setQueryData(ctx.key, ctx.prev);
    },
    onSettled: () => {
      if (userId) queryClient.invalidateQueries({ queryKey: ["clips", userId] });
    },
  });
}

export function useDeleteClip() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  return useMutation({
    mutationFn: async (clip: Pick<Clip, "id" | "storage_path">) => {
      const { error } = await supabase.from("clips").delete().eq("id", clip.id);
      if (error) throw error;
      if (clip.storage_path) {
        await removeMediaFile(clip.storage_path);
      }
    },
    onMutate: async (clip) => {
      const key = ["clips", userId];
      await queryClient.cancelQueries({ queryKey: key });
      const prev = queryClient.getQueryData<Clip[]>(key) || [];
      queryClient.setQueryData<Clip[]>(
        key,
        prev.filter((c) => c.id !== clip.id)
      );
      return { prev, key };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) queryClient.setQueryData(ctx.key, ctx.prev);
    },
    onSettled: () => {
      if (userId) queryClient.invalidateQueries({ queryKey: ["clips", userId] });
    },
  });
}

export function useConvertClipToTask() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  return useMutation({
    mutationFn: async (clip: Clip) => {
      if (!userId) throw new Error("Not authenticated");
      const payload = buildClipToTaskPayload(clip);
      const { data, error } = await supabase
        .from("tasks")
        .insert({
          user_id: userId,
          ...payload,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data as Task;
    },
    onSettled: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: ["tasks", userId] });
      }
    },
  });
}
