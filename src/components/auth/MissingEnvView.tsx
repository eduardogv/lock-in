import React from "react";
import { KeyRound } from "lucide-react";
import { LockInLogo } from "../common/LockInLogo";
import { useTranslation } from "../../i18n/LanguageContext";

export const MissingEnvView: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg liquid-lens-raised rounded-2xl p-6 sm:p-8 space-y-5 shadow-2xl">
        <div className="flex items-center gap-3">
          <LockInLogo className="h-7 w-auto" />
          <span className="font-sans text-base font-semibold tracking-[0.2em] text-foreground">
            LOCK IN
          </span>
        </div>

        <div className="flex items-start gap-3 p-4 rounded-xl bg-surface border border-border">
          <KeyRound className="size-5 text-primary shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h1 className="text-base font-semibold text-foreground">{t.auth.missingEnvTitle}</h1>
            <p className="text-xs text-muted-foreground leading-relaxed">{t.auth.missingEnvDesc}</p>
          </div>
        </div>

        <pre className="p-4 rounded-xl bg-surface-sunken border border-border text-xs font-mono text-foreground overflow-x-auto">
{`VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key`}
        </pre>
      </div>
    </div>
  );
};
