import { useState } from "react";
import { GROK_PROVIDERS, authEnabled, signIn } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";

export function SignInCard() {
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mx-auto w-full max-w-sm rounded-xl bg-surface p-6 shadow-[var(--shadow-border)]">
      <h1 className="font-display text-2xl font-medium text-fg">Sign in</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Your watch list is yours. Scores already on file open right away. A new
        school is filled in overnight.
      </p>
      {authEnabled ? (
        <div className="mt-4 flex flex-col gap-2">
          {GROK_PROVIDERS.map((provider) => (
            <Button
              key={provider.providerId}
              type="button"
              variant="secondary"
              className="w-full"
              disabled={pending !== null}
              onClick={() => {
                setError(null);
                setPending(provider.providerId);
                void signIn(provider.providerId, { callbackURL: "/" }).catch((err: unknown) => {
                  setPending(null);
                  setError(err instanceof Error ? err.message : "Sign-in failed");
                });
              }}
            >
              {pending === provider.providerId
                ? "Opening…"
                : `Continue with ${provider.label}`}
            </Button>
          ))}
          {error ? <p className="text-sm text-rose-300">{error}</p> : null}
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted">Sign-in is disabled.</p>
      )}
    </div>
  );
}