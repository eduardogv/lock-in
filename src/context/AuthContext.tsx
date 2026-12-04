import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { queryClient } from "../lib/queryClient";
import type { Profile } from "../types/database";
import { useTranslation } from "../i18n/LanguageContext";
import { useTextSize } from "./TextSizeContext";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName?: string) => Promise<{ needsEmailConfirm: boolean }>;
  signInWithMagicLink: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Pick<Profile, "display_name" | "language" | "text_size">>) => Promise<void>;
  regenerateIngestToken: () => Promise<string>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function generateHexToken(bytes = 32): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { setLang } = useTranslation();
  const { setTextSize } = useTextSize();

  const fetchOrCreateProfile = useCallback(
    async (user: User) => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Error loading profile:", error.message);
        return;
      }

      if (data) {
        const prof = data as Profile;
        setProfile(prof);
        if (prof.language === "en" || prof.language === "es") {
          setLang(prof.language);
        }
        if (
          prof.text_size === "normal" ||
          prof.text_size === "comfortable" ||
          prof.text_size === "large" ||
          prof.text_size === "xlarge"
        ) {
          setTextSize(prof.text_size);
        }
        return;
      }

      // Fallback if trigger hasn't created profile yet
      const fallbackName =
        (user.user_metadata?.display_name as string | undefined) ||
        user.email?.split("@")[0] ||
        "User";
      const { data: created, error: insertError } = await supabase
        .from("profiles")
        .upsert({ id: user.id, display_name: fallbackName })
        .select("*")
        .single();

      if (!insertError && created) {
        setProfile(created as Profile);
      }
    },
    [setLang, setTextSize]
  );

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.user) {
        fetchOrCreateProfile(data.session.user).finally(() => {
          if (mounted) setIsLoading(false);
        });
      } else {
        setIsLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        fetchOrCreateProfile(nextSession.user);
      } else {
        setProfile(null);
        queryClient.clear();
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchOrCreateProfile]);

  const signInWithPassword = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signUp = async (email: string, password: string, displayName?: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName?.trim() || email.split("@")[0] },
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) throw error;
    return { needsEmailConfirm: !data.session };
  };

  const signInWithMagicLink = async (email: string) => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) throw error;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setProfile(null);
    queryClient.clear();
  };

  const updateProfile = async (
    updates: Partial<Pick<Profile, "display_name" | "language" | "text_size">>
  ) => {
    if (!session?.user) return;
    setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
    const { data, error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("id", session.user.id)
      .select("*")
      .single();

    if (error) throw error;
    if (data) setProfile(data as Profile);
  };

  const regenerateIngestToken = async (): Promise<string> => {
    if (!session?.user) throw new Error("Not authenticated");
    const nextToken = generateHexToken(32);
    const { data, error } = await supabase
      .from("profiles")
      .update({ ingest_token: nextToken })
      .eq("id", session.user.id)
      .select("*")
      .single();

    if (error) throw error;
    if (data) setProfile(data as Profile);
    return nextToken;
  };

  const refreshProfile = async () => {
    if (session?.user) {
      await fetchOrCreateProfile(session.user);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        isLoading,
        signInWithPassword,
        signUp,
        signInWithMagicLink,
        signOut,
        updateProfile,
        regenerateIngestToken,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
