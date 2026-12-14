import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import {
  analyzeHtmlDeterministically,
  analyzeUrlSmart,
} from './src/server/auditEngine';
import { resolveChromeBinary } from './src/server/browserEngine';
import {
  DocumentExtractionError,
  extractDocumentText,
  MAX_DOCUMENT_BYTES,
} from './src/server/documentExtractor';
import { exportAuditAsCsv, exportAuditAsHtml, exportAuditAsMarkdown } from './src/server/exportReport';
import { getAiTelemetrySummary, runLanguageRewrite } from './src/server/geminiService';
import { SsrfBlockedError } from './src/server/ssrf';
import { LocalDiskStore } from './src/server/storage';
import { evaluateContrast } from './src/shared/contrast';
import { compareAudits } from './src/shared/dimensions';
import {
  analyseEmploymentPostingDeterministically,
  analyseLanguageDeterministically,
} from './src/shared/languageMetrics';
import { calculateTransferScenario } from './src/shared/scoring';
import { evaluateLegalApplicability, STANDARDS_REGISTRY } from './src/shared/standards';
import type { ApiError, PilotSubmission, Project, UserTest } from './src/shared/types';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(ip: string, maxRequests = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count++;
  return true;
}

function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  userMessage: string,
  retryable = false
) {
  const requestId = crypto.randomUUID().slice(0, 8);
  const payload: ApiError = { code, message, userMessage, retryable, requestId };
  res.status(status).json(payload);
}

const JourneyEnum = z.enum([
  'general',
  'contact',
  'appointment',
  'purchase-checkout',
  'cancellation',
  'job-application',
  'consent-privacy',
]);

const RewriteModeEnum = z.enum([
  'correction',
  'clear',
  'plain',
  'easy-language',
  'easy-read-draft',
  'literal-unambiguous',
  'intercultural',
  'professional',
  'administrative',
  'consumer',
  'educational',
  'specialist-explained',
]);

