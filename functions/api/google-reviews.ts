import { securityHeaders } from "../../server/http.mjs";
import { googleReviewsResponse } from "../../server/google-reviews";

type Env = { GOOGLE_PLACES_API_KEY?: string; GOOGLE_PLACE_ID?: string };

export async function onRequestGet({ env }: { env: Env }) {
  const response = await googleReviewsResponse({
    apiKey: env.GOOGLE_PLACES_API_KEY,
    placeId: env.GOOGLE_PLACE_ID,
  });
  for (const { key, value } of securityHeaders) response.headers.set(key, value);
  return response;
}
