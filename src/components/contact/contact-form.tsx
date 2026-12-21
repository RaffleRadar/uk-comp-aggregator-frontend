"use client";

import type { ComponentProps } from "react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

const FORMSPREE_ENDPOINT = process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT ?? "";

const LISTING_REASON = "Get My Competitions Listed";

const reasonOptions = [
  "General Enquiry",
  LISTING_REASON,
  "Existing Operator Enquiry",
  "Report a Problem",
  "Partnership & Business Enquiries",
  "Press & Media Enquiries",
] as const;

type YesNo = "" | "Yes" | "No";

type FormValues = {
  name: string;
  email: string;
  reason: string;
  message: string;
  websiteUrl: string;
  platform: string;
  facebook: string;
  instagram: string;
  shareOperatorPage: YesNo;
  supportPromotion: YesNo;
  acceptTerms: boolean;
  _gotcha: string;
};

type FormErrors = Partial<Record<keyof FormValues, string>>;
type SubmitEvent = Parameters<NonNullable<ComponentProps<"form">["onSubmit"]>>[0];

const initialValues: FormValues = {
  name: "",
  email: "",
  reason: "",
  message: "",
  websiteUrl: "",
  platform: "",
  facebook: "",
  instagram: "",
  shareOperatorPage: "",
  supportPromotion: "",
  acceptTerms: false,
  _gotcha: "",
};

const cardClass = "rounded-[24px] bg-rr-surface px-5 py-5 shadow-sm sm:px-7 sm:py-6";

const fieldBase =
  "w-full rounded-xl border border-transparent bg-rr-elevated text-sm text-rr-primary outline-none transition placeholder:text-rr-muted caret-rr-primary focus-visible:border-rr-green focus-visible:ring-2 focus-visible:ring-rr-green/20";

const fieldInvalid =
  "border-red-500 dark:border-red-500/70 focus-visible:border-red-500 focus-visible:ring-red-500/25";

const labelClass = "text-sm font-medium text-rr-primary";

const errorTextClass = "text-sm text-red-600 dark:text-red-400";

const optionRowClass =
  "flex flex-col gap-3 rounded-xl bg-rr-elevated px-4 py-3 sm:flex-row sm:items-center sm:justify-between";

const termsText =
  "I understand that submitting an application does not guarantee approval or immediate integration and that any agreed promotional commitments are expected to be fulfilled.";

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidWebsite(value: string) {
  return /^(https?:\/\/)?[^\s/]+\.[^\s]+$/i.test(value);
}

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  const isListing = values.reason === LISTING_REASON;

  if (!values.name.trim()) {
    errors.name = "Enter your name.";
  }

  if (!values.email.trim()) {
    errors.email = "Enter your email address.";
  } else if (!isValidEmail(values.email.trim())) {
    errors.email = "That email address doesn't look right.";
  }

  if (!values.reason.trim()) {
    errors.reason = "Choose an option.";
  }

  if (isListing) {
    if (!values.websiteUrl.trim()) {
      errors.websiteUrl = "Enter your competition website URL.";
    } else if (!isValidWebsite(values.websiteUrl.trim())) {
      errors.websiteUrl = "That website address doesn't look right.";
    }

    if (!values.acceptTerms) {
      errors.acceptTerms = "Please confirm you understand the listing terms.";
    }
  } else if (!values.message.trim()) {
    errors.message = "Enter your message.";
  }

  return errors;
}

function ContactBadge() {
  return (
    <div className="mb-5 flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rr-elevated">
        <Image
          src="/favnew.svg"
          alt="RaffleRadar"
          width={28}
          height={28}
          className="h-7 w-7"
          priority
        />
      </div>
      <div>
        <p className="text-sm font-medium text-rr-primary">Contact RaffleRadar</p>
        <p className="text-sm text-rr-muted">We aim to respond within 24 hours.</p>
      </div>
    </div>
  );
}

type TextFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: "text" | "email" | "url";
  placeholder?: string;
  autoComplete?: string;
};

