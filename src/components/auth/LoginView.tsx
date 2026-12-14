import React, { useState } from "react";
import { Mail, Lock, Sparkles, ArrowRight, Loader2, Globe } from "lucide-react";
import { LockInLogo } from "../common/LockInLogo";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "../../i18n/LanguageContext";

export const LoginView: React.FC = () => {
  const { signInWithPassword, signUp, signInWithMagicLink } = useAuth();
  const { t, lang, setLang } = useTranslation();

  const [authTab, setAuthTab] = useState<"password" | "magic">("password");
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setIsSubmitting(true);

    try {
      if (authTab === "magic") {
        await signInWithMagicLink(email.trim());
        setInfoMsg(t.auth.magicLinkSent);
      } else if (isSignUp) {
        const res = await signUp(email.trim(), password, displayName);
        if (res.needsEmailConfirm) {
          setInfoMsg(t.auth.signUpSent);
        }
      } else {
        await signInWithPassword(email.trim(), password);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 pt-safe pb-safe">
      <div className="w-full max-w-md liquid-lens-raised rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
        {/* Top Row: Logo + Language Switch */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <LockInLogo className="h-6 w-auto" />
            <span className="font-sans text-sm font-semibold tracking-[0.2em] text-foreground">
              LOCK IN
            </span>
          </div>

          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "es" : "en")}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface border border-border text-xs font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <Globe className="size-3.5 text-primary" />
            <span className="uppercase">{lang}</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            {t.auth.welcomeTitle}
          </h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {t.auth.welcomeSubtitle}
          </p>
        </div>

        {/* Auth Method Tabs */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-surface-sunken border border-border text-xs">
          <button
            type="button"
            onClick={() => {
              setAuthTab("password");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`py-2 rounded-lg font-medium transition-colors cursor-pointer ${
              authTab === "password"
                ? "bg-surface-raised text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.auth.tabPassword}
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab("magic");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`py-2 rounded-lg font-medium transition-colors cursor-pointer ${
              authTab === "magic"
                ? "bg-surface-raised text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.auth.tabMagicLink}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {authTab === "password" && isSignUp && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {t.auth.displayNameLabel}
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t.auth.displayNamePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border text-sm text-foreground placeholder:text-subtle-foreground outline-none focus:border-primary/60"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Mail className="size-3.5" />
              <span>{t.auth.emailLabel}</span>
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.auth.emailPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border text-sm text-foreground placeholder:text-subtle-foreground outline-none focus:border-primary/60"
            />
          </div>

          {authTab === "password" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Lock className="size-3.5" />
                <span>{t.auth.passwordLabel}</span>
              </label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete={isSignUp ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.auth.passwordPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border text-sm text-foreground placeholder:text-subtle-foreground outline-none focus:border-primary/60"
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
          >
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : authTab === "magic" ? (
              <Sparkles className="size-4" />
            ) : (
              <ArrowRight className="size-4" />
            )}
            <span>
              {authTab === "magic"
                ? t.auth.sendMagicLink
                : isSignUp
                ? t.auth.signUpButton
                : t.auth.signInButton}
            </span>
          </button>
        </form>

        {authTab === "password" && (
          <div className="pt-2 border-t border-border flex items-center justify-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setIsSignUp((prev) => !prev);
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className="text-primary hover:text-primary-hover font-medium cursor-pointer"
            >
              {isSignUp ? t.auth.modeSignIn : t.auth.modeSignUp}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
