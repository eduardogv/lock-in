import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import type { Folder } from "../types/database";

export function useFolders() {
  const { user } = useAuth();
  const userId = user?.id;

  return useQuery({
    queryKey: ["folders", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("folders")
        .select("*")
        .eq("user_id", userId!)
        .order("position", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []) as Folder[];
    },
    enabled: Boolean(userId),
  });
}

export function useCreateFolder() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  return useMutation({
    mutationFn: async (input: { name: string; color: string; position?: number }) => {
      if (!userId) throw new Error("Not authenticated");
      const { data, error } = await supabase
        .from("folders")
        .insert({
          user_id: userId,
          name: input.name.trim(),
          color: input.color || "#8b87ff",
          position: input.position ?? 0,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data as Folder;
    },
    onMutate: async (input) => {
      const key = ["folders", userId];
      await queryClient.cancelQueries({ queryKey: key });
      const prev = queryClient.getQueryData<Folder[]>(key) || [];
      const optimistic: Folder = {
        id: `temp-${Date.now()}`,
        user_id: userId || "",
        name: input.name.trim(),
        color: input.color || "#8b87ff",
        position: input.position ?? prev.length,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      queryClient.setQueryData<Folder[]>(key, [...prev, optimistic]);
      return { prev, key };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) queryClient.setQueryData(ctx.key, ctx.prev);
    },
    onSettled: () => {
      if (userId) queryClient.invalidateQueries({ queryKey: ["folders", userId] });
    },
  });
}

export function useUpdateFolder() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; name?: string; color?: string; position?: number }) => {
      const { data, error } = await supabase
        .from("folders")
        .update(updates)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data as Folder;
    },
    onMutate: async (vars) => {
      const key = ["folders", userId];
      await queryClient.cancelQueries({ queryKey: key });
      const prev = queryClient.getQueryData<Folder[]>(key) || [];
      queryClient.setQueryData<Folder[]>(
        key,
        prev.map((f) => (f.id === vars.id ? { ...f, ...vars } : f))
      );
      return { prev, key };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) queryClient.setQueryData(ctx.key, ctx.prev);
    },
    onSettled: () => {
      if (userId) queryClient.invalidateQueries({ queryKey: ["folders", userId] });
    },
  });
}

export function useDeleteFolder() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("folders").delete().eq("id", id);
      if (error) throw error;
    },
    onMutate: async (id) => {
      const key = ["folders", userId];
      await queryClient.cancelQueries({ queryKey: key });
      const prev = queryClient.getQueryData<Folder[]>(key) || [];
      queryClient.setQueryData<Folder[]>(
        key,
        prev.filter((f) => f.id !== id)
      );
      return { prev, key };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) queryClient.setQueryData(ctx.key, ctx.prev);
    },
    onSettled: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: ["folders", userId] });
        queryClient.invalidateQueries({ queryKey: ["clips", userId] });
      }
    },
  });
}
