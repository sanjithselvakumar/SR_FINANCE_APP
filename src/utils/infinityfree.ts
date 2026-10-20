import slowAES from './slowAES';
import * as SecureStore from '@/utils/storage';

const COOKIE_STORAGE_KEY = 'sr_finance_if_test_cookie';
export const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';

let inMemoryCookie: string | null = null;
let isResolving = false;
let resolvePromise: Promise<string> | null = null;

function toNumbers(d: string): number[] {
  const e: number[] = [];
  d.replace(/(..)/g, (match) => {
    e.push(parseInt(match, 16));
    return '';
  });
  return e;
}

function toHex(arr: number[]): string {
  let e = '';
  for (let f = 0; f < arr.length; f++) {
    e += (16 > arr[f] ? '0' : '') + arr[f].toString(16);
  }
  return e.toLowerCase();
}

export function isInfinityFreeUrl(url: string | undefined): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  return (
    lower.includes('infinityfree') ||
    lower.includes('epizy') ||
    lower.includes('rf.gd') ||
    lower.includes('great-site') ||
    lower.includes('42web')
  );
}

export function solveChallenge(html: string): string | null {
  try {
    const match = html.match(/a=toNumbers\("([^"]+)"\),\s*b=toNumbers\("([^"]+)"\),\s*c=toNumbers\("([^"]+)"\)/);
    if (!match) return null;
    const [_, aHex, bHex, cHex] = match;
    const a = toNumbers(aHex);
    const b = toNumbers(bHex);
    const c = toNumbers(cHex);
    const aesInstance = (slowAES as any)?.decrypt ? slowAES : ((slowAES as any)?.default || slowAES);
    if (!aesInstance || typeof aesInstance.decrypt !== 'function') {
      console.error('[InfinityFree] slowAES.decrypt function is missing');
      return null;
    }
    const decrypted = aesInstance.decrypt(c, 2, a, b);
    return toHex(decrypted);
  } catch (err) {
    console.error('[InfinityFree] Error solving JS challenge:', err);
    return null;
  }
}

export async function getInfinityFreeCookie(baseUrl: string, forceRefresh = false): Promise<string> {
  if (!forceRefresh) {
    if (inMemoryCookie) return inMemoryCookie;
    try {
      const stored = await SecureStore.getItemAsync(COOKIE_STORAGE_KEY);
      if (stored) {
        inMemoryCookie = stored;
        return stored;
      }
    } catch {
      // Ignore storage read error
    }
  }

  // Prevent duplicate concurrent challenge calls
  if (isResolving && resolvePromise) {
    return resolvePromise;
  }

  isResolving = true;
  resolvePromise = (async () => {
    try {
      // 1. Fetch challenge HTML from host root
      const rootUrl = baseUrl.replace(/\/backend(\/.*)?$/, '/');
      const res = await fetch(rootUrl, {
        method: 'GET',
        headers: {
          'User-Agent': BROWSER_USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      });
      const html = await res.text();
      const cookieHex = solveChallenge(html);
      if (!cookieHex) {
        // If server didn't send challenge, it might already be open
        return inMemoryCookie || '';
      }
      const cookie = `__test=${cookieHex}`;
      inMemoryCookie = cookie;
      try {
        await SecureStore.setItemAsync(COOKIE_STORAGE_KEY, cookie);
      } catch {
        // Ignore storage write error
      }

      // Activate cookie with InfinityFree proxy (?i=1 request)
      try {
        await fetch(`${rootUrl}?i=1`, {
          method: 'GET',
          headers: {
            'User-Agent': BROWSER_USER_AGENT,
            Cookie: cookie,
          },
        });
      } catch {
        // Activation request failure is non-fatal
      }

      return cookie;
    } catch (fetchErr) {
      console.error('[InfinityFree] Failed to fetch challenge:', fetchErr);
      return inMemoryCookie || '';
    } finally {
      isResolving = false;
      resolvePromise = null;
    }
  })();

  return resolvePromise;
}
