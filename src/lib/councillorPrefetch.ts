import { queryOptions, type QueryClient } from "@tanstack/react-query";
import {
  getPublicWardSummary,
  getStaticWardSummary,
  getWardCommunityChannels,
} from "@/lib/wardDirectory";
import { getPublicWardActivity } from "@/lib/publicWardActivity";

const WARD_CACHE_STALE_MS = 2 * 60 * 1000;

export function wardSummaryQueryOptions(municipalityId: string, wardNumber: string) {
  return queryOptions({
    queryKey: ["wardSummary", municipalityId, wardNumber] as const,
    queryFn: () => getPublicWardSummary({ data: { municipalityId, wardNumber } }),
    staleTime: WARD_CACHE_STALE_MS,
  });
}

export function wardActivityQueryOptions(
  municipalityId: string,
  wardNumber: string,
  regionName?: string,
  municipalitySlug?: string,
) {
  return queryOptions({
    queryKey: ["wardActivity", municipalityId, wardNumber, municipalitySlug ?? ""] as const,
    queryFn: () =>
      getPublicWardActivity({
        data: {
          municipalityId,
          wardNumber,
          ...(municipalitySlug ? { municipalitySlug } : {}),
          ...(regionName ? { regionName } : {}),
        },
      }),
    staleTime: WARD_CACHE_STALE_MS,
  });
}

export function wardChannelsQueryOptions(wardNumber: string) {
  return queryOptions({
    queryKey: ["wardChannels", wardNumber] as const,
    queryFn: () => getWardCommunityChannels({ data: { wardNumber } }),
    staleTime: WARD_CACHE_STALE_MS,
  });
}

let chartsPreloadPromise: Promise<unknown> | null = null;
export function preloadChartsPanel() {
  if (!chartsPreloadPromise) {
    chartsPreloadPromise = import("@/components/councillor/ChartsTabPanel").catch(() => {
      chartsPreloadPromise = null;
    });
  }
  return chartsPreloadPromise;
}

let wardMapPreloadPromise: Promise<unknown> | null = null;
export function preloadWardMapChunk() {
  if (!wardMapPreloadPromise) {
    wardMapPreloadPromise = import("@/components/councillor/ward115/WardMap").catch(() => {
      wardMapPreloadPromise = null;
    });
  }
  return wardMapPreloadPromise;
}

export function prefetchWardProfile(
  queryClient: QueryClient,
  municipalityId: string,
  wardNumber: string,
  regionName?: string,
) {
  const staticSummary = getStaticWardSummary(municipalityId, wardNumber);
  const resolvedRegion = regionName ?? staticSummary?.regionName;

  if (staticSummary?.approved) {
    void queryClient.prefetchQuery(wardSummaryQueryOptions(municipalityId, wardNumber));
    void queryClient.prefetchQuery(wardChannelsQueryOptions(wardNumber));
  }
  void queryClient.prefetchQuery(
    wardActivityQueryOptions(municipalityId, wardNumber, resolvedRegion),
  );
  preloadChartsPanel();
}
