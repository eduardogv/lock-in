import React, { useState, useEffect } from "react";
import {
  Settings as SettingsIcon,
  User,
  Globe,
  Type,
  Palette,
  Smartphone,
  Copy,
  Check,
  Eye,
  EyeOff,
  RefreshCw,
  LogOut,
  Send,
  Loader2,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "../../i18n/LanguageContext";
import { useConfirm } from "../../context/ConfirmContext";
import { useTextSize } from "../../context/TextSizeContext";
import { useTheme } from "../../context/ThemeContext";
import { THEMES } from "../../lib/themes";
import { SUPABASE_URL } from "../../lib/supabase";
import { APP_VERSION } from "../../lib/version";
import type { Language, TextSize } from "../../types/database";

export const SettingsView: React.FC = () => {
  const { t, lang, setLang } = useTranslation();
  const confirm = useConfirm();
  const { textSize, setTextSize } = useTextSize();
  const { theme, setTheme } = useTheme();
  const { user, profile, updateProfile, regenerateIngestToken, signOut } = useAuth();
  const queryClient = useQueryClient();

  const [displayName, setDisplayName] = useState(profile?.display_name || "");
  const [profileSaved, setProfileSaved] = useState(false);
  const [revealToken, setRevealToken] = useState(false);
  const [copiedKey, setCopiedKey] = useState<"url" | "token" | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [testUrl, setTestUrl] = useState("https://vite.dev");
  const [testTitle, setTestTitle] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    setDisplayName(profile?.display_name || "");
  }, [profile?.display_name]);

  const endpointUrl = SUPABASE_URL
    ? `${SUPABASE_URL.replace(/\/$/, "")}/functions/v1/ingest-clip`
    : "https://<your-project-ref>.supabase.co/functions/v1/ingest-clip";

  const ingestToken = profile?.ingest_token || "";

  const handleCopy = async (key: "url" | "token", value: string) => {
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({ display_name: displayName.trim() || null });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 1500);
  };

  const handleLanguageSelect = async (nextLang: Language) => {
    setLang(nextLang);
    await updateProfile({ language: nextLang }).catch(() => {});
  };

  const handleTextSizeSelect = async (nextSize: TextSize) => {
    setTextSize(nextSize);
    await updateProfile({ text_size: nextSize }).catch(() => {});
  };

  const handleRegenerate = async () => {
    const ok = await confirm({
      title: t.settings.regenerateToken,
      description: t.settings.regenerateConfirm,
      confirmLabel: t.settings.regenerateToken,
      variant: "warning",
    });
    if (!ok) return;
    setIsRegenerating(true);
    try {
      await regenerateIngestToken();
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleTestEndpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingestToken || !testUrl.trim()) return;
    setIsTesting(true);
    setTestResult(null);

    try {
      const payload: { url: string; title?: string } = { url: testUrl.trim() };
      if (testTitle.trim()) {
        payload.title = testTitle.trim();
      }
      const res = await fetch(endpointUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ingestToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setTestResult({
          ok: false,
          message: `${t.settings.testError} (${res.status}): ${json?.error || res.statusText}`,
        });
      } else {
        setTestResult({
          ok: true,
          message: `${t.settings.testSuccess} (${res.status}): "${json.clip?.title || payload.url}"`,
        });
        if (user?.id) {
          queryClient.invalidateQueries({ queryKey: ["clips", user.id] });
        }
      }
    } catch (err) {
      setTestResult({
        ok: false,
        message: `${t.settings.testError}: ${err instanceof Error ? err.message : "Network error"}`,
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl bg-surface-raised border border-border flex items-center justify-center shadow-sm">
          <SettingsIcon className="size-5 text-primary" />
        </div>
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground">{t.settings.title}</h2>
          <p className="text-xs text-muted-foreground">{t.settings.subtitle}</p>
        </div>
      </div>

      {/* 1. Account */}
      <section className="liquid-lens rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="size-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">{t.settings.accountTitle}</h3>
          </div>
          <button
            type="button"
            onClick={() => signOut().catch(console.error)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 text-xs font-medium cursor-pointer"
          >
            <LogOut className="size-3.5" />
            <span>{t.auth.signOut}</span>
          </button>
        </div>

        <div className="text-xs text-muted-foreground">
          {t.settings.emailLabel}:{" "}
          <span className="font-mono text-foreground">{user?.email}</span>
        </div>

        <form onSubmit={handleSaveName} className="flex items-end gap-2">
          <div className="flex-1 space-y-1">
            <label className="text-2xs font-mono text-muted-foreground uppercase">
              {t.settings.displayNameLabel}
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-xs text-foreground outline-none focus:border-primary/60"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold cursor-pointer"
          >
            {profileSaved ? t.settings.profileSaved : t.settings.saveProfile}
          </button>
        </form>
      </section>

      {/* 2. Theme */}
      <section className="liquid-lens rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Palette className="size-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">{t.settings.themeTitle}</h3>
        </div>
        <p className="text-xs text-muted-foreground">{t.settings.themeDesc}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-1">
          {THEMES.map((opt) => {
            const isSelected = theme === opt.id;
            const modeLabel =
              opt.mode === "light" ? t.settings.themeModeLight : t.settings.themeModeDark;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`flex items-center justify-between gap-2.5 p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-primary/15 border-primary/50 text-foreground"
                    : "bg-surface border-border text-muted-foreground hover:text-foreground hover:border-border-strong"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="flex h-7 w-9 shrink-0 overflow-hidden rounded-lg border border-black/15"
                    aria-hidden="true"
                  >
                    <span className="h-full w-1/3" style={{ backgroundColor: opt.swatches.bg }} />
                    <span
                      className="h-full w-1/3"
                      style={{ backgroundColor: opt.swatches.surface }}
                    />
                    <span
                      className="h-full w-1/3 flex items-center justify-center"
                      style={{ backgroundColor: opt.swatches.raised }}
                    >
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: opt.swatches.primary }}
                      />
                    </span>
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-foreground truncate">
                      {t.settings.themes[opt.id]}
                    </div>
                    <div className="text-[10px] font-mono text-muted-foreground">{modeLabel}</div>
                  </div>
                </div>
                {isSelected && <Check className="size-3.5 text-primary shrink-0" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Language & Typography */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="liquid-lens rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Globe className="size-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">{t.settings.languageTitle}</h3>
          </div>
          <p className="text-xs text-muted-foreground">{t.settings.languageDesc}</p>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {(
              [
                { id: "en" as Language, label: "English" },
                { id: "es" as Language, label: "Español" },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleLanguageSelect(opt.id)}
                className={`py-2 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  lang === opt.id
                    ? "bg-primary/20 border-primary/50 text-foreground"
                    : "bg-surface border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        <section className="liquid-lens rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Type className="size-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">{t.settings.textSizeTitle}</h3>
          </div>
          <p className="text-xs text-muted-foreground">{t.settings.textSizeDesc}</p>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {(
              [
                { id: "normal" as TextSize, label: t.settings.textSizes.normal },
                { id: "comfortable" as TextSize, label: t.settings.textSizes.comfortable },
                { id: "large" as TextSize, label: t.settings.textSizes.large },
                { id: "xlarge" as TextSize, label: t.settings.textSizes.xlarge },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleTextSizeSelect(opt.id)}
                className={`py-2 px-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  textSize === opt.id
                    ? "bg-primary/20 border-primary/50 text-foreground"
                    : "bg-surface border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-muted-foreground pt-1 border-t border-border">
            {t.settings.textSizePreview}
          </p>
        </section>
      </div>

      {/* 3. iOS Share Shortcut Setup */}
      <section className="liquid-lens rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Smartphone className="size-4 text-primary" />
          <div>
            <h3 className="text-sm font-semibold text-foreground">{t.settings.shortcutTitle}</h3>
            <p className="text-xs text-muted-foreground">{t.settings.shortcutDesc}</p>
          </div>
        </div>

        {/* Endpoint URL */}
        <div className="space-y-1.5">
          <label className="text-2xs font-mono text-muted-foreground uppercase">
            {t.settings.endpointLabel}
          </label>
          <div className="flex items-center gap-2">
            <code className="flex-1 px-3 py-2 rounded-xl bg-surface-sunken border border-border text-xs font-mono text-foreground truncate select-all">
              {endpointUrl}
            </code>
            <button
              type="button"
              onClick={() => handleCopy("url", endpointUrl)}
              className="px-3 py-2 rounded-xl bg-surface border border-border text-xs text-foreground hover:bg-surface-raised flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copiedKey === "url" ? (
                <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="size-3.5" />
              )}
              <span>{copiedKey === "url" ? t.common.copied : t.common.copy}</span>
            </button>
          </div>
        </div>

        {/* Personal Ingest Token */}
        <div className="space-y-1.5">
          <label className="text-2xs font-mono text-muted-foreground uppercase">
            {t.settings.tokenLabel}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <code className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-surface-sunken border border-border text-xs font-mono text-foreground truncate">
              {ingestToken
                ? revealToken
                  ? ingestToken
                  : `${ingestToken.slice(0, 8)}................................${ingestToken.slice(-6)}`
                : t.common.loading}
            </code>

            <button
              type="button"
              onClick={() => setRevealToken((prev) => !prev)}
              className="px-3 py-2 rounded-xl bg-surface border border-border text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 cursor-pointer"
            >
              {revealToken ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              <span>{revealToken ? t.settings.hideToken : t.settings.revealToken}</span>
            </button>

            <button
              type="button"
              onClick={() => handleCopy("token", ingestToken)}
              disabled={!ingestToken}
              className="px-3 py-2 rounded-xl bg-surface border border-border text-xs text-foreground hover:bg-surface-raised flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {copiedKey === "token" ? (
                <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="size-3.5" />
              )}
              <span>{copiedKey === "token" ? t.common.copied : t.common.copy}</span>
            </button>

            <button
              type="button"
              onClick={handleRegenerate}
              disabled={isRegenerating}
              className="px-3 py-2 rounded-xl bg-surface border border-border text-xs text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`size-3.5 ${isRegenerating ? "animate-spin" : ""}`} />
              <span>{t.settings.regenerateToken}</span>
            </button>
          </div>
        </div>

        {/* 1-Click Test Endpoint */}
        <form
          onSubmit={handleTestEndpoint}
          className="p-4 rounded-xl bg-surface/60 border border-border space-y-3"
        >
          <div className="text-xs font-semibold text-foreground">{t.settings.testSectionTitle}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="url"
              required
              value={testUrl}
              onChange={(e) => setTestUrl(e.target.value)}
              placeholder={t.settings.testUrlPlaceholder}
              className="px-3 py-2 rounded-xl bg-surface-sunken border border-border text-xs font-mono text-foreground placeholder:text-subtle-foreground outline-none focus:border-primary/60"
            />
            <input
              type="text"
              value={testTitle}
              onChange={(e) => setTestTitle(e.target.value)}
              placeholder={t.settings.testTitlePlaceholder}
              className="px-3 py-2 rounded-xl bg-surface-sunken border border-border text-xs text-foreground placeholder:text-subtle-foreground outline-none focus:border-primary/60"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="submit"
              disabled={isTesting || !ingestToken || !testUrl.trim()}
              className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isTesting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Send className="size-3.5" />
              )}
              <span>{isTesting ? t.settings.testingButton : t.settings.testButton}</span>
            </button>

            {testResult && (
              <span
                className={`text-xs font-mono px-2.5 py-1 rounded-lg border ${
                  testResult.ok
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                    : "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300"
                }`}
              >
                {testResult.message}
              </span>
            )}
          </div>
        </form>

        {/* Instructions */}
        <div className="p-4 rounded-xl bg-surface border border-border space-y-2">
          <h4 className="text-xs font-semibold text-foreground">{t.settings.instructionsTitle}</h4>
          <ol className="list-decimal list-inside space-y-1.5 text-xs text-muted-foreground leading-relaxed">
            {t.settings.instructionsSteps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="pt-2 pb-4 text-center text-2xs font-mono text-subtle-foreground select-none">
        Lock In v{APP_VERSION}
      </footer>
    </div>
  );
};
