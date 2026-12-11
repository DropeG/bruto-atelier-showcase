interface CachedToken {
  token: string;
  expiresAt: number;
}

const tokenCache = new Map<string, CachedToken>();
const REFRESH_BUFFER_MS = 5 * 60 * 1000;

export function getShopifyStoreDomain(env: Record<string, string | undefined>): string {
  return (env.SHOPIFY_STORE_DOMAIN || env.VITE_SHOPIFY_STORE_DOMAIN || '')
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '');
}

export function hasShopifyAdminCredentials(env: Record<string, string | undefined>): boolean {
  const hasClientCreds = Boolean(env.SHOPIFY_CLIENT_ID?.trim() && env.SHOPIFY_CLIENT_SECRET?.trim());
  const hasStaticToken = Boolean(env.SHOPIFY_ADMIN_TOKEN?.trim());
  return hasClientCreds || hasStaticToken;
}

export function clearShopifyAdminTokenCache(): void {
  tokenCache.clear();
}

export async function resolveShopifyAdminToken(
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch,
  options?: { forceRefresh?: boolean },
): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const domain = getShopifyStoreDomain(env);
  const clientId = (env.SHOPIFY_CLIENT_ID || '').trim();
  const clientSecret = (env.SHOPIFY_CLIENT_SECRET || '').trim();
  const staticToken = (env.SHOPIFY_ADMIN_TOKEN || '').trim();

  if (domain && clientId && clientSecret) {
    const cacheKey = `${domain}:${clientId}`;
    const cached = tokenCache.get(cacheKey);
    if (!options?.forceRefresh && cached && Date.now() < cached.expiresAt - REFRESH_BUFFER_MS) {
      return { ok: true, token: cached.token };
    }

    try {
      const response = await fetchImpl(`https://${domain}/admin/oauth/access_token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: clientId,
          client_secret: clientSecret,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        access_token?: string;
        expires_in?: number;
        error?: string;
        error_description?: string;
      } | null;

      if (response.ok && data?.access_token) {
        const expiresInSec = typeof data.expires_in === 'number' && data.expires_in > 0 ? data.expires_in : 86399;
        tokenCache.set(cacheKey, {
          token: data.access_token,
          expiresAt: Date.now() + expiresInSec * 1000,
        });
        return { ok: true, token: data.access_token };
      }

      if (staticToken) {
        return { ok: true, token: staticToken };
      }

      return {
        ok: false,
        error:
          data?.error_description ||
          data?.error ||
          `No se pudo obtener token de Shopify Admin (${response.status}).`,
      };
    } catch (error) {
      if (staticToken) {
        return { ok: true, token: staticToken };
      }
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Error de red al autenticar con Shopify Admin.',
      };
    }
  }

  if (staticToken) {
    return { ok: true, token: staticToken };
  }

  return {
    ok: false,
    error: 'Configuración de Shopify Admin incompleta en el servidor.',
  };
}
