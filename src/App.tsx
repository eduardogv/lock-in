import React, { useState, useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { queryClient } from "./lib/queryClient";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import { LanguageProvider, useTranslation } from "./i18n/LanguageContext";
import { TextSizeProvider } from "./context/TextSizeContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ConfirmProvider } from "./context/ConfirmContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { useRealtimeSync } from "./hooks/useRealtimeSync";
import { useTasks } from "./hooks/useTasks";
import { useClips } from "./hooks/useClips";
import type { Clip, TabId, Task } from "./types/database";
import { MissingEnvView } from "./components/auth/MissingEnvView";
import { LoginView } from "./components/auth/LoginView";
import { Header } from "./components/layout/Header";
import { DesktopDock, MobileBottomNav } from "./components/layout/Navigation";
import { CommandPalette } from "./components/layout/CommandPalette";
import { DashboardView } from "./components/dashboard/DashboardView";
import { ClipsView } from "./components/clips/ClipsView";
import { TaskBoard } from "./components/tasks/TaskBoard";
import { CalendarView } from "./components/calendar/CalendarView";
import { SettingsView } from "./components/settings/SettingsView";

const AuthenticatedShell: React.FC = () => {
  useRealtimeSync();
  const { data: tasks = [] } = useTasks();
  const { data: clips = [] } = useClips();

  const [currentTab, setCurrentTab] = useState<TabId>("dashboard");
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [selectedTaskFromNav, setSelectedTaskFromNav] = useState<Task | null>(null);
  const [clipsNavTarget, setClipsNavTarget] = useState<{
    clip?: Clip;
    mode?: "inbox" | "vault";
  } | null>(null);
  const [newTaskTrigger, setNewTaskTrigger] = useState(0);
  const [newClipTrigger, setNewClipTrigger] = useState(0);
  const [newEventTrigger, setNewEventTrigger] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === "d") setCurrentTab("dashboard");
      else if (key === "b" || key === "v") setCurrentTab("clips");
      else if (key === "t") setCurrentTab("tasks");
      else if (key === "c") setCurrentTab("calendar");
      else if (key === "s") setCurrentTab("settings");
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Recover iOS standalone WebView compositor & refresh Supabase session/queries after backgrounding
  useEffect(() => {
    let lastResumeAt = 0;

    const handleResume = () => {
      const now = Date.now();
      if (now - lastResumeAt < 1500) return;
      lastResumeAt = now;

      requestAnimationFrame(() => {
        const root = document.getElementById("root");
        if (root) {
          root.style.transform = "translateZ(0)";
          void root.offsetHeight;
          root.style.transform = "";
        }
      });

      supabase.auth.getSession().catch(() => {});
      queryClient.invalidateQueries();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        handleResume();
      }
    };

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted || document.visibilityState === "visible") {
        handleResume();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onOpenCommandPalette={() => setIsCommandOpen(true)}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-24 md:pb-24">
        {currentTab === "dashboard" && (
          <DashboardView
            onNavigateTab={setCurrentTab}
            onOpenTask={(tsk) => {
              setSelectedTaskFromNav(tsk);
              setCurrentTab("tasks");
            }}
          />
        )}
        {currentTab === "clips" && (
          <ClipsView
            externalCreateTrigger={newClipTrigger}
            externalNavTarget={clipsNavTarget}
            onClearExternalNavTarget={() => setClipsNavTarget(null)}
            onOpenTask={(tsk) => {
              setSelectedTaskFromNav(tsk);
              setCurrentTab("tasks");
            }}
          />
        )}
        {currentTab === "tasks" && (
          <TaskBoard
            externalSelectedTask={selectedTaskFromNav}
            onClearExternalSelectedTask={() => setSelectedTaskFromNav(null)}
            externalCreateTrigger={newTaskTrigger}
            onOpenClip={(clip) => {
              setClipsNavTarget({ clip });
              setCurrentTab("clips");
            }}
            onOpenClipsInbox={() => {
              setClipsNavTarget({ mode: "inbox" });
              setCurrentTab("clips");
            }}
          />
        )}
        {currentTab === "calendar" && <CalendarView externalCreateTrigger={newEventTrigger} />}
        {currentTab === "settings" && <SettingsView />}
      </main>

      <DesktopDock currentTab={currentTab} onSelectTab={setCurrentTab} />
      <MobileBottomNav currentTab={currentTab} onSelectTab={setCurrentTab} />

      <CommandPalette
        isOpen={isCommandOpen}
        onClose={() => setIsCommandOpen(false)}
        onSelectTab={setCurrentTab}
        onOpenNewTask={() => {
          setCurrentTab("tasks");
          setNewTaskTrigger((n) => n + 1);
        }}
        onOpenNewClip={() => {
          setCurrentTab("clips");
          setNewClipTrigger((n) => n + 1);
        }}
        onOpenNewEvent={() => {
          setCurrentTab("calendar");
          setNewEventTrigger((n) => n + 1);
        }}
        tasks={tasks}
        clips={clips}
        onSelectTask={(tsk) => setSelectedTaskFromNav(tsk)}
      />
    </div>
  );
};

const AppContent: React.FC = () => {
  const { user, isLoading } = useAuth();
  const { t } = useTranslation();

  if (!isSupabaseConfigured) {
    return <MissingEnvView />;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center gap-2 text-xs text-muted-foreground font-mono">
        <Loader2 className="size-4 animate-spin text-primary" />
        <span>{t.common.loading}</span>
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  return <AuthenticatedShell />;
};

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ConfirmProvider>
          <ThemeProvider>
            <TextSizeProvider>
              <AuthProvider>
                <AppContent />
              </AuthProvider>
            </TextSizeProvider>
          </ThemeProvider>
        </ConfirmProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
