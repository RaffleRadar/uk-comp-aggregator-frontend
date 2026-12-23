import { createHash } from "node:crypto";
import { getCache } from "@vercel/functions";
import { sanityClient } from "@/sanity/client";
import {
  OPERATOR_PROFILE_BY_ID,
  OPERATOR_PROFILE_BY_NAME,
} from "@/sanity/queries";
import type { OperatorProfile } from "@/types/operator-profile";

const PROFILE_TTL_SECONDS = 3600;
const CACHE_NAMESPACE = "operator-profile";
const CACHE_TAG = "operator-profiles";

type CachedProfile = {
  profile: OperatorProfile | null;
};

function hashKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

function profileCache() {
  return getCache({ namespace: CACHE_NAMESPACE, keyHashFunction: hashKey });
}

function isCachedProfile(value: unknown): value is CachedProfile {
  return typeof value === "object" && value !== null && "profile" in value;
}

async function readCachedProfile(key: string): Promise<CachedProfile | null> {
  try {
    const value = await profileCache().get(key);
    return isCachedProfile(value) ? value : null;
  } catch {
    return null;
  }
}

async function writeCachedProfile(
  key: string,
  profile: OperatorProfile | null,
): Promise<void> {
  try {
    await profileCache().set(
      key,
      { profile },
      { name: key, ttl: PROFILE_TTL_SECONDS, tags: [CACHE_TAG] },
    );
  } catch {}
}

async function loadProfile(
  key: string,
  query: string,
  params: Record<string, unknown>,
): Promise<OperatorProfile | null> {
  const cached = await readCachedProfile(key);

  if (cached) {
    return cached.profile;
  }

  const fetched = await sanityClient.fetch<OperatorProfile | null>(
    query,
    params,
  );
  const profile = fetched ?? null;

  await writeCachedProfile(key, profile);

  return profile;
}

export function getOperatorProfileById(
  operatorId: string,
): Promise<OperatorProfile | null> {
  return loadProfile(`id:${operatorId}`, OPERATOR_PROFILE_BY_ID, {
    operatorId,
  });
}

export function getOperatorProfileByName(
  operatorNames: string[],
): Promise<OperatorProfile | null> {
  const key = `names:${[...operatorNames].sort().join("|")}`;

  return loadProfile(key, OPERATOR_PROFILE_BY_NAME, { operatorNames });
}
