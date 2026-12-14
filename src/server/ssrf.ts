import dns from 'node:dns/promises';
import net from 'node:net';

export class SsrfBlockedError extends Error {
  public readonly code: string;
  public readonly userMessage: string;

  constructor(code: string, message: string, userMessage: string) {
    super(message);
    this.name = 'SsrfBlockedError';
    this.code = code;
    this.userMessage = userMessage;
  }
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata',
  'metadata.google.internal',
  'metadata.goog',
  'instance-data',
]);

function ipv4ToInt(ip: string): number {
  const parts = ip.split('.').map(Number);
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function inCidr4(ip: string, network: string, maskBits: number): boolean {
  const ipInt = ipv4ToInt(ip);
  const netInt = ipv4ToInt(network);
  const mask = maskBits === 0 ? 0 : (~0 << (32 - maskBits)) >>> 0;
  return (ipInt & mask) === (netInt & mask);
}

export function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().replace(/^\[|\]$/g, '');
  const version = net.isIP(ip);
  if (version === 0) {
    return true; // Non-IP strings passed to IP check are rejected safely
  }

  if (version === 4) {
    if (inCidr4(ip, '0.0.0.0', 8)) return true; // Current network
    if (inCidr4(ip, '10.0.0.0', 8)) return true; // RFC1918
    if (inCidr4(ip, '100.64.0.0', 10)) return true; // CGNAT RFC6598
    if (inCidr4(ip, '127.0.0.0', 8)) return true; // Loopback
    if (inCidr4(ip, '169.254.0.0', 16)) return true; // Link-local / cloud metadata
    if (inCidr4(ip, '172.16.0.0', 12)) return true; // RFC1918
    if (inCidr4(ip, '192.0.0.0', 24)) return true; // IETF protocol assignments
    if (inCidr4(ip, '192.0.2.0', 24)) return true; // TEST-NET-1
    if (inCidr4(ip, '192.168.0.0', 16)) return true; // RFC1918
    if (inCidr4(ip, '198.18.0.0', 15)) return true; // Benchmarking
    if (inCidr4(ip, '198.51.100.0', 24)) return true; // TEST-NET-2
    if (inCidr4(ip, '203.0.113.0', 24)) return true; // TEST-NET-3
    if (inCidr4(ip, '224.0.0.0', 4)) return true; // Multicast
    if (inCidr4(ip, '240.0.0.0', 4)) return true; // Reserved / broadcast
    return false;
  }

  // IPv6 checks
  const normalized = ip.toLowerCase();
  if (normalized === '::' || normalized === '::1') return true;

  // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (normalized.startsWith('::ffff:')) {
    const tail = normalized.slice('::ffff:'.length);
    if (net.isIP(tail) === 4) {
      return isPrivateOrReservedIp(tail);
    }
    const hexMatch = tail.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      const v4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
      return isPrivateOrReservedIp(v4);
    }
    return true;
  }

  // Unique local addresses (fc00::/7)
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
  // Link-local (fe80::/10)
  if (/^fe[89ab][0-9a-f]:/i.test(normalized) || normalized.startsWith('fe80:')) return true;
  // Multicast (ff00::/8)
  if (normalized.startsWith('ff')) return true;

  return false;
}

export function validateUrlSyntax(rawInput: string): URL {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 2048) {
    throw new SsrfBlockedError(
      'INVALID_URL',
      'URL is empty or exceeds maximum length',
      'Introduce una URL pública válida con http:// o https://.'
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new SsrfBlockedError(
      'INVALID_URL',
      'Malformed URL',
      'La dirección no tiene un formato de URL válido.'
    );
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new SsrfBlockedError(
      'UNSUPPORTED_PROTOCOL',
      `Protocol ${parsed.protocol} is not allowed`,
      'Solo se permiten direcciones públicas con protocolo http:// o https://.'
    );
  }

  if (parsed.username || parsed.password) {
    throw new SsrfBlockedError(
      'CREDENTIALS_NOT_ALLOWED',
      'Embedded URL credentials are forbidden',
      'No se admiten credenciales incrustadas en la URL.'
    );
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname) {
    throw new SsrfBlockedError(
      'INVALID_HOST',
      'Missing hostname',
      'La URL debe incluir un nombre de dominio válido.'
    );
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.arpa')
  ) {
    throw new SsrfBlockedError(
      'BLOCKED_HOST',
      `Blocked internal hostname: ${hostname}`,
      'This address cannot be analysed because it resolves to a private or restricted network destination.'
    );
  }

  // Block alternate IP representations like decimal (2130706433), octal (0177.0.0.1), hex (0x7f000001)
  if (/^(?:0x[0-9a-f]+|\d+)$/i.test(hostname)) {
    throw new SsrfBlockedError(
      'BLOCKED_IP_NOTATION',
      'Alternate numeric IP notation blocked',
      'This address cannot be analysed because it resolves to a private or restricted network destination.'
    );
  }

  if (/\b0[0-7]+\./.test(hostname) || /\b0x[0-9a-f]+/i.test(hostname)) {
    throw new SsrfBlockedError(
      'BLOCKED_IP_NOTATION',
      'Octal or hex IP notation blocked',
      'This address cannot be analysed because it resolves to a private or restricted network destination.'
    );
  }

  if (net.isIP(hostname) !== 0 && isPrivateOrReservedIp(hostname)) {
    throw new SsrfBlockedError(
      'PRIVATE_IP_BLOCKED',
      `Direct private/reserved IP blocked: ${hostname}`,
      'This address cannot be analysed because it resolves to a private or restricted network destination.'
    );
  }

  return parsed;
}

export interface DnsResolverFn {
  (hostname: string): Promise<Array<{ address: string; family: number }>>;
}

