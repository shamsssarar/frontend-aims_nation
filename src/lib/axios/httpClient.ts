// src/lib/axios/httpClient.ts

// In the browser, use same-origin relative URLs ("") so requests go through
// Next.js rewrites (/api/* -> backend) and carry the first-party session cookie.
const API_BASE_URL =
  typeof window !== "undefined"
    ? ""
    : (
        process.env.BACKEND_URL ||
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        (process.env.NODE_ENV === "production"
          ? "https://aims-nation-backend.vercel.app"
          : "http://localhost:5000")
      ).replace(/\/$/, "");

export interface ApiErrorSource {
  path: string;
  message: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

export class ApiError extends Error {
  status: number;
  errorSources: ApiErrorSource[];

  constructor(
    message: string,
    status: number,
    errorSources: ApiErrorSource[] = [],
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errorSources = errorSources;
  }
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (error instanceof ApiError) {
    if (error.errorSources.length > 0) {
      const details = error.errorSources
        .map((src) => (src.path ? `${src.path}: ${src.message}` : src.message))
        .join(" • ");
      return details || error.message || fallback;
    }
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export function getFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !error.errorSources.length) {
    return {};
  }
  return error.errorSources.reduce<Record<string, string>>((acc, src) => {
    if (src.path && !acc[src.path]) {
      acc[src.path] = src.message;
    }
    return acc;
  }, {});
}

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  params?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  skipAuthRedirect?: boolean;
};

let isRedirectingOn401 = false;

function handleUnauthorizedRedirect(message: string) {
  if (typeof window === "undefined" || isRedirectingOn401) return;
  const pathname = window.location.pathname;
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password")
  ) {
    return;
  }

  isRedirectingOn401 = true;
  const isDeactivated = /deactivat/i.test(message);
  const reason = isDeactivated ? "deactivated" : "session_expired";
  const callbackUrl = encodeURIComponent(pathname + window.location.search);

  // Best-effort sign-out to clear stale cookies before redirecting
  fetch(`${API_BASE_URL}/api/auth/sign-out`, {
    method: "POST",
    credentials: "include",
  })
    .catch(() => undefined)
    .finally(() => {
      window.location.href = `/login?reason=${reason}&callbackUrl=${callbackUrl}`;
    });
}

async function fetchEnvelope<TData>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<{
  success?: boolean;
  message?: string;
  data: TData;
  meta?: PaginationMeta;
}> {
  const { params, headers, body, skipAuthRedirect, ...restOptions } = options;

  let url = `${API_BASE_URL}${endpoint}`;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.append(key, String(value));
      }
    });
    const qs = searchParams.toString();
    if (qs) {
      url += (url.includes("?") ? "&" : "?") + qs;
    }
  }

  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  const requestHeaders = new Headers(headers);
  if (!isFormData && body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }
  if (isFormData) {
    // Let the browser compute the exact multipart boundary automatically
    requestHeaders.delete("Content-Type");
  }

  let preparedBody: BodyInit | undefined;
  if (body !== undefined && body !== null) {
    if (isFormData || typeof body === "string" || body instanceof Blob) {
      preparedBody = body as BodyInit;
    } else {
      preparedBody = JSON.stringify(body);
    }
  }

  const response = await fetch(url, {
    ...restOptions,
    headers: requestHeaders,
    body: preparedBody,
    credentials: "include",
  });

  const rawText = await response.text();
  let jsonResponse: any = null;
  if (rawText) {
    try {
      jsonResponse = JSON.parse(rawText);
    } catch {
      jsonResponse = null;
    }
  }

  if (!response.ok) {
    const errorMessage =
      jsonResponse?.message ||
      (response.status === 401
        ? "Your session has expired. Please sign in again."
        : response.status === 403
          ? "You do not have permission to perform this action."
          : response.status === 404
            ? "The requested resource was not found."
            : response.status === 409
              ? "A conflict occurred with the current state of this resource."
              : "An error occurred during the request.");

    const errorSources: ApiErrorSource[] = Array.isArray(
      jsonResponse?.errorSources,
    )
      ? jsonResponse.errorSources
          .filter((item: any) => item && typeof item.message === "string")
          .map((item: any) => ({
            path: typeof item.path === "string" ? item.path : "",
            message: item.message,
          }))
      : [];

    if (response.status === 401 && !skipAuthRedirect) {
      handleUnauthorizedRedirect(errorMessage);
    }

    throw new ApiError(errorMessage, response.status, errorSources);
  }

  if (jsonResponse && typeof jsonResponse === "object" && "data" in jsonResponse) {
    return jsonResponse;
  }

  return { data: jsonResponse as TData };
}

export const httpClient = {
  get: async <TData>(endpoint: string, options?: ApiRequestOptions) => {
    const res = await fetchEnvelope<TData>(endpoint, {
      ...options,
      method: "GET",
    });
    return res.data;
  },

  getPaginated: async <TItem>(
    endpoint: string,
    options?: ApiRequestOptions,
  ): Promise<PaginatedResult<TItem>> => {
    const res = await fetchEnvelope<TItem[]>(endpoint, {
      ...options,
      method: "GET",
    });
    const items = Array.isArray(res.data) ? res.data : [];
    const meta: PaginationMeta = res.meta ?? {
      page: 1,
      limit: items.length || 10,
      total: items.length,
      totalPages: 1,
    };
    return { data: items, meta };
  },

  post: async <TData>(
    endpoint: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ) => {
    const res = await fetchEnvelope<TData>(endpoint, {
      ...options,
      method: "POST",
      body,
    });
    return res.data;
  },

  put: async <TData>(
    endpoint: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ) => {
    const res = await fetchEnvelope<TData>(endpoint, {
      ...options,
      method: "PUT",
      body,
    });
    return res.data;
  },

  patch: async <TData>(
    endpoint: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ) => {
    const res = await fetchEnvelope<TData>(endpoint, {
      ...options,
      method: "PATCH",
      body,
    });
    return res.data;
  },

  delete: async <TData>(endpoint: string, options?: ApiRequestOptions) => {
    const res = await fetchEnvelope<TData>(endpoint, {
      ...options,
      method: "DELETE",
    });
    return res.data;
  },
};
