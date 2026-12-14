import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import axe from 'axe-core';
import { evaluateContrast, parseCssColorToHex } from '../shared/contrast';
import type { RenderedBrowserTelemetry } from '../shared/types';
import { SsrfBlockedError, validatePublicDestination } from './ssrf';

const DEFAULT_CHROME_BIN =
  '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';

export class BrowserUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BrowserUnavailableError';
  }
}

export interface RenderedAxeViolation {
  id: string;
  impact: string;
  help: string;
  description: string;
  tags: string[];
  nodes: Array<{
    target: string[];
    html: string;
    failureSummary: string;
  }>;
  totalNodes: number;
}

export interface RenderedPageCapture {
  finalUrl: string;
  renderedHtml: string;
  bytesEstimated: number;
  pageTitle: string;
  documentLanguage: string | null;
  visibleText: string;
  axeViolations: RenderedAxeViolation[];
  telemetry: RenderedBrowserTelemetry;
  screenshotDataUrl?: string;
  discoveredLinks: string[];
  blockedSubresources: number;
  overlayWidgetDetected: string | null;
}

export function resolveChromeBinary(): string | null {
  const candidates = [
    process.env.CHROME_BIN,
    DEFAULT_CHROME_BIN,
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ].filter(Boolean) as string[];

  for (const bin of candidates) {
    try {
      if (fs.existsSync(bin)) {
        return bin;
      }
    } catch {
      // ignore fs errors
    }
  }
  return null;
}

interface CdpMessage {
  id?: number;
  sessionId?: string;
  method?: string;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
  error?: { message?: string };
}

class CdpClient {
  private ws: WebSocket;
  private nextId = 1;
  private pending = new Map<
    number,
    { resolve: (val: Record<string, unknown>) => void; reject: (err: Error) => void }
  >();
  private eventHandlers = new Set<(msg: CdpMessage) => void>();