export function createApp(options: { dataDir?: string } = {}) {
  const store = new LocalDiskStore(options.dataDir);
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '768kb' }));

  const uploadDoc = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_DOCUMENT_BYTES, files: 1 },
  });

  app.get('/api/v1/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'comprensia-api',
      persistenceMode: 'local-json-disk',
      chromiumAvailable: Boolean(resolveChromeBinary()),
      aiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
      aiTelemetry: getAiTelemetrySummary(),
      timestamp: new Date().toISOString(),
    });
  });

  // Audits
  app.get('/api/v1/audits', (_req, res) => {
    return res.json({ audits: store.listAuditSummaries() });
  });

  const CreateAuditSchema = z.object({
    url: z.string().min(1).max(2048),
    mode: z.enum(['rendered', 'static', 'multi-page']).optional().default('rendered'),
    maxPages: z.number().int().min(2).max(4).optional().default(3),
    journeyType: JourneyEnum.optional(),
    includeEmployment: z.boolean().optional().default(false),
    projectId: z.string().max(80).optional(),
  });

  app.post('/api/v1/audits', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip, 15, 60_000)) {
      return sendError(
        res,
        429,
        'RATE_LIMITED',
        'Rate limit exceeded',
        'Has realizado varias auditorías seguidas. Espera un minuto antes de intentarlo de nuevo.',
        true
      );
    }

    const parsed = CreateAuditSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid audit request payload',
        'Introduce una dirección URL válida para analizar.'
      );
    }

    const auditId = `aud-${crypto.randomUUID().slice(0, 8)}`;

    try {
      const audit = await analyzeUrlSmart({
        auditId,
        url: parsed.data.url,
        requestedMode: parsed.data.mode,
        maxPages: parsed.data.maxPages,
        journeyType: parsed.data.journeyType,
        includeEmployment: parsed.data.includeEmployment,
        projectId: parsed.data.projectId,
      });
      store.saveAudit(audit);
      return res.status(201).json(audit);
    } catch (err) {
      if (err instanceof SsrfBlockedError) {
        const status = err.code.includes('BLOCKED') || err.code.includes('PROTOCOL') || err.code.includes('INVALID')
          ? 400
          : 502;
        return sendError(res, status, err.code, err.message, err.userMessage, status === 502);
      }
      return sendError(
        res,
        500,
        'AUDIT_FAILED',
        'Unexpected audit error',
        'No se pudo completar la auditoría de esta página.',
        true
      );
    }
  });

  const UploadAuditSchema = z.object({
    title: z.string().max(150).optional(),
    html: z.string().min(10).max(450_000),
    journeyType: JourneyEnum.optional(),
    includeEmployment: z.boolean().optional().default(false),
    projectId: z.string().max(80).optional(),
  });

  app.post('/api/v1/audits/upload', async (req: Request, res: Response) => {
    const parsed = UploadAuditSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid uploaded HTML payload',
        'Aporta un fragmento o documento HTML válido (entre 10 y 450.000 caracteres).'
      );
    }

    const auditId = `aud-${crypto.randomUUID().slice(0, 8)}`;
    const safeTitle = (parsed.data.title || 'documento-subido.html').replace(/[^a-zA-Z0-9._-]/g, '_');
    const audit = await analyzeHtmlDeterministically({
      auditId,
      targetUrl: `upload://${safeTitle}`,
      html: parsed.data.html,
      bytesReceived: Buffer.byteLength(parsed.data.html, 'utf8'),
      mode: 'uploaded-html',
      stateLabel: 'Uploaded document analysis',
      journeyType: parsed.data.journeyType,
      includeEmployment: parsed.data.includeEmployment,
      projectId: parsed.data.projectId,
    });
    store.saveAudit(audit);
    return res.status(201).json(audit);
  });

  const CompareSchema = z.object({
    beforeAuditId: z.string().min(1),
    afterAuditId: z.string().min(1),
  });

  app.post('/api/v1/audits/compare', (req: Request, res: Response) => {
    const parsed = CompareSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid comparison request',
        'Selecciona dos auditorías guardadas válidas.'
      );
    }
    const before = store.getAudit(parsed.data.beforeAuditId);
    const after = store.getAudit(parsed.data.afterAuditId);
    if (!before || !after) {
      return sendError(
        res,
        404,
        'NOT_FOUND',
        'Audit not found for comparison',
        'Una de las auditorías seleccionadas no existe.'
      );
    }
    return res.json(compareAudits(before, after));
  });

  // Self-audit of Comprensia's own local UI route (strictly hardcoded to localhost own port, never user input)
  app.post('/api/v1/audits/self-check', async (_req: Request, res: Response) => {
    const origin = `http://127.0.0.1:${PORT}`;
    const auditId = `aud-self-${crypto.randomUUID().slice(0, 6)}`;
    try {
      const audit = await analyzeUrlSmart({
        auditId,
        url: `${origin}/`,
        requestedMode: 'rendered',
        allowExactLocalOrigin: origin,
      });
      audit.scopeLabel = 'Autoinspección en vivo de la propia interfaz de Comprensia';
      store.saveAudit(audit);
      return res.status(201).json(audit);
    } catch {
      return sendError(
        res,
        503,
        'SELF_CHECK_UNAVAILABLE',
        'Local server self-check unavailable',
        'La autoinspección requiere que el servidor web local y Chromium estén activos en el puerto configurado.',
        true
      );
    }
  });

  app.get('/api/v1/audits/:id', (req, res) => {
    const audit = store.getAudit(String(req.params.id));
    if (!audit) {
      return sendError(res, 404, 'NOT_FOUND', 'Audit not found', 'No existe esa auditoría guardada.');
    }
    return res.json(audit);
  });

  app.get('/api/v1/audits/:id/findings', (req, res) => {
    const audit = store.getAudit(String(req.params.id));
    if (!audit) {
      return sendError(res, 404, 'NOT_FOUND', 'Audit not found', 'No existe esa auditoría guardada.');
    }
    return res.json({ auditId: audit.id, findings: audit.findings, coverage: audit.coverage });
  });

  const PatchFindingSchema = z.object({
    status: z.enum(['open', 'accepted', 'fixed', 'dismissed', 'needs-review']).optional(),
    responsibleRole: z
      .enum([
        'developer',
        'designer',
        'copywriter',
        'translator',
        'legal',
        'hr',
        'customer-service',
        'accessibility',
        'management',
      ])
      .optional(),
  });

  app.patch('/api/v1/audits/:id/findings/:findingId', (req, res) => {
    const parsed = PatchFindingSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid finding update',
        'Estado o rol responsable no válido.'
      );
    }
    const updated = store.updateFinding(String(req.params.id), String(req.params.findingId), parsed.data);
    if (!updated) {
      return sendError(res, 404, 'NOT_FOUND', 'Finding not found', 'No se encontró ese hallazgo.');
    }
    return res.json(updated);
  });

  app.get('/api/v1/audits/:id/export', (req, res) => {
    const audit = store.getAudit(String(req.params.id));
    if (!audit) {
      return sendError(res, 404, 'NOT_FOUND', 'Audit not found', 'No existe esa auditoría guardada.');
    }
    const format = String(req.query.format || 'json').toLowerCase();
    const mode = req.query.mode === 'technical' ? 'technical' : 'executive';

    if (format === 'html') {
      const autoPrint = req.query.autoprint === '1' || req.query.autoprint === 'true';
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      if (!autoPrint) {
        res.setHeader('Content-Disposition', `attachment; filename="comprensia-${audit.id}.html"`);
      }
      return res.send(exportAuditAsHtml(audit, mode, { autoPrint }));
    }
    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="comprensia-${audit.id}.csv"`);
      return res.send(exportAuditAsCsv(audit));
    }
    if (format === 'md' || format === 'markdown') {
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="comprensia-${audit.id}.md"`);
      return res.send(exportAuditAsMarkdown(audit, mode));
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.json(audit);
  });

  // Projects
  app.get('/api/v1/projects', (_req, res) => {
    res.json({ projects: store.listProjects() });
  });

  const CreateProjectSchema = z.object({
    name: z.string().min(2).max(120),
    baseUrl: z.string().min(1).max(300),
    sector: z.string().min(2).max(80),
  });

  app.post('/api/v1/projects', (req, res) => {
    const parsed = CreateProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid project input',
        'Indica nombre, URL base y sector del proyecto.'
      );
    }
    const project: Project = {
      id: `proj-${crypto.randomUUID().slice(0, 8)}`,
      name: parsed.data.name,
      baseUrl: parsed.data.baseUrl,
      sector: parsed.data.sector,
      createdAt: new Date().toISOString(),
      auditIds: [],
    };
    store.createProject(project);
    return res.status(201).json(project);
  });

  app.post('/api/v1/projects/:id/attach', (req, res) => {
    const auditId = String(req.body?.auditId || '');
    const proj = store.attachAuditToProject(String(req.params.id), auditId);
    if (!proj) {
      return sendError(res, 404, 'NOT_FOUND', 'Project or audit not found', 'Proyecto o auditoría no encontrado.');
    }
    return res.json(proj);
  });

  // Human User Comprehension Tests
  app.get('/api/v1/user-tests', (req, res) => {
    const projectId = req.query.projectId ? String(req.query.projectId) : undefined;
    res.json({ userTests: store.listUserTests(projectId) });
  });

  const CreateUserTestSchema = z.object({
    projectId: z.string().min(1).max(80),
    task: z.string().min(3).max(240),
    audienceDescription: z.string().min(3).max(240),
    participantCount: z.number().int().min(1).max(500),
    methodology: z.string().min(3).max(240),
    beforeVersion: z.string().max(120).optional(),
    afterVersion: z.string().max(120).optional(),
    completionRate: z.number().min(0).max(100).optional(),
    medianCompletionTime: z.number().min(0).max(3600).optional(),
    comprehensionScore: z.number().min(0).max(100).optional(),
    notes: z.array(z.string().max(300)).optional().default([]),
    consentRecorded: z.literal(true),
    anonymised: z.literal(true),
  });

  app.post('/api/v1/user-tests', (req, res) => {
    const parsed = CreateUserTestSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid user test record',
        'Completa todos los campos obligatorios y confirma consentimiento y anonimización.'
      );
    }
    const ut: UserTest = {
      id: `ut-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    store.saveUserTest(ut);
    return res.status(201).json(ut);
  });

  // Language analysis & rewrite
  const AnalyseLangSchema = z.object({
    text: z.string().min(1).max(20000),
    language: z.string().max(12).optional().default('auto'),
    includeEmployment: z.boolean().optional().default(false),
  });

  app.post('/api/v1/language/analyse', (req, res) => {
    const parsed = AnalyseLangSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid text input',
        'Introduce un texto válido (entre 1 y 20.000 caracteres).'
      );
    }
    const analysis = analyseLanguageDeterministically(parsed.data.text, parsed.data.language);
    const employmentSummary = parsed.data.includeEmployment
      ? analyseEmploymentPostingDeterministically(parsed.data.text)
      : undefined;
    return res.json({ ...analysis, employmentSummary });
  });

  app.post('/api/v1/language/upload', (req: Request, res: Response) => {
    uploadDoc.single('file')(req, res, async (uploadErr: unknown) => {
      if (uploadErr) {
        const msg =
          uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE'
            ? 'El archivo supera el tamaño máximo permitido de 5 MB.'
            : 'No se pudo procesar el archivo subido.';
        return sendError(res, 400, 'UPLOAD_ERROR', String(uploadErr), msg);
      }

      const file = req.file;
      if (!file) {
        return sendError(
          res,
          400,
          'MISSING_FILE',
          'No file field attached',
          'Adjunta un archivo .pdf, .txt, .md o .html.'
        );
      }

      const includeEmployment =
        req.body?.includeEmployment === 'true' || req.body?.includeEmployment === true;

      try {
        const doc = await extractDocumentText({
          buffer: file.buffer,
          fileName: file.originalname || 'documento.txt',
          mimeType: file.mimetype || '',
        });

        const analysis = doc.text.trim()
          ? analyseLanguageDeterministically(doc.text, 'auto')
          : null;
        const employmentSummary =
          doc.text.trim() && includeEmployment
            ? analyseEmploymentPostingDeterministically(doc.text)
            : undefined;

        return res.json({
          document: doc,
          analysis,
          employmentSummary,
        });
      } catch (err) {
        if (err instanceof DocumentExtractionError) {
          return sendError(res, 400, err.code, err.message, err.userMessage);
        }
        return sendError(
          res,
          500,
          'DOCUMENT_EXTRACTION_FAILED',
          'Unexpected document extraction failure',
          'No se pudo extraer el texto de este archivo.',
          true
        );
      }
    });
  });

  const RewriteLangSchema = z.object({
    text: z.string().min(1).max(12000),
    mode: RewriteModeEnum,
    sourceLanguage: z.string().max(12).optional().default('auto'),
    targetLanguage: z.string().max(12).optional().default('es'),
    targetMarket: z.string().max(40).optional(),
    allowAi: z.boolean().optional().default(true),
  });

  app.post('/api/v1/language/rewrite', async (req, res) => {
    const parsed = RewriteLangSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid rewrite request',
        'Comprueba el texto y el modo editorial seleccionado.'
      );
    }
    const result = await runLanguageRewrite(parsed.data);
    return res.json(result);
  });

  app.post('/api/v1/translate', async (req, res) => {
    const parsed = RewriteLangSchema.safeParse({
      ...req.body,
      mode: req.body?.mode || 'plain',
    });
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid translate request',
        'Comprueba el texto y los idiomas de origen y destino.'
      );
    }
    const result = await runLanguageRewrite(parsed.data);
    return res.json(result);
  });

  // Contrast checker
  const ContrastSchema = z.object({
    foreground: z.string().min(3).max(9),
    background: z.string().min(3).max(9),
  });

  app.post('/api/v1/contrast', (req, res) => {
    const parsed = ContrastSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid hex colors',
        'Introduce códigos hexadecimales válidos (por ejemplo, #0F2D4A).'
      );
    }
    const result = evaluateContrast(parsed.data.foreground, parsed.data.background);
    if (!result) {
      return sendError(
        res,
        400,
        'INVALID_COLOR',
        'Could not parse hex color',
        'Formato hexadecimal no reconocido. Usa #RRGGBB o #RGB.'
      );
    }
    return res.json(result);
  });

  // Impact transfer scenario
  const ImpactScenarioSchema = z.object({
    monthlyPageviews: z.number().min(0).max(1_000_000_000),
    originalTransferBytes: z.number().min(0).max(500_000_000),
    improvedTransferBytes: z.number().min(0).max(500_000_000),
  });

  app.post('/api/v1/impact/scenario', (req, res) => {
    const parsed = ImpactScenarioSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid scenario numbers',
        'Revisa que las visitas mensuales y los tamaños en bytes sean números positivos.'
      );
    }
    return res.json(calculateTransferScenario(parsed.data));
  });

  // Standards & legal applicability
  app.get('/api/v1/standards', (_req, res) => {
    res.json({ standards: STANDARDS_REGISTRY });
  });

  const ApplicabilitySchema = z.object({
    country: z.enum(['ES', 'EU_OTHER', 'NON_EU']),
    sector: z.enum(['public', 'private', 'nonprofit']),
    employeesUnder10AndTurnoverUnder2M: z.boolean(),
    offersEcommerceOrConsumerService: z.boolean(),
    offersBankingOrTransportOrTelecom: z.boolean(),
    hasPublicFundingRequirements: z.boolean(),
    processesPersonalDataOrUsesCookies: z.boolean(),
    usesAiInUserDecisions: z.boolean(),
  });

  app.post('/api/v1/standards/applicability', (req, res) => {
    const parsed = ApplicabilitySchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid applicability questionnaire input',
        'Completa todas las preguntas del cuestionario orientativo.'
      );
    }
    return res.json(evaluateLegalApplicability(parsed.data));
  });

  // Pilot submissions backed by disk store
  const PilotSchema = z.object({
    organisation: z.string().min(2).max(150),
    name: z.string().min(2).max(120),
    workEmail: z.string().email().max(180),
    role: z.string().min(2).max(120),
    website: z.string().max(300).optional().default(''),
    organisationType: z.string().min(2).max(100),
    principalChallenge: z.string().min(2).max(300),
    estimatedSize: z.string().min(1).max(60),
    preferredLanguage: z.string().min(2).max(20),
    message: z.string().max(1500).optional().default(''),
    privacyConsent: z.literal(true),
  });

  app.post('/api/v1/pilot', (req, res) => {
    const parsed = PilotSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid pilot form submission',
        'Revisa los campos obligatorios y confirma el consentimiento de privacidad.'
      );
    }
    const submission: PilotSubmission = {
      id: `pilot-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    store.savePilotSubmission(submission);
    return res.status(201).json({
      submission,
      persistenceNote:
        'Guardado en disco local del servidor (.comprensia-data) para exportación y seguimiento; no se ha enviado ningún correo externo.',
    });
  });

  app.get('/api/v1/pilot', (_req, res) => {
    const subs = store.listPilotSubmissions();
    res.json({
      count: subs.length,
      submissions: subs,
      persistenceMode: 'local-json-disk',
    });
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.info(`Comprensia server listening on http://localhost:${PORT}`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer();
}
