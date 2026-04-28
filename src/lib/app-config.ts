function normalizeUrl(value: string | undefined): string {
  return value?.trim().replace(/\/+$/, "") ?? "";
}

function resolveRouteUrl(pathname: string, explicitUrl?: string): string {
  const normalizedExplicitUrl = normalizeUrl(explicitUrl);

  if (normalizedExplicitUrl) {
    return normalizedExplicitUrl;
  }

  if (!appBackendUrl) {
    return pathname;
  }

  return `${appBackendUrl}${pathname}`;
}

function appendPath(baseUrl: string, pathname: string): string {
  const normalizedBaseUrl = baseUrl.replace(/\/+$/, "");
  const normalizedPathname = pathname.replace(/^\/+/, "");

  if (isAbsoluteUrl(normalizedBaseUrl)) {
    return new URL(normalizedPathname, `${normalizedBaseUrl}/`).toString();
  }

  return `${normalizedBaseUrl}/${normalizedPathname}`;
}

export function isAbsoluteUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

export const appBackendUrl = normalizeUrl(process.env.NEXT_PUBLIC_APP_BACKEND_URL);

export const falProxyUrl = resolveRouteUrl(
  "/api/fal",
  process.env.NEXT_PUBLIC_FAL_PROXY_URL,
);

export const uploadthingApiUrl = resolveRouteUrl(
  "/api/uploadthing",
  process.env.NEXT_PUBLIC_UPLOADTHING_URL,
);

export const shareApiUrl = resolveRouteUrl(
  "/api/share",
  process.env.NEXT_PUBLIC_SHARE_API_URL,
);

export const sharePageBaseUrl =
  normalizeUrl(process.env.NEXT_PUBLIC_SHARE_BASE_URL) || appBackendUrl;

export function resolveShareLookupUrl(id: string): string {
  return appendPath(shareApiUrl, id);
}

export function createSharePageUrl(id: string): string {
  if (!sharePageBaseUrl) {
    return `/share/${id}`;
  }

  return appendPath(sharePageBaseUrl, `share/${id}`);
}

export const shouldUseStoredFalKey =
  Boolean(process.env.NEXT_PUBLIC_CUSTOM_KEY) && falProxyUrl === "/api/fal";