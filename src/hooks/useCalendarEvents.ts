import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import type { CalendarEvent, EventTone } from "../types/database";

export function useCalendarEvents() {
  const { user } = useAuth();
  const userId = user?.id;

  return useQuery({
    queryKey: ["calendar_events", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("calendar_events")
        .select("*")
        .eq("user_id", userId!)
        .order("event_date", { ascending: true })
        .order("start_at", { ascending: true });
      if (error) throw error;
      return (data || []) as CalendarEvent[];
    },
    enabled: Boolean(userId),
  });
}

export interface CreateCalendarEventInput {
  title: string;
  event_date: string;
  all_day: boolean;
  start_at?: string | null;
  end_at?: string | null;
  tone?: EventTone;
  location?: string | null;
  notes?: string | null;
}

export function useCreateCalendarEvent() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  return useMutation({
    mutationFn: async (input: CreateCalendarEventInput) => {
      if (!userId) throw new Error("Not authenticated");
      const { data, error } = await supabase
        .from("calendar_events")
        .insert({
          user_id: userId,
          title: input.title.trim(),
          event_date: input.event_date,
          all_day: input.all_day,
          start_at: input.start_at || null,
          end_at: input.end_at || null,
          tone: input.tone || "violet",
          location: input.location || null,
          notes: input.notes || null,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data as CalendarEvent;
    },
    onSettled: () => {
      if (userId) queryClient.invalidateQueries({ queryKey: ["calendar_events", userId] });
    },
  });
}

export function useUpdateCalendarEvent() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<Omit<CalendarEvent, "id" | "user_id" | "created_at" | "updated_at">> & { id: string }) => {
      const { data, error } = await supabase
        .from("calendar_events")
        .update(updates)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data as CalendarEvent;
    },
    onMutate: async (vars) => {
      const key = ["calendar_events", userId];
      await queryClient.cancelQueries({ queryKey: key });
      const prev = queryClient.getQueryData<CalendarEvent[]>(key) || [];
      queryClient.setQueryData<CalendarEvent[]>(
        key,
        prev.map((ev) => (ev.id === vars.id ? { ...ev, ...vars } : ev))
      );
      return { prev, key };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) queryClient.setQueryData(ctx.key, ctx.prev);
    },
    onSettled: () => {
      if (userId) queryClient.invalidateQueries({ queryKey: ["calendar_events", userId] });
    },
  });
}

export function useDeleteCalendarEvent() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("calendar_events").delete().eq("id", id);
      if (error) throw error;
    },
    onMutate: async (id) => {
      const key = ["calendar_events", userId];
      await queryClient.cancelQueries({ queryKey: key });
      const prev = queryClient.getQueryData<CalendarEvent[]>(key) || [];
      queryClient.setQueryData<CalendarEvent[]>(
        key,
        prev.filter((ev) => ev.id !== id)
      );
      return { prev, key };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) queryClient.setQueryData(ctx.key, ctx.prev);
    },
    onSettled: () => {
      if (userId) queryClient.invalidateQueries({ queryKey: ["calendar_events", userId] });
    },
  });
}
