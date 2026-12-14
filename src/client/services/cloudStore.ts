import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type {
  Audit,
  AuditFinding,
  PilotSubmission,
  Project,
  ResponsibleRole,
  UserTest,
} from '../../shared/types';
import { ADMIN_EMAIL, db, handleFirestoreError, OperationType } from '../firebase';

const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export function sanitizeFirestoreId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 120);
  if (cleaned && VALID_ID_REGEX.test(cleaned)) return cleaned;
  return `${fallbackPrefix}-${Date.now().toString(36)}`;
}

function clampStr(val: string | undefined, maxLen: number, fallback = ''): string {
  const v = (val ?? fallback).trim();
  return v.slice(0, maxLen);
}

function timestampToIso(ts: unknown): string {
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as Timestamp).toDate === 'function') {
    return (ts as Timestamp).toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

export interface CloudAuditRecord {
  id: string;
  ownerId: string;
  projectId: string;
  targetUrl: string;
  pageTitle: string;
  mode: string;
  scopeLabel: string;
  documentLanguage: string;
  findingsCount: number;
  criticalCount: number;
  transferBytes: number;
  wordsPerSentence?: number;
  comprensiaOverall?: number;
  comprensiaStatus: string;
  limitationsSummary: string;
  createdAt: string;
  updatedAt: string;
}

export interface CloudPilotRecord extends PilotSubmission {
  status: 'submitted' | 'reviewed' | 'accepted' | 'archived';
  submitterUid: string;
}

export async function syncUserProfileToCloud(user: User): Promise<void> {
  if (!user.emailVerified || !user.email) return;
  const uid = sanitizeFirestoreId(user.uid, 'user');
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  try {
    const existingSnap = await getDoc(userRef);
    const displayName = clampStr(user.displayName || user.email.split('@')[0], 120, 'Usuario Comprensia');
    const photoURL = clampStr(user.photoURL || '', 500);
    if (!existingSnap.exists()) {
      await setDoc(userRef, {
        uid,
        displayName,
        email: clampStr(user.email, 180, 'usuario@comprensia.local'),
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listCloudProjects(uid: string): Promise<Project[]> {
  const cleanUid = sanitizeFirestoreId(uid);
  const path = 'projects';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', cleanUid),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          baseUrl: String(data.baseUrl || ''),
          sector: String(data.sector || ''),
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
          auditIds: [],
          auditCount: Number(data.auditCount || 0),
        };
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(({ updatedAt: _u, ...proj }) => proj as Project & { auditCount: number });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudProject(
  uid: string,
  input: { name: string; baseUrl: string; sector: string }
): Promise<Project> {
  const cleanUid = sanitizeFirestoreId(uid);
  const projectId = sanitizeFirestoreId(`proj-${crypto.randomUUID().slice(0, 8)}`, 'proj');
  const path = `projects/${projectId}`;
  const name = clampStr(input.name, 120);
  const baseUrl = clampStr(input.baseUrl, 300);
  const sector = clampStr(input.sector, 80);
  if (name.length < 2 || baseUrl.length < 1 || sector.length < 2) {
    throw new Error('Completa nombre, URL base y sector válidos.');
  }
  try {
    await setDoc(doc(db, 'projects', projectId), {
      ownerId: cleanUid,
      name,
      baseUrl,
      sector,
      auditCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: projectId,
      name,
      baseUrl,
      sector,
      createdAt: new Date().toISOString(),
      auditIds: [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveAuditToCloudProject(
  uid: string,
  projectId: string,
  audit: Audit
): Promise<CloudAuditRecord> {
  const cleanUid = sanitizeFirestoreId(uid);
  const cleanProjId = sanitizeFirestoreId(projectId, 'proj');
  const cleanAuditId = sanitizeFirestoreId(audit.id, 'aud');
  const auditPath = `projects/${cleanProjId}/audits/${cleanAuditId}`;

  const criticalCount = audit.findings.filter(
    (f) => f.severity === 'critical' || f.severity === 'serious'
  ).length;

  const allowedMode =
    audit.mode === 'local-fixture'
      ? 'demo-fixture'
      : ['rendered', 'static', 'multi-page', 'uploaded-html'].includes(audit.mode)
        ? audit.mode
        : 'rendered';

  try {
    const auditRef = doc(db, 'projects', cleanProjId, 'audits', cleanAuditId);
    const existingAuditSnap = await getDoc(auditRef);

    const auditPayload: Record<string, unknown> = {
      ownerId: cleanUid,
      projectId: cleanProjId,
      targetUrl: clampStr(audit.targetUrl, 2048, 'https://sin-url.local'),
      pageTitle: clampStr(audit.pageTitle, 240, 'Página analizada'),
      mode: allowedMode,
      scopeLabel: clampStr(audit.scopeLabel, 240, 'Diagnóstico técnico'),
      documentLanguage: clampStr(audit.documentLanguage || '', 20),
      findingsCount: Math.min(5000, Math.max(0, Math.round(audit.findings.length))),
      criticalCount: Math.min(5000, Math.max(0, Math.round(criticalCount))),
      transferBytes: Math.min(
        500_000_000,
        Math.max(0, Math.round(audit.assets.totalTransferBytes || 0))
      ),
      comprensiaStatus: clampStr(audit.comprensiaIndex.statusMessage, 260, 'Metodología experimental'),
      limitationsSummary: clampStr(audit.limitations.join(' | '), 1200),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (typeof audit.languageSummary.avgWordsPerSentence === 'number') {
      auditPayload.wordsPerSentence = Math.min(
        1000,
        Math.max(0, audit.languageSummary.avgWordsPerSentence)
      );
    }
    if (typeof audit.comprensiaIndex.overall === 'number') {
      auditPayload.comprensiaOverall = Math.min(100, Math.max(0, audit.comprensiaIndex.overall));
    }

    if (existingAuditSnap.exists()) {
      await updateDoc(auditRef, {
        findingsCount: auditPayload.findingsCount,
        criticalCount: auditPayload.criticalCount,
        updatedAt: serverTimestamp(),
      });
    } else {
      const batch = writeBatch(db);
      batch.set(auditRef, auditPayload);

      const topFindings = audit.findings.slice(0, 45);
      for (const f of topFindings) {
        const fId = sanitizeFirestoreId(f.id, 'fnd');
        const findingRef = doc(db, 'projects', cleanProjId, 'audits', cleanAuditId, 'findings', fId);
        batch.set(findingRef, {
          ownerId: cleanUid,
          projectId: cleanProjId,
          auditId: cleanAuditId,
          title: clampStr(f.title, 240, 'Hallazgo'),
          description: clampStr(f.description, 1200, 'Descripción del hallazgo'),
          recommendation: clampStr(f.recommendation, 1200, 'Revisar barrera detectada'),
          severity: f.severity,
          classification: f.classification,
          universalDimension: clampStr(f.universalDimension || f.category, 40, 'technical'),
          responsibleRole: f.responsibleRole || 'developer',
          status: f.status || 'open',
          selector: clampStr(f.selector || '', 300),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      batch.update(doc(db, 'projects', cleanProjId), {
        auditCount: increment(1),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
    }

    return {
      id: cleanAuditId,
      ownerId: cleanUid,
      projectId: cleanProjId,
      targetUrl: String(auditPayload.targetUrl),
      pageTitle: String(auditPayload.pageTitle),
      mode: allowedMode,
      scopeLabel: String(auditPayload.scopeLabel),
      documentLanguage: String(auditPayload.documentLanguage),
      findingsCount: Number(auditPayload.findingsCount),
      criticalCount,
      transferBytes: Number(auditPayload.transferBytes),
      wordsPerSentence: audit.languageSummary.avgWordsPerSentence,
      comprensiaOverall: audit.comprensiaIndex.overall ?? undefined,
      comprensiaStatus: String(auditPayload.comprensiaStatus),
      limitationsSummary: String(auditPayload.limitationsSummary),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, auditPath);
  }
}

export async function listCloudAudits(uid: string, projectId: string): Promise<CloudAuditRecord[]> {
  const cleanUid = sanitizeFirestoreId(uid);
  const cleanProjId = sanitizeFirestoreId(projectId, 'proj');
  const path = `projects/${cleanProjId}/audits`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', cleanUid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || ''),
          projectId: String(data.projectId || cleanProjId),
          targetUrl: String(data.targetUrl || ''),
          pageTitle: String(data.pageTitle || ''),
          mode: String(data.mode || 'rendered'),
          scopeLabel: String(data.scopeLabel || ''),
          documentLanguage: String(data.documentLanguage || ''),
          findingsCount: Number(data.findingsCount || 0),
          criticalCount: Number(data.criticalCount || 0),
          transferBytes: Number(data.transferBytes || 0),
          wordsPerSentence: typeof data.wordsPerSentence === 'number' ? data.wordsPerSentence : undefined,
          comprensiaOverall: typeof data.comprensiaOverall === 'number' ? data.comprensiaOverall : undefined,
          comprensiaStatus: String(data.comprensiaStatus || ''),
          limitationsSummary: String(data.limitationsSummary || ''),
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listCloudFindings(
  uid: string,
  projectId: string,
  auditId: string
): Promise<AuditFinding[]> {
  const cleanUid = sanitizeFirestoreId(uid);
  const cleanProjId = sanitizeFirestoreId(projectId, 'proj');
  const cleanAuditId = sanitizeFirestoreId(auditId, 'aud');
  const path = `projects/${cleanProjId}/audits/${cleanAuditId}/findings`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', cleanUid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        auditId: cleanAuditId,
        source: 'rendered-browser',
        classification: data.classification,
        category: 'governance',
        universalDimension: data.universalDimension,
        responsibleRole: data.responsibleRole,
        title: String(data.title || ''),
        description: String(data.description || ''),
        severity: data.severity,
        confidence: 'high',
        verification: 'automated',
        standardReferences: [],
        selector: data.selector ? String(data.selector) : undefined,
        recommendation: String(data.recommendation || ''),
        effort: 'medium',
        status: data.status || 'open',
        createdAt: timestampToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateCloudFindingTriage(
  projectId: string,
  auditId: string,
  findingId: string,
  patch: { status: AuditFinding['status']; responsibleRole: ResponsibleRole }
): Promise<void> {
  const cleanProjId = sanitizeFirestoreId(projectId, 'proj');
  const cleanAuditId = sanitizeFirestoreId(auditId, 'aud');
  const cleanFindingId = sanitizeFirestoreId(findingId, 'fnd');
  const path = `projects/${cleanProjId}/audits/${cleanAuditId}/findings/${cleanFindingId}`;
  try {
    await updateDoc(doc(db, 'projects', cleanProjId, 'audits', cleanAuditId, 'findings', cleanFindingId), {
      status: patch.status,
      responsibleRole: patch.responsibleRole,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listCloudUserTests(uid: string, projectId: string): Promise<UserTest[]> {
  const cleanUid = sanitizeFirestoreId(uid);
  const cleanProjId = sanitizeFirestoreId(projectId, 'proj');
  const path = `projects/${cleanProjId}/userTests`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', cleanUid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          projectId: cleanProjId,
          task: String(data.task || ''),
          audienceDescription: String(data.audienceDescription || ''),
          participantCount: Number(data.participantCount || 1),
          methodology: String(data.methodology || ''),
          completionRate: typeof data.completionRate === 'number' ? data.completionRate : undefined,
          comprehensionScore:
            typeof data.comprehensionScore === 'number' ? data.comprehensionScore : undefined,
          notes: Array.isArray(data.notes) ? data.notes.map(String) : [],
          consentRecorded: true,
          anonymised: true,
          createdAt: timestampToIso(data.createdAt),
        };
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudUserTest(
  uid: string,
  projectId: string,
  input: Omit<UserTest, 'id' | 'createdAt' | 'projectId'>
): Promise<UserTest> {
  const cleanUid = sanitizeFirestoreId(uid);
  const cleanProjId = sanitizeFirestoreId(projectId, 'proj');
  const testId = sanitizeFirestoreId(`ut-${crypto.randomUUID().slice(0, 8)}`, 'ut');
  const path = `projects/${cleanProjId}/userTests/${testId}`;
  try {
    const notes = (input.notes || []).slice(0, 20).map((n) => clampStr(n, 300)).filter(Boolean);
    await setDoc(doc(db, 'projects', cleanProjId, 'userTests', testId), {
      ownerId: cleanUid,
      projectId: cleanProjId,
      task: clampStr(input.task, 240),
      audienceDescription: clampStr(input.audienceDescription, 240),
      participantCount: Math.min(500, Math.max(1, Math.round(input.participantCount))),
      methodology: clampStr(input.methodology, 240),
      completionRate: Math.min(100, Math.max(0, Number(input.completionRate ?? 0))),
      comprehensionScore: Math.min(100, Math.max(0, Number(input.comprehensionScore ?? 0))),
      notes,
      consentRecorded: true,
      anonymised: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: testId,
      projectId: cleanProjId,
      task: clampStr(input.task, 240),
      audienceDescription: clampStr(input.audienceDescription, 240),
      participantCount: Math.min(500, Math.max(1, Math.round(input.participantCount))),
      methodology: clampStr(input.methodology, 240),
      completionRate: input.completionRate,
      comprehensionScore: input.comprehensionScore,
      notes,
      consentRecorded: true,
      anonymised: true,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createCloudPilotSubmission(
  submitterUid: string | null,
  input: Omit<PilotSubmission, 'id' | 'createdAt'>
): Promise<string> {
  const submissionId = sanitizeFirestoreId(`pilot-${crypto.randomUUID().slice(0, 8)}`, 'pilot');
  const path = `pilotSubmissions/${submissionId}`;
  const cleanUid = submitterUid ? sanitizeFirestoreId(submitterUid, 'user') : 'anonymous';
  try {
    await setDoc(doc(db, 'pilotSubmissions', submissionId), {
      submitterUid: cleanUid,
      organisation: clampStr(input.organisation, 150),
      name: clampStr(input.name, 120),
      workEmail: clampStr(input.workEmail, 180),
      role: clampStr(input.role, 120),
      website: clampStr(input.website || '', 300),
      organisationType: clampStr(input.organisationType, 100),
      principalChallenge: clampStr(input.principalChallenge, 300),
      estimatedSize: clampStr(input.estimatedSize, 60),
      preferredLanguage: clampStr(input.preferredLanguage, 20),
      message: clampStr(input.message || '', 1500),
      privacyConsent: true,
      status: 'submitted',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return submissionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listAdminPilotSubmissions(user: User): Promise<CloudPilotRecord[]> {
  const path = 'pilotSubmissions';
  const isAdm = user.email === ADMIN_EMAIL && user.emailVerified;
  try {
    const q = isAdm
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(50))
      : query(
          collection(db, path),
          where('submitterUid', '==', sanitizeFirestoreId(user.uid)),
          limit(20)
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          submitterUid: String(data.submitterUid || 'anonymous'),
          organisation: String(data.organisation || ''),
          name: String(data.name || ''),
          workEmail: String(data.workEmail || ''),
          role: String(data.role || ''),
          website: String(data.website || ''),
          organisationType: String(data.organisationType || ''),
          principalChallenge: String(data.principalChallenge || ''),
          estimatedSize: String(data.estimatedSize || ''),
          preferredLanguage: String(data.preferredLanguage || ''),
          message: String(data.message || ''),
          privacyConsent: true,
          status: data.status || 'submitted',
          createdAt: timestampToIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updatePilotSubmissionStatus(
  submissionId: string,
  status: 'submitted' | 'reviewed' | 'accepted' | 'archived'
): Promise<void> {
  const cleanId = sanitizeFirestoreId(submissionId, 'pilot');
  const path = `pilotSubmissions/${cleanId}`;
  try {
    await updateDoc(doc(db, 'pilotSubmissions', cleanId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