const defaultResolver: DnsResolverFn = (hostname: string) =>
  dns.lookup(hostname, { all: true, verbatim: true });

export async function validatePublicDestination(
  rawUrl: string,
  resolver: DnsResolverFn = defaultResolver
): Promise<{ url: URL; resolvedAddresses: string[] }> {
  const url = validateUrlSyntax(rawUrl);
  const host = url.hostname.replace(/^\[|\]$/g, '');

  if (net.isIP(host) !== 0) {
    if (isPrivateOrReservedIp(host)) {
      throw new SsrfBlockedError(
        'PRIVATE_IP_BLOCKED',
        `IP ${host} is restricted`,
        'This address cannot be analysed because it resolves to a private or restricted network destination.'
      );
    }
    return { url, resolvedAddresses: [host] };
  }

  let records: Array<{ address: string; family: number }>;
  try {
    records = await resolver(host);
  } catch {
    throw new SsrfBlockedError(
      'DNS_RESOLUTION_FAILED',
      `DNS resolution failed for ${host}`,
      'No se pudo resolver el dominio indicado. Comprueba que la dirección es pública y correcta.'
    );
  }

  if (!records || records.length === 0) {
    throw new SsrfBlockedError(
      'DNS_EMPTY',
      `No DNS records returned for ${host}`,
      'No se pudo resolver una dirección IP pública para este dominio.'
    );
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new SsrfBlockedError(
        'DNS_REBIND_BLOCKED',
        `Hostname ${host} resolved to restricted IP ${record.address}`,
        'This address cannot be analysed because it resolves to a private or restricted network destination.'
      );
    }
  }

  return { url, resolvedAddresses: records.map((r) => r.address) };
}

export async function safeFetchPublicHtml(
  rawUrl: string,
  options: {
    timeoutMs?: number;
    maxBytes?: number;
    maxRedirects?: number;
    resolver?: DnsResolverFn;
    fetchImpl?: typeof fetch;
  } = {}
): Promise<{
  finalUrl: string;
  html: string;
  bytesReceived: number;
  contentType: string;
  redirectChain: string[];
}> {
  const timeoutMs = options.timeoutMs ?? 8000;
  const maxBytes = options.maxBytes ?? 1_500_000;
  const maxRedirects = options.maxRedirects ?? 5;
  const resolver = options.resolver ?? defaultResolver;
  const fetchImpl = options.fetchImpl ?? fetch;

  let currentUrl = rawUrl;
  const redirectChain: string[] = [];

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const { url } = await validatePublicDestination(currentUrl, resolver);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      response = await fetchImpl(url.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'ComprensiaAuditBot/1.0 (+https://ignaciosoldado.eu)',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
        },
      });
    } catch (err) {
      clearTimeout(timer);
      const isAbort = err instanceof Error && err.name === 'AbortError';
      throw new SsrfBlockedError(
        isAbort ? 'FETCH_TIMEOUT' : 'FETCH_ERROR',
        isAbort ? 'Request timed out' : 'Network fetch failed',
        isAbort
          ? 'La página tardó demasiado en responder (límite de 8 segundos).'
          : 'Claritas/Comprensia could not retrieve this page. The site may block automated access or may be temporarily unavailable.'
      );
    }
    clearTimeout(timer);

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        throw new SsrfBlockedError(
          'INVALID_REDIRECT',
          'Redirect without Location header',
          'El sitio devolvió una redirección incompleta.'
        );
      }
      if (hop === maxRedirects) {
        throw new SsrfBlockedError(
          'TOO_MANY_REDIRECTS',
          'Maximum redirect count exceeded',
          'Se superó el número máximo de redirecciones permitidas.'
        );
      }
      const nextUrl = new URL(location, url).toString();
      redirectChain.push(nextUrl);
      currentUrl = nextUrl;
      continue;
    }

    if (!response.ok) {
      throw new SsrfBlockedError(
        'HTTP_ERROR',
        `Upstream returned status ${response.status}`,
        `El servidor respondió con el código HTTP ${response.status} y no permitió analizar el contenido.`
      );
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (
      contentType &&
      !contentType.includes('text/html') &&
      !contentType.includes('application/xhtml+xml')
    ) {
      throw new SsrfBlockedError(
        'UNSUPPORTED_CONTENT_TYPE',
        `Content-Type ${contentType} is not HTML`,
        'Esta dirección apunta a un archivo no HTML; el analizador de URL solo procesa páginas web HTML.'
      );
    }

    const reader = response.body?.getReader();
    if (!reader) {
      const text = await response.text();
      const bytes = Buffer.byteLength(text, 'utf8');
      if (bytes > maxBytes) {
        throw new SsrfBlockedError(
          'RESPONSE_TOO_LARGE',
          'HTML exceeded byte limit',
          'La página supera el tamaño máximo permitido para análisis seguro (1,5 MB).'
        );
      }
      return {
        finalUrl: url.toString(),
        html: text,
        bytesReceived: bytes,
        contentType,
        redirectChain,
      };
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel();
          throw new SsrfBlockedError(
            'RESPONSE_TOO_LARGE',
            `Exceeded max bytes ${maxBytes}`,
            'La página supera el tamaño máximo permitido para análisis seguro (1,5 MB).'
          );
        }
        chunks.push(value);
      }
    }

    const buffer = Buffer.concat(chunks.map((c) => Buffer.from(c)));
    const html = buffer.toString('utf8');
    return {
      finalUrl: url.toString(),
      html,
      bytesReceived: total,
      contentType,
      redirectChain,
    };
  }

  throw new SsrfBlockedError(
    'TOO_MANY_REDIRECTS',
    'Exceeded redirect limit',
    'Se superó el número máximo de redirecciones permitidas.'
  );
}
