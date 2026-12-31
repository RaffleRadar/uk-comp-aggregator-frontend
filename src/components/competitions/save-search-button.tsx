"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { IconBellRinging } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { SignInModal } from "@/components/auth/sign-in-modal";
import { useAuth } from "@/contexts/auth-context";
import { pushEvent } from "@/lib/analytics";
import { protectedFetch } from "@/lib/protected-fetch";
import { getCategoryGroupLabel, getCategoryLabel } from "@/lib/category-labels";
import { cn } from "@/lib/cn";

type SavedSearchResponse = {
  id: string;
  name: string;
  filters: Record<string, string | number | boolean | null>;
  alertsEnabled: boolean;
  createdAt: string;
  lastSentAt: string | null;
};

type FeedbackState =
  | { type: "success"; message: string; hint: string }
  | { type: "info"; message: string }
  | { type: "error"; message: string };

const stringParams = [
  "website",
  "operator",
  "category",
  "closing",
  "search",
  "sortBy",
  "sortOrder",
] as const;

const numberParams = [
  "minTicketPrice",
  "maxTicketPrice",
  "minPrizeValue",
] as const;

const booleanParams = [
  "cashAlternative",
  "instantPrizes",
  "excludeInstant",
  "excludeFree",
  "excludeGames",
  "freeOnly",
] as const;

const nonMeaningfulOnlyParams = new Set([
  "sortBy",
  "sortOrder",
  "closing",
  "excludeInstant",
  "excludeFree",
  "spend",
]);

const mostUndersoldPresetParams = ["closing", "excludeInstant", "excludeFree"] as const;

function isMostUndersoldSort(payload: Record<string, string | number | boolean>) {
  return payload["sortBy"] === "percentSold" && payload["sortOrder"] === "asc";
}

function parseSavedSearchParams(searchParams: URLSearchParams) {
  const payload: Record<string, string | number | boolean> = {};

  for (const key of stringParams) {
    const value = searchParams.get(key)?.trim();

    if (!value) {
      continue;
    }

    payload[key] = value;
  }

  if (!payload["search"]) {
    const q = searchParams.get("q")?.trim();
    if (q) payload["search"] = q;
  }

  for (const key of numberParams) {
    const value = searchParams.get(key)?.trim();

    if (!value) {
      continue;
    }

    const parsed = Number(value);

    if (!Number.isFinite(parsed)) {
      continue;
    }

    payload[key] = parsed;
  }

  for (const key of booleanParams) {
    const value = searchParams.get(key)?.trim();

    if (value !== "true" && value !== "false") {
      continue;
    }

    payload[key] = value === "true";
  }

  if (isMostUndersoldSort(payload)) {
    for (const key of mostUndersoldPresetParams) {
      delete payload[key];
    }
  }

  return payload;
}

function hasMeaningfulFilters(payload: Record<string, string | number | boolean>) {
  return Object.keys(payload).some((key) => !nonMeaningfulOnlyParams.has(key));
}

const genericAlertDescription =
  "Receive one daily email alert with new competitions matching this search.";

function resolveCategoryOnlyLabel(payload: Record<string, string | number | boolean>) {
  const filterKeys = Object.keys(payload).filter(
    (key) => key !== "sortBy" && key !== "sortOrder",
  );

  if (filterKeys.length !== 1 || filterKeys[0] !== "category") {
    return null;
  }

  const category = String(payload["category"]).trim();
  const groupLabel = getCategoryGroupLabel(category);

  if (groupLabel) {
    return groupLabel;
  }

  if (category.includes(",") || category.toLowerCase() === "other") {
    return null;
  }

  return getCategoryLabel(category);
}

function buildAlertDescription(payload: Record<string, string | number | boolean>) {
  const categoryLabel = resolveCategoryOnlyLabel(payload);

  if (!categoryLabel) {
    return genericAlertDescription;
  }

  return `Receive one daily email alert with all new competitions added to the ${categoryLabel} category.`;
}

