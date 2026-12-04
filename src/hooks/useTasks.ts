import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { removeMediaFile } from "../lib/storage";
import { useAuth } from "../context/AuthContext";
import type { Task, TaskStatus, Priority } from "../types/database";

export function useTasks() {
  const { user } = useAuth();
  const userId = user?.id;

  return useQuery({
    queryKey: ["tasks", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("user_id", userId!)
        .order("position", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as Task[];
    },
    enabled: Boolean(userId),
  });
}

export interface CreateTaskInput {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: Priority;
  due_date?: string | null;
  due_time?: string | null;
  tags?: string[];
  parent_id?: string | null;
  source_clip_id?: string | null;
  image_storage_path?: string | null;
  image_url?: string | null;
}

export function useCreateTask() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  return useMutation({
    mutationFn: async (input: CreateTaskInput) => {
      if (!userId) throw new Error("Not authenticated");
      const { data, error } = await supabase
        .from("tasks")
        .insert({
          user_id: userId,
          title: input.title.trim(),
          description: input.description ?? null,
          status: input.status ?? "todo",
          priority: input.priority ?? "none",
          due_date: input.due_date || null,
          due_time: input.due_time || null,
          tags: input.tags ?? [],
          parent_id: input.parent_id || null,
          source_clip_id: input.source_clip_id || null,
          image_storage_path: input.image_storage_path || null,
          image_url: input.image_url || null,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data as Task;
    },
    onMutate: async (input) => {
      const key = ["tasks", userId];
      await queryClient.cancelQueries({ queryKey: key });
      const prev = queryClient.getQueryData<Task[]>(key) || [];
      const optimistic: Task = {
        id: `temp-${Date.now()}`,
        user_id: userId || "",
        parent_id: input.parent_id || null,
        source_clip_id: input.source_clip_id || null,
        title: input.title.trim(),
        description: input.description ?? null,
        status: input.status ?? "todo",
        priority: input.priority ?? "none",
        due_date: input.due_date || null,
        due_time: input.due_time || null,
        tags: input.tags ?? [],
        image_storage_path: input.image_storage_path || null,
        image_url: input.image_url || null,
        position: 0,
        google_event_id: null,
        google_calendar_id: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      queryClient.setQueryData<Task[]>(key, [optimistic, ...prev]);
      return { prev, key };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) queryClient.setQueryData(ctx.key, ctx.prev);
    },
    onSettled: () => {
      if (userId) queryClient.invalidateQueries({ queryKey: ["tasks", userId] });
    },
  });
}

export function useUpdateTask() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<Omit<Task, "id" | "user_id" | "created_at" | "updated_at">> & { id: string }) => {
      const { data, error } = await supabase
        .from("tasks")
        .update(updates)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data as Task;
    },
    onMutate: async (vars) => {
      const key = ["tasks", userId];
      await queryClient.cancelQueries({ queryKey: key });
      const prev = queryClient.getQueryData<Task[]>(key) || [];
      queryClient.setQueryData<Task[]>(
        key,
        prev.map((t) => (t.id === vars.id ? { ...t, ...vars } : t))
      );
      return { prev, key };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) queryClient.setQueryData(ctx.key, ctx.prev);
    },
    onSettled: () => {
      if (userId) queryClient.invalidateQueries({ queryKey: ["tasks", userId] });
    },
  });
}

export function useDeleteTask() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  return useMutation({
    mutationFn: async (task: Pick<Task, "id" | "image_storage_path" | "source_clip_id">) => {
      const { error } = await supabase.from("tasks").delete().eq("id", task.id);
      if (error) throw error;
      // Only remove storage file if not shared with source clip
      if (task.image_storage_path && !task.source_clip_id) {
        await removeMediaFile(task.image_storage_path);
      }
    },
    onMutate: async (task) => {
      const key = ["tasks", userId];
      await queryClient.cancelQueries({ queryKey: key });
      const prev = queryClient.getQueryData<Task[]>(key) || [];
      queryClient.setQueryData<Task[]>(
        key,
        prev.filter((t) => t.id !== task.id && t.parent_id !== task.id)
      );
      return { prev, key };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) queryClient.setQueryData(ctx.key, ctx.prev);
    },
    onSettled: () => {
      if (userId) queryClient.invalidateQueries({ queryKey: ["tasks", userId] });
    },
  });
}