function TextField({
  id,
  label,
  value,
  onChange,
  error,
  type = "text",
  placeholder,
  autoComplete,
}: TextFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
        className={cn(fieldBase, "h-11 px-4", error && fieldInvalid)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error ? (
        <p id={`${id}-error`} className={errorTextClass}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

type YesNoFieldProps = {
  name: string;
  question: string;
  value: YesNo;
  onChange: (value: YesNo) => void;
};

function YesNoField({ name, question, value, onChange }: YesNoFieldProps) {
  return (
    <fieldset className={optionRowClass}>
      <legend className="sr-only">{question}</legend>
      <span aria-hidden className="text-sm text-rr-primary">
        {question}
      </span>
      <div className="flex shrink-0 items-center gap-6">
        {(["Yes", "No"] as const).map((option) => (
          <label
            key={option}
            className="flex cursor-pointer items-center gap-2 text-sm text-rr-primary"
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="h-4 w-4 shrink-0 cursor-pointer appearance-none rounded-full border border-rr-muted bg-transparent outline-none transition checked:border-[5px] checked:border-rr-green focus-visible:ring-2 focus-visible:ring-rr-green/40"
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ContactForm() {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isReasonOpen, setIsReasonOpen] = useState(false);
  const reasonRef = useRef<HTMLDivElement | null>(null);
  const successRef = useRef<HTMLDivElement | null>(null);

  const isListing = values.reason === LISTING_REASON;

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!reasonRef.current?.contains(event.target as Node)) {
        setIsReasonOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsReasonOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const intro = document.getElementById("contact-page-intro");
    const isMobile = window.matchMedia("(max-width: 639px)").matches;

    if (!intro || !isMobile) {
      return;
    }

    if (!isSubmitted) {
      intro.classList.remove("hidden");
      return;
    }

    intro.classList.add("hidden");

    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    return () => {
      intro.classList.remove("hidden");
    };
  }, [isSubmitted]);

  function handleChange<K extends keyof FormValues>(field: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });
    setSubmitError("");
  }

  function handleReasonSelect(reason: string) {
    setValues((current) => ({ ...current, reason }));
    setErrors((current) => {
      const next = { ...current };
      delete next.reason;
      delete next.message;
      delete next.websiteUrl;
      delete next.acceptTerms;
      return next;
    });
    setSubmitError("");
    setIsReasonOpen(false);
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();

    const nextErrors = validate(values);
    setErrors(nextErrors);
    setSubmitError("");

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      if (!FORMSPREE_ENDPOINT) {
        throw new Error("The contact form is unavailable right now. Try again later.");
      }

      const formData = new FormData();
      formData.append("name", values.name.trim());
      formData.append("email", values.email.trim());
      formData.append("reason", values.reason);

      if (isListing) {
        formData.append("competition_website_url", values.websiteUrl.trim());
        formData.append("website_platform_provider", values.platform.trim() || "Not provided");
        formData.append("facebook_page", values.facebook.trim() || "Not provided");
        formData.append("instagram_page", values.instagram.trim() || "Not provided");
        formData.append(
          "share_operator_page_on_social_media",
          values.shareOperatorPage || "Not answered",
        );
        formData.append(
          "support_raffleradar_promotion",
          values.supportPromotion || "Not answered",
        );
        formData.append("accepted_listing_terms", "Yes");
      } else {
        formData.append("message", values.message.trim());
      }

      formData.append("_gotcha", values._gotcha);
      formData.append("_subject", `RaffleRadar contact: ${values.reason}`);

      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
        body: formData,
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          payload && typeof payload === "object" && "errors" in payload
            ? Array.isArray(payload.errors) && payload.errors[0]?.message
              ? String(payload.errors[0].message)
              : ""
            : "";

        throw new Error(message || "Your enquiry didn't send. Try again.");
      }

      setIsSubmitted(true);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Your enquiry didn't send. Try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isSubmitted) {
    return (
      <div ref={successRef} className={cardClass}>
        <ContactBadge />
        <p className="text-sm font-medium uppercase tracking-[0.14em] text-rr-green">
          Message sent
        </p>
        <h2 className="mt-2 text-xl font-medium tracking-[-0.03em] text-rr-primary sm:hidden">
          Thanks, your email has been sent.
        </h2>
        <h2 className="mt-2 hidden text-2xl font-medium tracking-[-0.03em] text-rr-primary sm:block">
          Thanks, your enquiry is on its way.
        </h2>
        <p className="mt-2 hidden text-[15.5px] leading-7 text-rr-secondary sm:block">
          We have received your message and will reply by email as soon as we can.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={cn(cardClass, "relative space-y-5")}>
      <ContactBadge />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id="contact-name"
          label="Your Name"
          value={values.name}
          onChange={(value) => handleChange("name", value)}
          error={errors.name}
          autoComplete="name"
        />
        <TextField
          id="contact-email"
          label="Email Address"
          type="email"
          value={values.email}
          onChange={(value) => handleChange("email", value)}
          error={errors.email}
          autoComplete="email"
        />
      </div>

      <div ref={reasonRef} className="relative space-y-1.5">
        <label htmlFor="contact-reason-trigger" className={labelClass}>
          How Can We Help?
        </label>
        <input name="reason" value={values.reason} readOnly className="sr-only" tabIndex={-1} />
        <button
          id="contact-reason-trigger"
          type="button"
          onClick={() => setIsReasonOpen((current) => !current)}
          className={cn(
            fieldBase,
            "flex h-11 items-center justify-between px-4 text-left hover:border-rr-green/40",
            errors.reason && fieldInvalid,
          )}
          aria-haspopup="listbox"
          aria-expanded={isReasonOpen}
          aria-describedby={errors.reason ? "contact-reason-error" : undefined}
        >
          <span className={values.reason ? "text-rr-primary" : "text-rr-muted"}>
            {values.reason || "Select an option"}
          </span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            className={cn(
              "shrink-0 text-rr-muted transition-transform",
              isReasonOpen && "rotate-180",
            )}
            aria-hidden
          >
            <path
              d="M6 9l6 6 6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {isReasonOpen ? (
          <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-rr-border bg-rr-elevated shadow-lg">
            <ul role="listbox" aria-labelledby="contact-reason-trigger" className="py-1">
              {reasonOptions.map((reason) => {
                const isActive = values.reason === reason;

                return (
                  <li key={reason}>
                    <button
                      type="button"
                      className={cn(
                        "flex w-full items-center justify-between px-4 py-2 text-left text-sm transition",
                        isActive
                          ? "bg-rr-green/15 text-rr-primary"
                          : "text-rr-secondary hover:bg-rr-surface hover:text-rr-primary",
                      )}
                      onClick={() => handleReasonSelect(reason)}
                    >
                      <span>{reason}</span>
                      {isActive ? (
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          className="shrink-0 text-rr-green"
                          aria-label="Selected"
                        >
                          <path
                            d="M5 12.5l4.5 4.5L19 7.5"
                            stroke="currentColor"
                            strokeWidth="2.25"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
        {errors.reason ? (
          <p id="contact-reason-error" className={errorTextClass}>
            {errors.reason}
          </p>
        ) : null}
        {isListing ? (
          <p className="text-sm text-rr-secondary">
            Want to get your competitions featured on RaffleRadar? Please read our{" "}
            <Link href="/get-listed" className="font-medium text-rr-green underline underline-offset-2">
              Get Listed
            </Link>{" "}
            page to understand our listing requirements and application process before submitting
            your enquiry.
          </p>
        ) : null}
      </div>

      {isListing ? (
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="contact-website-url"
              label="Competition Website URL"
              type="url"
              value={values.websiteUrl}
              onChange={(value) => handleChange("websiteUrl", value)}
              error={errors.websiteUrl}
              autoComplete="url"
            />
            <TextField
              id="contact-platform"
              label="Website Platform Provider"
              value={values.platform}
              onChange={(value) => handleChange("platform", value)}
              placeholder="Zap, RaffleX, bespoke, etc."
            />
            <TextField
              id="contact-facebook"
              label="Facebook Page"
              type="url"
              value={values.facebook}
              onChange={(value) => handleChange("facebook", value)}
            />
            <TextField
              id="contact-instagram"
              label="Instagram Page"
              type="url"
              value={values.instagram}
              onChange={(value) => handleChange("instagram", value)}
            />
          </div>

          <div className="space-y-3">
            <YesNoField
              name="share-operator-page"
              question="Willing to share your RaffleRadar operator page on social media?"
              value={values.shareOperatorPage}
              onChange={(value) => handleChange("shareOperatorPage", value)}
            />
            <YesNoField
              name="support-promotion"
              question="Willing to support RaffleRadar through a website mention or other promotional activity?"
              value={values.supportPromotion}
              onChange={(value) => handleChange("supportPromotion", value)}
            />

            <div className="space-y-1.5">
              <label
                htmlFor="contact-accept-terms"
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border border-transparent bg-rr-elevated px-4 py-3",
                  errors.acceptTerms && fieldInvalid,
                )}
              >
                <span className="relative mt-1 flex h-4 w-4 shrink-0">
                  <input
                    id="contact-accept-terms"
                    type="checkbox"
                    checked={values.acceptTerms}
                    onChange={(event) => handleChange("acceptTerms", event.target.checked)}
                    className="peer h-4 w-4 cursor-pointer appearance-none rounded border border-rr-muted bg-transparent outline-none transition checked:border-rr-green checked:bg-rr-green focus-visible:ring-2 focus-visible:ring-rr-green/40"
                    aria-invalid={Boolean(errors.acceptTerms)}
                    aria-describedby={errors.acceptTerms ? "contact-accept-terms-error" : undefined}
                  />
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="pointer-events-none absolute inset-0 hidden h-4 w-4 text-rr-on-accent peer-checked:block"
                    aria-hidden
                  >
                    <path
                      d="M5 12.5l4.5 4.5L19 7.5"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="flex-1 text-sm leading-6 text-rr-primary">
                  {termsText}
                  <span className="mt-1 block text-xs text-rr-muted sm:hidden">
                    <span className="text-rr-green">*</span> Required
                  </span>
                </span>
                <span className="hidden shrink-0 text-xs text-rr-muted sm:block">
                  <span className="text-rr-green">*</span> Required
                </span>
              </label>
              {errors.acceptTerms ? (
                <p id="contact-accept-terms-error" className={errorTextClass}>
                  {errors.acceptTerms}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <label htmlFor="contact-message" className={labelClass}>
            Message
          </label>
          <textarea
            id="contact-message"
            value={values.message}
            onChange={(event) => handleChange("message", event.target.value)}
            rows={4}
            className={cn(
              fieldBase,
              "min-h-[112px] resize-y px-4 py-3 leading-6",
              errors.message && fieldInvalid,
            )}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? "contact-message-error" : undefined}
          />
          {errors.message ? (
            <p id="contact-message-error" className={errorTextClass}>
              {errors.message}
            </p>
          ) : null}
        </div>
      )}

      <div
        aria-hidden
        className="pointer-events-none absolute -left-[9999px] top-0 h-px w-px overflow-hidden"
      >
        <label htmlFor="contact-company">Leave this field empty</label>
        <input
          id="contact-company"
          name="_gotcha"
          type="text"
          value={values._gotcha}
          onChange={(event) => handleChange("_gotcha", event.target.value)}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      {submitError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300"
        >
          {submitError}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-6 text-rr-muted">
          We will reply to the email address you provide here.
        </p>
        <Button type="submit" disabled={isSubmitting} className="min-w-[168px]">
          {isSubmitting ? "Sending..." : "Send Message"}
        </Button>
      </div>
    </form>
  );
}