  constructor(ws: WebSocket) {
    this.ws = ws;
    this.ws.addEventListener('message', (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as CdpMessage;
        if (typeof msg.id === 'number') {
          const entry = this.pending.get(msg.id);
          if (entry) {
            this.pending.delete(msg.id);
            if (msg.error) {
              entry.reject(new Error(msg.error.message || 'CDP command failed'));
            } else {
              entry.resolve(msg.result || {});
            }
          }
        } else if (msg.method) {
          for (const handler of this.eventHandlers) {
            handler(msg);
          }
        }
      } catch {
        // ignore malformed frames
      }
    });
  }

  onEvent(handler: (msg: CdpMessage) => void): () => void {
    this.eventHandlers.add(handler);
    return () => this.eventHandlers.delete(handler);
  }

  send(
    method: string,
    params: Record<string, unknown> = {},
    sessionId?: string,
    timeoutMs = 10_000
  ): Promise<Record<string, unknown>> {
    const id = this.nextId++;
    const payload: Record<string, unknown> = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout calling ${method}`));
      }, timeoutMs);

      this.pending.set(id, {
        resolve: (val) => {
          clearTimeout(timer);
          resolve(val);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        },
      });

      try {
        this.ws.send(JSON.stringify(payload));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err instanceof Error ? err : new Error('WebSocket send failed'));
      }
    });
  }

  close() {
    for (const [, entry] of this.pending.entries()) {
      entry.reject(new Error('CDP connection closed'));
    }
    this.pending.clear();
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

async function launchHeadlessChrome(binPath: string, userDataDir: string): Promise<{
  proc: ChildProcess;
  wsUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      binPath,
      [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--disable-background-networking',
        '--mute-audio',
        '--remote-debugging-port=0',
        `--user-data-dir=${userDataDir}`,
        'about:blank',
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    );

    let stderrBuf = '';
    const timer = setTimeout(() => {
      proc.kill('SIGKILL');
      reject(new BrowserUnavailableError('Headless Chromium startup timed out'));
    }, 8000);

    const onData = (chunk: Buffer) => {
      stderrBuf += chunk.toString('utf8');
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        proc.stderr.off('data', onData);
        resolve({ proc, wsUrl: m[1] });
      }
    };

    proc.stderr.on('data', onData);
    proc.once('error', (err) => {
      clearTimeout(timer);
      reject(new BrowserUnavailableError(err.message));
    });
    proc.once('exit', (code) => {
      if (!stderrBuf.includes('DevTools listening on')) {
        clearTimeout(timer);
        reject(new BrowserUnavailableError(`Chromium exited prematurely (${code})`));
      }
    });
  });
}

async function openWebSocket(wsUrl: string): Promise<WebSocket> {
  if (typeof globalThis.WebSocket !== 'function') {
    throw new BrowserUnavailableError('Global WebSocket API unavailable in Node runtime');
  }
  return new Promise((resolve, reject) => {
    const ws = new globalThis.WebSocket(wsUrl);
    const timer = setTimeout(() => {
      try {
        ws.close();
      } catch {
        // ignore
      }
      reject(new BrowserUnavailableError('Timed out connecting to Chromium DevTools WebSocket'));
    }, 5000);

    ws.addEventListener('open', () => {
      clearTimeout(timer);
      resolve(ws);
    });
    ws.addEventListener('error', () => {
      clearTimeout(timer);
      reject(new BrowserUnavailableError('Failed to connect to Chromium DevTools WebSocket'));
    });
  });
}

export async function inspectRenderedUrlWithChromium(
  rawUrl: string,
  options: {
    allowExactLocalOrigin?: string;
    totalTimeoutMs?: number;
  } = {}
): Promise<RenderedPageCapture> {
  const binPath = resolveChromeBinary();
  if (!binPath) {
    throw new BrowserUnavailableError('Headless Chromium binary not installed in this runtime');
  }

  let parsedInitial: URL | null = null;
  try {
    parsedInitial = new URL(rawUrl.trim());
  } catch {
    throw new SsrfBlockedError(
      'INVALID_URL',
      'Malformed URL',
      'Introduce una dirección URL pública válida con http:// o https://.'
    );
  }
  const isAllowedExactLocal =
    Boolean(options.allowExactLocalOrigin && parsedInitial.origin === options.allowExactLocalOrigin);
  if (!isAllowedExactLocal) {
    await validatePublicDestination(rawUrl);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'comprensia-chrome-'));
  let proc: ChildProcess | null = null;
  let client: CdpClient | null = null;
  const totalBudgetMs = options.totalTimeoutMs ?? 24_000;

  const overallGuard = new Promise<never>((_, reject) => {
    setTimeout(() => {
      reject(
        new SsrfBlockedError(
          'FETCH_TIMEOUT',
          'Rendered browser audit exceeded time limit',
          'El renderizado completo en navegador superó el límite de tiempo seguro (24 s).'
        )
      );
    }, totalBudgetMs).unref();
  });

  const runWork = async (): Promise<RenderedPageCapture> => {
    const launched = await launchHeadlessChrome(binPath, tmpDir);
    proc = launched.proc;
    const ws = await openWebSocket(launched.wsUrl);
    client = new CdpClient(ws);

    const created = await client.send('Target.createTarget', { url: 'about:blank' });
    const targetId = String(created.targetId || '');
    const attached = await client.send('Target.attachToTarget', {
      targetId,
      flatten: true,
    });
    const sessionId = String(attached.sessionId || '');

    await client.send('Page.enable', {}, sessionId);
    await client.send('Runtime.enable', {}, sessionId);
    await client.send('Network.enable', {}, sessionId);
    await client.send(
      'Emulation.setDeviceMetricsOverride',
      { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false },
      sessionId
    );

    await client.send(
      'Fetch.enable',
      { patterns: [{ urlPattern: '*', requestStage: 'Request' }] },
      sessionId
    );

    let blockedMainErr: SsrfBlockedError | null = null;
    let blockedSubresources = 0;
    let totalBytesApprox = 0;
    const verifiedHosts = new Map<string, boolean>();
    let loadResolve: (() => void) | null = null;
    const loadPromise = new Promise<void>((res) => {
      loadResolve = res;
    });

    const unsubscribe = client.onEvent((msg) => {
      if (msg.sessionId !== sessionId) return;

      if (msg.method === 'Page.loadEventFired') {
        loadResolve?.();
        return;
      }

      if (msg.method === 'Network.dataReceived') {
        const len = Number(msg.params?.encodedDataLength || msg.params?.dataLength || 0);
        if (Number.isFinite(len) && len > 0) {
          totalBytesApprox += len;
        }
        return;
      }

      if (msg.method === 'Fetch.requestPaused') {
        const requestId = String(msg.params?.requestId || '');
        const req = (msg.params?.request as { url?: string } | undefined) || {};
        const reqUrl = String(req.url || '');
        const resourceType = String(msg.params?.resourceType || '');

        (async () => {
          try {
            if (
              reqUrl.startsWith('data:') ||
              reqUrl.startsWith('blob:') ||
              reqUrl.startsWith('about:')
            ) {
              await client?.send('Fetch.continueRequest', { requestId }, sessionId);
              return;
            }

            const u = new URL(reqUrl);
            if (options.allowExactLocalOrigin && u.origin === options.allowExactLocalOrigin) {
              await client?.send('Fetch.continueRequest', { requestId }, sessionId);
              return;
            }

            const cacheKey = `${u.protocol}//${u.host}`;
            let allowed = verifiedHosts.get(cacheKey);
            if (allowed === undefined) {
              try {
                await validatePublicDestination(reqUrl);
                allowed = true;
              } catch (e) {
                allowed = false;
                if (resourceType === 'Document' && e instanceof SsrfBlockedError) {
                  blockedMainErr = e;
                }
              }
              verifiedHosts.set(cacheKey, allowed);
            }

            if (!allowed) {
              blockedSubresources++;
              await client?.send(
                'Fetch.failRequest',
                { requestId, errorReason: 'AccessDenied' },
                sessionId
              );
              if (resourceType === 'Document') {
                loadResolve?.();
              }
            } else {
              await client?.send('Fetch.continueRequest', { requestId }, sessionId);
            }
          } catch {
            try {
              await client?.send(
                'Fetch.failRequest',
                { requestId, errorReason: 'Failed' },
                sessionId
              );
            } catch {
              // ignore
            }
          }
        })();
      }
    });

    try {
      await client.send('Page.navigate', { url: rawUrl }, sessionId, 12_000);

      await Promise.race([
        loadPromise,
        new Promise<void>((res) => setTimeout(res, 8500)),
      ]);

      if (blockedMainErr) {
        throw blockedMainErr;
      }

      // Allow hydration / client scripts brief settle time
      await new Promise((res) => setTimeout(res, 550));

      // Collect DOM + Style + Interactive Target + Contrast Candidate Samples + Media + Reduced Motion
      const domEval = await client.send(
        'Runtime.evaluate',
        {
          returnByValue: true,
          expression: `(() => {
            const title = (document.title || '').trim() || '(Sin título <title>)';
            const lang = document.documentElement.getAttribute('lang') || null;
            const finalUrl = window.location.href;
            const renderedHtml = document.documentElement ? document.documentElement.outerHTML : '';

            const rawVisible = document.body ? (document.body.innerText || '') : '';
            const visibleText = rawVisible
              .split(/\\r?\\n+/)
              .map((line) => line.replace(/\\s+/g, ' ').trim())
              .filter(Boolean)
              .join('\\n');

            const getSelector = (el) => {
              if (!el || !el.tagName) return 'unknown';
              if (el.id) return '#' + el.id;
              const cls = typeof el.className === 'string'
                ? el.className.trim().split(/\\s+/).filter(Boolean).slice(0, 2).join('.')
                : '';
              return el.tagName.toLowerCase() + (cls ? '.' + cls : '');
            };

            const isTransparent = (cssColor) => {
              if (!cssColor || cssColor === 'transparent') return true;
              const m = cssColor.match(/rgba\\([^,]+,[^,]+,[^,]+,\\s*([0-9.]+)\\)/i);
              return m ? parseFloat(m[1]) === 0 : false;
            };

            const resolveEffectiveBg = (el) => {
              let cur = el;
              while (cur && cur.nodeType === 1) {
                const bg = getComputedStyle(cur).backgroundColor;
                if (!isTransparent(bg)) return bg;
                cur = cur.parentElement;
              }
              return 'rgb(255, 255, 255)';
            };

            const textNodes = Array.from(
              document.querySelectorAll('h1,h2,h3,h4,p,a,button,label,li,span,td,th')
            ).slice(0, 220);

            const contrastSamples = [];
            for (const el of textNodes) {
              const rect = el.getBoundingClientRect();
              if (rect.width < 2 || rect.height < 2) continue;
              const st = getComputedStyle(el);
              if (st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) === 0) continue;
              const rawText = (el.textContent || '').replace(/\\s+/g, ' ').trim();
              if (!rawText || rawText.length < 2) continue;
              const fontSizePx = parseFloat(st.fontSize) || 16;
              const fontWeight = parseInt(st.fontWeight, 10) || 400;
              contrastSamples.push({
                selector: getSelector(el),
                textSample: rawText.slice(0, 50),
                fgCss: st.color,
                bgCss: resolveEffectiveBg(el),
                fontSizePx,
                isLarge: fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeight >= 700),
              });
            }

            const interactiveEls = Array.from(
              document.querySelectorAll('a[href],button,input:not([type="hidden"]),select,textarea,[role="button"]')
            );
            const visibleInteractive = interactiveEls.filter((el) => {
              const r = el.getBoundingClientRect();
              const st = getComputedStyle(el);
              return r.width > 0 && r.height > 0 && st.display !== 'none' && st.visibility !== 'hidden';
            });
            const undersizedTargets = visibleInteractive
              .map((el) => {
                const r = el.getBoundingClientRect();
                return {
                  selector: getSelector(el),
                  text: (el.textContent || el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.tagName).trim().slice(0, 40),
                  width: Math.round(r.width),
                  height: Math.round(r.height),
                };
              })
              .filter((t) => t.width < 24 || t.height < 24);

            const mediaEls = Array.from(document.querySelectorAll('video,audio'));
            let mediaWithoutCaptionsCount = 0;
            let autoplayMediaCount = 0;
            for (const m of mediaEls) {
              if (m.tagName === 'VIDEO' && !m.querySelector('track[kind="captions"],track[kind="subtitles"]')) {
                mediaWithoutCaptionsCount++;
              }
              if (m.hasAttribute('autoplay') && !m.hasAttribute('muted')) {
                autoplayMediaCount++;
              }
            }

            let prefersReducedMotionCss = false;
            try {
              for (const sheet of Array.from(document.styleSheets)) {
                try {
                  for (const rule of Array.from(sheet.cssRules || [])) {
                    if (rule.conditionText && rule.conditionText.includes('prefers-reduced-motion')) {
                      prefersReducedMotionCss = true;
                      break;
                    }
                  }
                } catch {}
                if (prefersReducedMotionCss) break;
              }
            } catch {}

            let longAnimationsCount = 0;
            try {
              const anims = document.getAnimations ? document.getAnimations() : [];
              for (const anim of anims) {
                const timing = anim.effect && anim.effect.getTiming ? anim.effect.getTiming() : null;
                if (timing && (timing.iterations === Infinity || Number(timing.duration) > 5000)) {
                  longAnimationsCount++;
                }
              }
            } catch {}

            const formsCount = document.querySelectorAll('form').length;
            const formFields = Array.from(document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]),select,textarea'));
            let unlabelledFormsCount = 0;
            for (const f of formFields) {
              const id = f.getAttribute('id');
              const hasForLabel = id ? Boolean(document.querySelector('label[for="' + CSS.escape(id) + '"]')) : false;
              const hasClosestLabel = Boolean(f.closest('label'));
              const hasAria = Boolean(f.getAttribute('aria-label') || f.getAttribute('aria-labelledby'));
              if (!hasForLabel && !hasClosestLabel && !hasAria) unlabelledFormsCount++;
            }

            const widgetHtml = (document.documentElement.innerHTML || '').toLowerCase();
            let overlayWidgetDetected = null;
            if (widgetHtml.includes('userway')) overlayWidgetDetected = 'UserWay overlay widget';
            else if (widgetHtml.includes('accessibe')) overlayWidgetDetected = 'accessiBe overlay widget';
            else if (widgetHtml.includes('reciteme')) overlayWidgetDetected = 'ReciteMe toolbar widget';
            else if (widgetHtml.includes('equalweb')) overlayWidgetDetected = 'EqualWeb widget';
            else if (widgetHtml.includes('audioeye')) overlayWidgetDetected = 'AudioEye widget';

            const origin = window.location.origin;
            const discoveredLinks = Array.from(
              new Set(
                Array.from(document.querySelectorAll('a[href]'))
                  .map((a) => {
                    try {
                      const u = new URL(a.getAttribute('href'), finalUrl);
                      return u.origin === origin && (u.protocol === 'http:' || u.protocol === 'https:')
                        ? u.toString().split('#')[0]
                        : null;
                    } catch {
                      return null;
                    }
                  })
                  .filter(Boolean)
              )
            ).slice(0, 20);

            return {
              title,
              lang,
              finalUrl,
              renderedHtml: renderedHtml.slice(0, 900000),
              visibleText: visibleText.slice(0, 15000),
              contrastSamples,
              interactiveTargetsCount: visibleInteractive.length,
              undersizedTargetsCount: undersizedTargets.length,
              undersizedTargetSamples: undersizedTargets.slice(0, 10),
              audioVideoCount: mediaEls.length,
              mediaWithoutCaptionsCount,
              autoplayMediaCount,
              prefersReducedMotionCss,
              longAnimationsCount,
              navigationLinksCount: document.querySelectorAll('nav a, header a').length,
              formsCount,
              unlabelledFormsCount,
              overlayWidgetDetected,
              discoveredLinks,
            };
          })()`,
        },
        sessionId
      );

      const val = (domEval.result as { value?: Record<string, unknown> } | undefined)?.value || {};

      // Keyboard Tab Sweep (12 steps) to check focus movement and visibility
      const tabTargets: string[] = [];
      let focusMissingCount = 0;
      for (let step = 0; step < 12; step++) {
        await client.send(
          'Input.dispatchKeyEvent',
          { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 },
          sessionId
        );
        await client.send(
          'Input.dispatchKeyEvent',
          { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 },
          sessionId
        );
        const activeInfo = await client.send(
          'Runtime.evaluate',
          {
            returnByValue: true,
            expression: `(() => {
              const a = document.activeElement;
              if (!a || a === document.body || a === document.documentElement) return null;
              const st = getComputedStyle(a);
              const noOutline = st.outlineStyle === 'none' || st.outlineWidth === '0px';
              const noShadow = st.boxShadow === 'none';
              return {
                sig: a.tagName + '#' + (a.id || '') + '.' + (typeof a.className === 'string' ? a.className.slice(0, 20) : '') + ':' + (a.textContent || '').trim().slice(0, 20),
                missingFocusRing: noOutline && noShadow
              };
            })()`,
          },
          sessionId
        );
        const info = (activeInfo.result as { value?: { sig: string; missingFocusRing: boolean } | null } | undefined)?.value;
        if (info) {
          tabTargets.push(info.sig);
          if (info.missingFocusRing) focusMissingCount++;
        }
      }
      const lastSixUnique = new Set(tabTargets.slice(-6)).size;
      const potentialKeyboardTrap = tabTargets.length >= 8 && lastSixUnique <= 1;

      // Inject real axe-core with color-contrast enabled
      let axeViolations: RenderedAxeViolation[] = [];
      try {
        const axeExec = await client.send(
          'Runtime.evaluate',
          {
            awaitPromise: true,
            returnByValue: true,
            expression: `(async () => {
              if (!window.axe) {
                ${axe.source}
              }
              const res = await window.axe.run(document, { resultTypes: ['violations'] });
              return res.violations.slice(0, 25).map((v) => ({
                id: v.id,
                impact: v.impact || 'moderate',
                help: v.help,
                description: v.description,
                tags: v.tags || [],
                totalNodes: v.nodes.length,
                nodes: v.nodes.slice(0, 4).map((n) => ({
                  target: n.target || [],
                  html: (n.html || '').slice(0, 180),
                  failureSummary: (n.failureSummary || '').slice(0, 220),
                })),
              }));
            })()`,
          },
          sessionId,
          14_000
        );
        const list = (axeExec.result as { value?: RenderedAxeViolation[] } | undefined)?.value;
        if (Array.isArray(list)) {
          axeViolations = list;
        }
      } catch {
        axeViolations = [];
      }

      // Check 390px mobile overflow
      await client.send(
        'Emulation.setDeviceMetricsOverride',
        { width: 390, height: 844, deviceScaleFactor: 1, mobile: true },
        sessionId
      );
      await new Promise((res) => setTimeout(res, 120));
      const mobileEval = await client.send(
        'Runtime.evaluate',
        {
          returnByValue: true,
          expression: `Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth))`,
        },
        sessionId
      );
      const mobileOverflowPx = Number(
        (mobileEval.result as { value?: number } | undefined)?.value || 0
      );

      // Restore desktop 1280x800 for representative visual screenshot
      await client.send(
        'Emulation.setDeviceMetricsOverride',
        { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false },
        sessionId
      );
      await new Promise((res) => setTimeout(res, 100));
      let screenshotDataUrl: string | undefined;
      try {
        const shot = await client.send(
          'Page.captureScreenshot',
          { format: 'jpeg', quality: 62 },
          sessionId,
          6000
        );
        if (typeof shot.data === 'string' && shot.data.length > 0) {
          screenshotDataUrl = `data:image/jpeg;base64,${shot.data}`;
        }
      } catch {
        screenshotDataUrl = undefined;
      }

      // Compute deterministic contrast failures using contrast.ts
      const rawContrast = (val.contrastSamples as Array<{
        selector: string;
        textSample: string;
        fgCss: string;
        bgCss: string;
        isLarge: boolean;
      }>) || [];

      const seenPairs = new Set<string>();
      const contrastFailuresMeasured: RenderedBrowserTelemetry['contrastFailuresMeasured'] = [];
      for (const sample of rawContrast) {
        const fgHex = parseCssColorToHex(sample.fgCss);
        const bgHex = parseCssColorToHex(sample.bgCss);
        if (!fgHex || !bgHex) continue;
        const evalRes = evaluateContrast(fgHex, bgHex);
        if (!evalRes) continue;
        const reqRatio = sample.isLarge ? 3.0 : 4.5;
        if (evalRes.ratio < reqRatio) {
          const dedupeKey = `${fgHex}->${bgHex}:${sample.selector}`;
          if (seenPairs.has(dedupeKey)) continue;
          seenPairs.add(dedupeKey);
          contrastFailuresMeasured.push({
            selector: sample.selector,
            textSample: sample.textSample,
            fgHex,
            bgHex,
            ratio: evalRes.ratio,
            requiredRatio: reqRatio,
            suggestedFg: evalRes.suggestedForeground || (bgHex === '#FFFFFF' ? '#0F2D4A' : '#FFFFFF'),
          });
          if (contrastFailuresMeasured.length >= 12) break;
        }
      }

      const renderedHtml = String(val.renderedHtml || '');
      const telemetry: RenderedBrowserTelemetry = {
        viewportWidth: 1280,
        mobileWidth: 390,
        mobileOverflowPx,
        interactiveTargetsCount: Number(val.interactiveTargetsCount || 0),
        undersizedTargetsCount: Number(val.undersizedTargetsCount || 0),
        undersizedTargetSamples:
          (val.undersizedTargetSamples as RenderedBrowserTelemetry['undersizedTargetSamples']) || [],
        keyboardTabStops: new Set(tabTargets).size,
        potentialKeyboardTrap,
        focusMissingCount,
        prefersReducedMotionCss: Boolean(val.prefersReducedMotionCss),
        longAnimationsCount: Number(val.longAnimationsCount || 0),
        audioVideoCount: Number(val.audioVideoCount || 0),
        mediaWithoutCaptionsCount: Number(val.mediaWithoutCaptionsCount || 0),
        autoplayMediaCount: Number(val.autoplayMediaCount || 0),
        contrastFailuresMeasured,
        accessibilityWidgetDetected: (val.overlayWidgetDetected as string | null) || null,
        navigationLinksCount: Number(val.navigationLinksCount || 0),
        formsCount: Number(val.formsCount || 0),
        unlabelledFormsCount: Number(val.unlabelledFormsCount || 0),
      };

      return {
        finalUrl: String(val.finalUrl || rawUrl),
        renderedHtml,
        bytesEstimated: Math.max(totalBytesApprox, Buffer.byteLength(renderedHtml, 'utf8')),
        pageTitle: String(val.title || '(Sin título <title>)'),
        documentLanguage: val.lang ? String(val.lang) : null,
        visibleText: String(val.visibleText || ''),
        axeViolations,
        telemetry,
        screenshotDataUrl,
        discoveredLinks: Array.isArray(val.discoveredLinks)
          ? (val.discoveredLinks as string[])
          : [],
        blockedSubresources,
        overlayWidgetDetected: (val.overlayWidgetDetected as string | null) || null,
      };
    } finally {
      unsubscribe();
    }
  };

  try {
    return await Promise.race([runWork(), overallGuard]);
  } finally {
    try {
      (client as CdpClient | null)?.close();
    } catch {
      // ignore
    }
    try {
      const p = proc as ChildProcess | null;
      if (p && !p.killed) {
        p.kill('SIGKILL');
      }
    } catch {
      // ignore
    }
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}
