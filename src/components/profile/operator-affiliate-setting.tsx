"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

type AffiliateType = "" | "parameter" | "network";

type Props = {
  operatorId: string;
  initialType: string | null;
  initialValue: string | null;
};

const SAVE_ERROR = "Failed to save the affiliate link.";

const HINTS: Record<AffiliateType, string> = {
  "": "",
  parameter: "added to the end of the link, e.g. ref=OURCODE",
  network: "network link with {url} in place of the competition address",
};

function toType(value: string | null): AffiliateType {
  return value === "parameter" || value === "network" ? value : "";
}

async function readError(response: Response) {
  try {
    const payload = (await response.json()) as { message?: unknown };

    return typeof payload.message === "string" && payload.message.trim()
      ? payload.message
      : SAVE_ERROR;
  } catch {
    return SAVE_ERROR;
  }
}

export function OperatorAffiliateSetting({
  operatorId,
  initialType,
  initialValue,
}: Props) {
  const [saved, setSaved] = useState({
    type: toType(initialType),
    value: initialValue ?? "",
  });
  const [type, setType] = useState<AffiliateType>(saved.type);
  const [value, setValue] = useState(saved.value);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [isSaved, setIsSaved] = useState(false);

  const trimmed = type === "" ? "" : value.trim();
  const isChanged = type !== saved.type || trimmed !== saved.value;
  const canSave = isChanged && !isSaving && (type === "" || trimmed !== "");

  const save = async () => {
    setIsSaving(true);
    setError("");
    setIsSaved(false);

    try {
      const response = await fetch(
        `/api/admin/operators/${encodeURIComponent(operatorId)}/affiliate`,
        {
          method: "PATCH",
          credentials: "include",
          cache: "no-store",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            affiliateType: type === "" ? null : type,
            affiliateValue: type === "" ? null : trimmed,
          }),
        },
      );

      if (!response.ok) {
        setError(await readError(response));
        return;
      }

      const payload = (await response.json()) as {
        affiliateType?: string | null;
        affiliateValue?: string | null;
      };
      const next = {
        type: toType(payload.affiliateType ?? null),
        value: payload.affiliateValue ?? "",
      };

      setSaved(next);
      setType(next.type);
      setValue(next.value);
      setIsSaved(true);
    } catch {
      setError(SAVE_ERROR);
    } finally {
      setIsSaving(false);
    }
  };

  const message =
    error || (isSaved ? "Saved. Live within a few minutes." : HINTS[type]);

  return (
    <div className="min-w-0 flex-1 basis-64">
      <div className="mb-1 flex flex-wrap items-baseline gap-x-2 text-xs sm:flex-nowrap">
        <label
          htmlFor={`affiliate-type-${operatorId}`}
          className="shrink-0 text-rr-secondary"
        >
          Affiliate link
        </label>
        <span
          title={message}
          className={cn(
            "min-w-0 sm:truncate",
            error ? "text-rr-danger" : "text-rr-muted",
          )}
          aria-live="polite"
        >
          {message}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          id={`affiliate-type-${operatorId}`}
          value={type}
          disabled={isSaving}
          onChange={(event) => {
            setType(toType(event.target.value));
            setIsSaved(false);
            setError("");
          }}
          className="h-8 w-full rounded-lg border border-rr-border bg-rr-elevated px-2 text-xs sm:w-44 text-rr-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          <option value="">None</option>
          <option value="parameter">Referral parameter</option>
          <option value="network">Affiliate network link</option>
        </select>
        {type !== "" ? (
          <input
            type="text"
            value={value}
            disabled={isSaving}
            aria-label={
              type === "parameter"
                ? "Referral parameter"
                : "Affiliate network link"
            }
            placeholder={
              type === "parameter"
                ? "ref=OURCODE"
                : "https://network.example/click?id=123&url={url}"
            }
            onKeyDown={(event) => {
              if (event.key === "Enter" && canSave) {
                void save();
              }
            }}
            onChange={(event) => {
              setValue(event.target.value);
              setIsSaved(false);
              setError("");
            }}
            className="min-w-0 flex-1 basis-48 h-8 rounded-lg border border-rr-border bg-rr-elevated px-2 text-xs text-rr-primary placeholder:text-rr-muted disabled:cursor-not-allowed disabled:opacity-60"
          />
        ) : null}
        {isChanged || isSaving ? (
          <button
            type="button"
            disabled={!canSave}
            onClick={() => void save()}
            className="rounded-lg border border-transparent h-8 bg-rr-green px-3 text-xs font-medium text-rr-on-accent transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? "Saving" : "Save"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
