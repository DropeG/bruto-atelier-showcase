interface CachedToken {
  token: string;
  expiresAt: number;
  grantedScopes?: string;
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
): Promise<
  | {
      ok: true;
      token: string;
      source: 'client_credentials' | 'static_token';
      grantedScopes?: string;
      fallbackReason?: string;
    }
  | { ok: false; error: string }
> {
  const domain = getShopifyStoreDomain(env);
  const clientId = (env.SHOPIFY_CLIENT_ID || '').trim();
  const clientSecret = (env.SHOPIFY_CLIENT_SECRET || '').trim();
  const staticToken = (env.SHOPIFY_ADMIN_TOKEN || '').trim();

  if (domain && clientId && clientSecret) {
    const cacheKey = `${domain}:${clientId}`;
    const cached = tokenCache.get(cacheKey);
    if (!options?.forceRefresh && cached && Date.now() < cached.expiresAt - REFRESH_BUFFER_MS) {
      return {
        ok: true,
        token: cached.token,
        source: 'client_credentials',
        grantedScopes: cached.grantedScopes,
      };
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
        scope?: string;
        error?: string;
        error_description?: string;
      } | null;

      if (response.ok && data?.access_token) {
        const expiresInSec = typeof data.expires_in === 'number' && data.expires_in > 0 ? data.expires_in : 86399;
        tokenCache.set(cacheKey, {
          token: data.access_token,
          expiresAt: Date.now() + expiresInSec * 1000,
          grantedScopes: data.scope,
        });
        return {
          ok: true,
          token: data.access_token,
          source: 'client_credentials',
          grantedScopes: data.scope,
        };
      }

      const oauthError =
        data?.error_description ||
        data?.error ||
        `No se pudo obtener token de Shopify Admin (${response.status}).`;

      if (staticToken) {
        return { ok: true, token: staticToken, source: 'static_token', fallbackReason: oauthError };
      }

      return {
        ok: false,
        error: oauthError,
      };
    } catch (error) {
      const networkErr = error instanceof Error ? error.message : 'Error de red al autenticar con Shopify Admin.';
      if (staticToken) {
        return { ok: true, token: staticToken, source: 'static_token', fallbackReason: networkErr };
      }
      return {
        ok: false,
        error: networkErr,
      };
    }
  }

  if (staticToken) {
    return { ok: true, token: staticToken, source: 'static_token' };
  }

  return {
    ok: false,
    error: 'Configuración de Shopify Admin incompleta en el servidor.',
  };
}
