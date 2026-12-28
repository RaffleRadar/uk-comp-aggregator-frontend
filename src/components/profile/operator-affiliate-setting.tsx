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
  "": "Links to this operator go out unchanged",
  parameter: "Added to every link to this operator, for example ref=OURCODE",
  network: "Full network link with {url} where the competition address goes",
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

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <label
        htmlFor={`affiliate-type-${operatorId}`}
        className="w-28 shrink-0 text-xs text-rr-secondary"
      >
        Affiliate link
      </label>
      <select
        id={`affiliate-type-${operatorId}`}
        value={type}
        disabled={isSaving}
        onChange={(event) => {
          setType(toType(event.target.value));
          setIsSaved(false);
          setError("");
        }}
        className="w-44 rounded-lg border border-rr-border bg-rr-elevated px-2 py-1 text-xs text-rr-primary disabled:cursor-not-allowed disabled:opacity-60"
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
          className="min-w-0 flex-1 basis-64 rounded-lg border border-rr-border bg-rr-elevated px-2 py-1 text-xs text-rr-primary placeholder:text-rr-muted disabled:cursor-not-allowed disabled:opacity-60"
        />
      ) : null}
      {isChanged || isSaving ? (
        <button
          type="button"
          disabled={!canSave}
          onClick={() => void save()}
          className="rounded-lg border border-transparent bg-rr-green px-3 py-1 text-xs font-medium text-rr-on-accent transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving ? "Saving" : "Save"}
        </button>
      ) : null}
      <span
        className={cn(
          "text-xs",
          error ? "text-rr-danger" : "text-rr-muted",
          type !== "" && "basis-full sm:pl-[7.5rem]",
        )}
        aria-live="polite"
      >
        {error
          ? error
          : isSaved
            ? "Saved. Live pages pick it up within a few minutes."
            : HINTS[type]}
      </span>
    </div>
  );
}
