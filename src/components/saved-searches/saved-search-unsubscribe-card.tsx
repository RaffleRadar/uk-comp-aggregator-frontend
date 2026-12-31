"use client";

import { TokenActionCard } from "@/components/newsletter/newsletter-token-action-card";

type SavedSearchUnsubscribeCardProps = {
  token?: string;
};

async function unsubscribeFromSavedSearch(token: string) {
  const response = await fetch("/api/saved-searches/unsubscribe", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ token }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return response.json().catch(() => null);
}

export function SavedSearchUnsubscribeCard({
  token,
}: SavedSearchUnsubscribeCardProps) {
  return (
    <TokenActionCard
      token={token}
      backHref="/profile"
      backLabel="Go to account"
      copy={{
        badge: "Alerts",
        idle: "Turn off this alert",
        pending: "Turning off...",
        title: "Turn off this alert",
        description:
          "Click below to stop emails for this one alert. Your other alerts will stay exactly as they are.",
        successTitle: "This alert is off",
        successMessage:
          "You will no longer receive emails for this alert. You can turn it back on at any time from your account.",
        missingTitle: "Missing unsubscribe link",
        missingMessage:
          "This alert unsubscribe link is incomplete. Please use the latest link from one of your alert emails.",
        errorMessage:
          "We could not reach the server right now. Please try again in a moment.",
        buttonVariant: "secondary",
      }}
      onAction={unsubscribeFromSavedSearch}
    />
  );
}
