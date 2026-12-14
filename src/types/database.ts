export type Language = "en" | "es";

export type TextSize = "normal" | "comfortable" | "large" | "xlarge";

export type ThemeId =
  | "obsidian-violet"
  | "warm-alabaster"
  | "frost-porcelain"
  | "midnight-carbon"
  | "solar-cobalt"
  | "twilight-indigo";

export type TabId = "dashboard" | "clips" | "tasks" | "calendar" | "settings";

export type ClipKind = "url" | "image";

export type ClipKanbanStatus = "inbox" | "reading" | "active_projects" | "archive";

export type TaskStatus = "todo" | "in_progress" | "review" | "done";

export type Priority = "none" | "low" | "medium" | "high" | "urgent";

export type EventTone = "violet" | "blue" | "green" | "amber" | "rose" | "cyan";

export interface Profile {
  id: string;
  display_name: string | null;
  language: Language;
  text_size: TextSize;
  ingest_token: string;
  created_at: string;
  updated_at: string;
}

export interface Folder {
  id: string;
  user_id: string;
  name: string;
  color: string;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface Clip {
  id: string;
  user_id: string;
  folder_id: string | null;
  kind: ClipKind;
  title: string;
  url: string | null;
  host: string | null;
  short_description: string | null;
  notes: string | null;
  og_image_url: string | null;
  storage_path: string | null;
  is_favorite: boolean;
  kanban_status: ClipKanbanStatus;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  parent_id: string | null;
  source_clip_id: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  due_date: string | null;
  due_time: string | null;
  tags: string[];
  image_storage_path: string | null;
  image_url: string | null;
  position: number;
  google_event_id: string | null;
  google_calendar_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CalendarEvent {
  id: string;
  user_id: string;
  title: string;
  event_date: string;
  all_day: boolean;
  start_at: string | null;
  end_at: string | null;
  tone: EventTone;
  location: string | null;
  notes: string | null;
  google_event_id: string | null;
  google_calendar_id: string | null;
  created_at: string;
  updated_at: string;
}
