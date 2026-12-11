import { z } from "zod";

const link = z.url({ protocol: /^https$/ });
const review = z.object({
  rating: z.number().min(1).max(5),
  publishTime: z.iso.datetime({ offset: true }),
  text: z.object({ text: z.string() }).optional(),
  googleMapsUri: link,
  authorAttribution: z.object({ displayName: z.string(), uri: link.optional() }),
});
const place = z.object({
  rating: z.number().min(1).max(5).optional(),
  userRatingCount: z.number().int().nonnegative().optional(),
  googleMapsUri: link.optional(),
  googleMapsLinks: z.object({ reviewsUri: link.optional(), writeAReviewUri: link.optional() }).optional(),
  reviews: z.array(z.unknown()).default([]),
  attributions: z.array(z.object({ provider: z.string(), providerUri: link.optional() })).default([]),
});
export type GooglePlaceReviews = Omit<z.infer<typeof place>, "reviews"> & { reviews: z.infer<typeof review>[] };
const requestWindow = { resetAt: 0, count: 0 };

type ReviewSettings = { apiKey?: string; placeId?: string };
function nodeSettings(): ReviewSettings {
  return { apiKey: process.env.GOOGLE_PLACES_API_KEY, placeId: process.env.GOOGLE_PLACE_ID };
}

export function googleReviewsConfigured(settings = nodeSettings()) {
  return Boolean(settings.apiKey && /^[A-Za-z0-9_-]{6,256}$/.test(settings.placeId ?? ""));
}

export async function loadGoogleReviews(settings = nodeSettings()): Promise<GooglePlaceReviews | null> {
  if (!googleReviewsConfigured(settings)) return null;
  const now = Date.now();
  if (now >= requestWindow.resetAt) {
    requestWindow.resetAt = now + 60_000;
    requestWindow.count = 0;
  }
  if (requestWindow.count >= 30) return null;
  requestWindow.count += 1;
  try {
    const response = await fetch("https://places.googleapis.com/v1/places/" + settings.placeId, {
      cache: "no-store", signal: AbortSignal.timeout(5500),
      headers: { "X-Goog-Api-Key": settings.apiKey ?? "", "X-Goog-FieldMask": "rating,userRatingCount,googleMapsUri,googleMapsLinks,reviews,attributions" },
    });
    if (!response.ok) return null;
    const parsed = place.safeParse(await response.json());
    if (!parsed.success) return null;
    return { ...parsed.data, reviews: parsed.data.reviews.flatMap(item => {
      const result = review.safeParse(item);
      return result.success ? [result.data] : [];
    }) };
  } catch {
    return null;
  }
}

export async function googleReviewsResponse(settings?: ReviewSettings) {
  const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };
  const result = await loadGoogleReviews(settings);
  if (!result) return Response.json({ available: false }, { status: 503, headers });
  return Response.json({ ...result, reviews: result.reviews.slice(0, 2) }, { headers });
}
