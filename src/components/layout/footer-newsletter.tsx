"use client";

import type { ComponentProps, MouseEvent } from "react";
import { useRef, useState } from "react";
import { IconMail } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { useNewsletter } from "@/contexts/newsletter-context";
import { subscribeToNewsletter } from "@/lib/api";
import { cn } from "@/lib/cn";

type SubmitEvent = Parameters<NonNullable<ComponentProps<"form">["onSubmit"]>>[0];

const fieldBase =
  "h-11 w-full rounded-xl border border-rr-border bg-rr-elevated px-3 text-sm sm:px-4 text-rr-primary cursor-pointer focus:cursor-text outline-none transition placeholder:text-rr-muted caret-rr-primary focus-visible:border-rr-green focus-visible:ring-2 focus-visible:ring-rr-green/20";

const fieldInvalid =
  "border-red-500 dark:border-red-500/70 focus-visible:border-red-500 focus-visible:ring-red-500/25";

const messageBox =
  "mt-4 flex min-h-[72px] items-center rounded-xl bg-rr-elevated px-4 py-3 text-sm";

const cardActive =
  "focus-within:border-rr-green focus-within:shadow-[0_0_24px_-6px_var(--accent)] group-hover:-translate-y-1 group-hover:border-rr-green group-hover:shadow-[0_0_24px_-6px_var(--accent)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0";

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function FooterNewsletter({ className }: { className?: string }) {
  const { status: authStatus } = useAuth();
  const {
    state,
    isLoading,
    error: stateError,
    refetch,
    markSubscribedLocally,
  } = useNewsletter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");

  const isResolved =
    authStatus !== "loading" &&
    !isLoading &&
    (state !== null || stateError !== null);
  const isAwaitingConfirmation =
    status === "success" || (isResolved && state === "pending");
  const isSubscribed =
    !isAwaitingConfirmation && isResolved && state === "subscribed";
  const isFormVisible = isResolved && !isAwaitingConfirmation && !isSubscribed;

  function handleCardClick(event: MouseEvent<HTMLElement>) {
    const target = event.target as HTMLElement;
    if (target.closest("button, input")) {
      return;
    }
    inputRef.current?.focus();
  }

  function handleChange(value: string) {
    setEmail(value);
    if (error) {
      setError("");
    }
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();

    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setError("Enter your email address.");
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      setError("That email address doesn't look right.");
      return;
    }

    setStatus("submitting");
    setError("");

    try {
      await subscribeToNewsletter(trimmedEmail);
      setEmail("");
      setStatus("success");
      markSubscribedLocally();
      if (authStatus === "authenticated") {
        refetch();
      }
    } catch (submitError) {
      setStatus("idle");
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We couldn't sign you up right now. Try again.",
      );
    }
  }

  return (
    <section
      aria-labelledby="footer-newsletter-heading"
      onClick={isFormVisible ? handleCardClick : undefined}
      className={cn(isFormVisible && "group cursor-pointer", className)}
    >
      <div
        className={cn(
          "rounded-2xl border border-rr-border bg-rr-surface px-4 py-5 transition duration-300 ease-out sm:px-5",
          isFormVisible && cardActive,
        )}
      >
        <div className="flex items-center gap-3">
          <IconMail size={26} stroke={1.75} className="shrink-0 text-rr-green" aria-hidden="true" />
          <h2
            id="footer-newsletter-heading"
            className="text-lg font-semibold leading-tight tracking-[-0.2px] text-rr-primary"
          >
            Weekly Competition <span className="text-rr-green">Picks</span>
          </h2>
        </div>
        <p className="mt-2 text-sm text-rr-secondary">
          Our pick of UK prize competitions, delivered weekly.
        </p>

        {isAwaitingConfirmation ? (
          <p
            className={cn(messageBox, "text-rr-primary")}
            aria-live="polite"
          >
            Check your email and click the link to confirm your signup. The email can take a little longer to arrive.
          </p>
        ) : isSubscribed ? (
          <p className={cn(messageBox, "text-rr-primary")}>
            You&apos;re subscribed to Weekly Competition Picks.
          </p>
        ) : !isFormVisible ? (
          <div className="mt-4 min-h-[72px]" aria-hidden="true" />
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-4">
            <div className="flex items-start gap-2 sm:gap-3">
              <div className="min-w-0 flex-1">
                <label htmlFor="footer-newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  ref={inputRef}
                  id="footer-newsletter-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="Your email address"
                  value={email}
                  onChange={(event) => handleChange(event.target.value)}
                  className={cn(fieldBase, error && fieldInvalid)}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "footer-newsletter-message" : undefined}
                />
              </div>
              <Button
                type="submit"
                className="h-11 shrink-0 px-3 sm:px-5"
                disabled={status === "submitting"}
              >
                {status === "submitting" ? "Joining..." : "Subscribe free"}
              </Button>
            </div>
            {error ? (
              <p
                id="footer-newsletter-message"
                className="mt-2 text-sm text-red-600 dark:text-red-400"
                aria-live="polite"
              >
                {error}
              </p>
            ) : null}
            <p className="mt-3 text-xs text-rr-muted">Unsubscribe anytime.</p>
          </form>
        )}
      </div>
    </section>
  );
}
