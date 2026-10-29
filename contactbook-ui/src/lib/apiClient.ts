interface RuntimeConfig {
  apiBaseUrl: string;
}

let configCache: RuntimeConfig | null = null;

async function loadConfig(): Promise<RuntimeConfig> {
  if (configCache) return configCache;
  try {
    const res = await fetch('/config.json');
    if (res.ok) {
      configCache = (await res.json()) as RuntimeConfig;
      return configCache;
    }
  } catch {
    // config.json unavailable in dev — fall through to default
  }
  configCache = {
    apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api',
  };
  return configCache;
}

export async function apiRequest<T>(
  path: string,
  options?: RequestInit,
  token?: string | null,
): Promise<T> {
  const config = await loadConfig();
  const baseUrl = config.apiBaseUrl.replace(/\/$/, '');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options?.headers as Record<string, string>) ?? {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${baseUrl}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = new Error(`API error ${res.status}: ${res.statusText}`) as Error & { status: number };
    err.status = res.status;
    throw err;
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
