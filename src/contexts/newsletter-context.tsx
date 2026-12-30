"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@/contexts/auth-context";
import { AuthClientError } from "@/lib/auth-client";
import { protectedFetch } from "@/lib/protected-fetch";

type NewsletterState = "subscribed" | "pending" | "not_subscribed";

type NewsletterContextValue = {
  state: NewsletterState | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  markSubscribedLocally: () => void;
  markConfirmedLocally: () => void;
  markUnsubscribedLocally: () => void;
};

type LocalState = "subscribed" | "pending" | "not_subscribed";

const LOCAL_STORAGE_KEY = "newsletter_subscribed";
const LOCAL_VALUE_SUBSCRIBED = "1";
const LOCAL_VALUE_PENDING = "pending";

const NewsletterContext = createContext<NewsletterContextValue | null>(null);

function readLocalState(): LocalState {
  try {
    const value = localStorage.getItem(LOCAL_STORAGE_KEY);

    if (value === LOCAL_VALUE_PENDING) {
      return "pending";
    }

    return value === LOCAL_VALUE_SUBSCRIBED ? "subscribed" : "not_subscribed";
  } catch {
    return "not_subscribed";
  }
}

function persistLocalState(value: LocalState) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    if (value === "subscribed") {
      localStorage.setItem(LOCAL_STORAGE_KEY, LOCAL_VALUE_SUBSCRIBED);
    } else if (value === "pending") {
      localStorage.setItem(LOCAL_STORAGE_KEY, LOCAL_VALUE_PENDING);
    } else {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    }
  } catch {}
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

async function newsletterRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await protectedFetch(`/api/newsletter${path}`, init);

  if (!response.ok) {
    const raw = await response.text();
    let message = `HTTP ${response.status}`;

    if (raw) {
      try {
        const parsed = JSON.parse(raw) as { message?: string };
        message = parsed.message ?? message;
      } catch {
        message = raw;
      }
    }

    throw new AuthClientError(message, response.status);
  }

  return response.json() as Promise<T>;
}

export function NewsletterProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { status } = useAuth();
  const isAuthenticated = status === "authenticated";

  const [serverState, setServerState] = useState<NewsletterState | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localState, setLocalState] = useState<LocalState | null>(null);

  const fetchState = useCallback(async () => {
    if (!isAuthenticated) {
      setServerState(null);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const response = await newsletterRequest<{ state: NewsletterState }>(
        "/me",
      );
      setServerState(response.state);
      persistLocalState(response.state);
      setLocalState(response.state);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load newsletter state."));
      setServerState(null);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setLocalState(readLocalState());
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchState();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [fetchState]);

  const markSubscribedLocally = useCallback(() => {
    if (readLocalState() === "subscribed") {
      return;
    }
    persistLocalState("pending");
    setLocalState("pending");
  }, []);

  const markConfirmedLocally = useCallback(() => {
    persistLocalState("subscribed");
    setLocalState("subscribed");
    if (isAuthenticated) {
      void fetchState();
    }
  }, [isAuthenticated, fetchState]);

  const markUnsubscribedLocally = useCallback(() => {
    persistLocalState("not_subscribed");
    setLocalState("not_subscribed");
    if (isAuthenticated) {
      void fetchState();
    }
  }, [isAuthenticated, fetchState]);

  const effectiveState: NewsletterState | null = useMemo(() => {
    if (isAuthenticated) {
      return serverState;
    }
    return localState;
  }, [isAuthenticated, serverState, localState]);

  const value = useMemo<NewsletterContextValue>(
    () => ({
      state: effectiveState,
      isLoading,
      error,
      refetch: fetchState,
      markSubscribedLocally,
      markConfirmedLocally,
      markUnsubscribedLocally,
    }),
    [
      effectiveState,
      isLoading,
      error,
      fetchState,
      markSubscribedLocally,
      markConfirmedLocally,
      markUnsubscribedLocally,
    ],
  );

  return (
    <NewsletterContext.Provider value={value}>
      {children}
    </NewsletterContext.Provider>
  );
}

export function useNewsletter() {
  const context = useContext(NewsletterContext);
  if (!context) {
    throw new Error("useNewsletter must be used within NewsletterProvider");
  }
  return context;
}