function normalizeFilterValue(value: string | number | boolean) {
  if (typeof value === "string") {
    const compactedValue = value.trim().toLowerCase();

    if (compactedValue === "true") {
      return true;
    }

    if (compactedValue === "false") {
      return false;
    }

    const numericValue = Number(compactedValue);

    if (compactedValue !== "" && Number.isFinite(numericValue)) {
      return numericValue;
    }

    return compactedValue;
  }

  return value;
}

function buildFiltersComparisonKey(
  filters: Record<string, string | number | boolean | null | undefined>,
) {
  const normalizedEntries = Object.entries(filters).reduce<
    Array<readonly [string, string | number | boolean]>
  >((entries, [key, value]) => {
      if (value === undefined || value === null) {
        return entries;
      }

      if (key === "sortBy" || key === "sortOrder") {
        return entries;
      }

      entries.push([key, normalizeFilterValue(value)] as const);
      return entries;
    }, [])
    .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey));

  return JSON.stringify(Object.fromEntries(normalizedEntries));
}

async function readResponseBody(response: Response) {
  const rawBody = await response.text();

  if (!rawBody) {
    return null;
  }

  try {
    return JSON.parse(rawBody) as { message?: string; name?: string };
  } catch {
    return null;
  }
}

export function SaveSearchButton() {
  const searchParams = useSearchParams();
  const { status, user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [isSignInModalOpen, setIsSignInModalOpen] = useState(false);
  const [savedSearches, setSavedSearches] = useState<SavedSearchResponse[] | null>(null);
  const [savedSearchesUserId, setSavedSearchesUserId] = useState<string | null>(null);
  const restoreFocusRef = useRef<HTMLButtonElement | null>(null);
  const lastFetchedSavedSearchesUserIdRef = useRef<string | null>(null);

  const payload = useMemo(
    () => parseSavedSearchParams(searchParams),
    [searchParams],
  );
  const canSave = useMemo(() => hasMeaningfulFilters(payload), [payload]);
  const alertDescription = useMemo(() => buildAlertDescription(payload), [payload]);
  const isSectionPage = searchParams.has("section");
  const isSignedIn = status === "authenticated";
  const userId = user?.id ?? null;
  const payloadComparisonKey = useMemo(
    () => buildFiltersComparisonKey(payload),
    [payload],
  );
  const isAlreadySaved = useMemo(
    () =>
      isSignedIn &&
      canSave &&
      userId !== null &&
      savedSearchesUserId === userId &&
      savedSearches !== null &&
      savedSearches.some(
        (savedSearch) =>
          buildFiltersComparisonKey(savedSearch.filters) === payloadComparisonKey,
      ),
    [canSave, isSignedIn, payloadComparisonKey, savedSearches, savedSearchesUserId, userId],
  );
  const isDisabled = !canSave || isSubmitting || isAlreadySaved;

  useEffect(() => {
    if (!isSignedIn || !userId) {
      lastFetchedSavedSearchesUserIdRef.current = null;
      return;
    }

    if (lastFetchedSavedSearchesUserIdRef.current === userId) {
      return;
    }

    lastFetchedSavedSearchesUserIdRef.current = userId;

    let cancelled = false;

    void protectedFetch("/api/saved-searches", {
      method: "GET",
    })
      .then(async (response) => {
        if (!response.ok) {
          return null;
        }

        return (await response.json()) as SavedSearchResponse[];
      })
      .then((responseBody) => {
        if (cancelled || !responseBody) {
          return;
        }

        setSavedSearchesUserId(userId);
        setSavedSearches(responseBody);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isSignedIn, userId]);

  const closeSignInModal = useCallback(
    (options?: { restoreFocus?: boolean }) => {
      setIsSignInModalOpen(false);
      const shouldRestoreFocus = options?.restoreFocus !== false;
      const trigger = restoreFocusRef.current;
      restoreFocusRef.current = null;

      if (!shouldRestoreFocus || !trigger) {
        return;
      }

      window.setTimeout(() => {
        if (trigger.isConnected) {
          trigger.focus();
        }
      }, 0);
    },
    [],
  );

  const openSignInModal = useCallback((trigger: HTMLButtonElement | null) => {
    restoreFocusRef.current = trigger;
    setIsSignInModalOpen(true);
  }, []);

  async function handleSave() {
    setIsSubmitting(true);
    setFeedback(null);

    try {
      const requestBody = { ...payload };
      delete requestBody["sortBy"];
      delete requestBody["sortOrder"];

      const response = await protectedFetch("/api/saved-searches", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });
      const body = await readResponseBody(response);

      if (!response.ok) {
        if (response.status === 409) {
          setFeedback({
            type: "info",
            message: "You already have an alert for this search.",
          });
          return;
        }

        const message =
          body?.message?.trim() ||
          (response.status === 400
            ? "This search needs at least one real filter before you can set an alert."
            : "We could not set up this alert. Please try again.");

        setFeedback({
          type: "error",
          message,
        });
        return;
      }

      pushEvent("alert_saved");

      const savedSearch = body as SavedSearchResponse | null;
      const savedName = savedSearch?.name?.trim() || "this search";

      if (savedSearch) {
        setSavedSearchesUserId(userId);
        setSavedSearches((current) => {
          if (!current) {
            return [savedSearch];
          }

          return [savedSearch, ...current.filter((item) => item.id !== savedSearch.id)];
        });
      }

      setFeedback({
        type: "success",
        message: `Alert saved as "${savedName}". We'll email you when something new matches.`,
        hint:
          "Alerts match the competition title, so if a make or model appears with different wording it is worth setting an alert for each version.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "We could not set up this alert. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isSectionPage || !canSave) {
    return null;
  }

  return (
    <div className="container py-3">
      <div className="flex flex-col gap-3 rounded-2xl border border-rr-border bg-rr-surface p-2.5 shadow-sm sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="hidden space-y-1 sm:block">
            <p className="text-sm font-medium text-rr-primary">Search alerts</p>
            <p className="text-sm text-rr-secondary">{alertDescription}</p>
          </div>

          <Button
            type="button"
            disabled={isDisabled}
            className={cn(
              "w-full sm:w-auto",
              !canSave
                ? "cursor-not-allowed opacity-60"
                : "",
              isAlreadySaved
                ? "border-rr-green-border bg-rr-green-bg text-rr-green opacity-100 hover:opacity-100 disabled:cursor-default disabled:opacity-100"
                : "",
            )}
            onClick={(event) => {
              if (!canSave || isSubmitting || isAlreadySaved) {
                return;
              }

              if (!isSignedIn) {
                openSignInModal(event.currentTarget);
                return;
              }

              void handleSave();
            }}
          >
            {isAlreadySaved ? (
              "Alert live"
            ) : isSubmitting ? (
              "Saving..."
            ) : (
              <>
                <IconBellRinging aria-hidden="true" className="h-5 w-5 shrink-0" />
                Get Alerts for This Search
              </>
            )}
          </Button>
          <p className="text-center text-xs text-rr-secondary sm:hidden">
            Free alerts when new competitions appear.
          </p>
        </div>

        {feedback ? (
          <div
            role="alert"
            className={cn(
              "rounded-xl border px-4 py-3 text-sm",
              feedback.type === "success"
                ? "border-rr-border bg-rr-elevated text-rr-primary"
                : feedback.type === "info"
                  ? "border-rr-border bg-rr-elevated text-rr-primary"
                : "border-red-300 bg-red-50 text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300",
            )}
          >
            <p>{feedback.message}</p>
            {feedback.type === "success" ? (
              <p className="mt-2 text-rr-secondary">{feedback.hint}</p>
            ) : null}
          </div>
        ) : null}
      </div>

      <SignInModal isOpen={isSignInModalOpen} onClose={closeSignInModal} />
    </div>
  );
}
