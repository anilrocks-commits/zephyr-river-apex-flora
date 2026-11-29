import { useEffect, useState } from "react";
import { GROK_PROVIDERS, authEnabled, signIn } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";

const OAUTH_ERRORS: Record<string, string> = {
  access_denied: "Google sign-in was cancelled.",
  oAuth_code_missing: "Google did not return a login code. Try again.",
  oauth_code_verification_failed: "Google login could not be verified. Try again.",
  state_mismatch: "That login expired. Try again.",
  state_not_found: "That login expired. Try again.",
  user_info_is_missing: "Google did not return a profile.",
  email_is_missing: "Google did not share an email address.",
  id_is_missing: "Google did not return an account id.",
};

/** Read `?error=` left by a failed OAuth callback, then drop it from the URL. */
function takeOAuthError(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const code = params.get("error");
  if (!code) return null;
  const description = params.get("error_description");
  params.delete("error");
  params.delete("error_description");
  const query = params.toString();
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
  );
  return OAUTH_ERRORS[code] ?? description ?? `Sign-in failed (${code}).`;
}

export function SignInCard() {
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const message = takeOAuthError();
    if (message) setError(message);
  }, []);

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