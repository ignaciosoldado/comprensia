import fs from 'node:fs';
import path from 'node:path';
import { DEMO_FIXTURES } from '../shared/demoFixtures';
import type {
  Audit,
  AuditFinding,
  PilotSubmission,
  Project,
  ResponsibleRole,
  UserTest,
} from '../shared/types';

interface StoreSchema {
  version: number;
  audits: Record<string, Audit>;
  projects: Project[];
  pilotSubmissions: PilotSubmission[];
  userTests: UserTest[];
}

export class LocalDiskStore {
  private readonly filePath: string;
  private data: StoreSchema;

  constructor(dataDir = process.env.COMPRENSIA_DATA_DIR || path.resolve(process.cwd(), '.comprensia-data')) {
    fs.mkdirSync(dataDir, { recursive: true });
    this.filePath = path.join(dataDir, 'store.json');
    this.data = this.loadFromDisk();
    this.ensureSeeded();
  }

  private loadFromDisk(): StoreSchema {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<StoreSchema>;
        return {
          version: 1,
          audits: parsed.audits ?? {},
          projects: Array.isArray(parsed.projects) ? parsed.projects : [],
          pilotSubmissions: Array.isArray(parsed.pilotSubmissions) ? parsed.pilotSubmissions : [],
          userTests: Array.isArray(parsed.userTests) ? parsed.userTests : [],
        };
      }
    } catch {
      // fall through to clean empty state
    }
    return {
      version: 1,
      audits: {},
      projects: [],
      pilotSubmissions: [],
      userTests: [],
    };
  }

  private ensureSeeded() {
    let changed = false;
    const before = DEMO_FIXTURES['fictional-org'].before.audit;
    const after = DEMO_FIXTURES['fictional-org'].after.audit;
    if (!this.data.audits[before.id]) {
      this.data.audits[before.id] = before;
      changed = true;
    }
    if (!this.data.audits[after.id]) {
      this.data.audits[after.id] = after;
      changed = true;
    }
    if (changed) {
      this.persist();
    }
  }

  private persist() {
    // Keep at most 40 non-fixture audits to prevent unbounded disk growth
    const ids = Object.keys(this.data.audits).filter(
      (id) => id !== 'demo-fixture-before' && id !== 'demo-fixture-after'
    );
    if (ids.length > 40) {
      const sorted = ids.sort((a, b) =>
        (this.data.audits[a]?.completedAt || '').localeCompare(this.data.audits[b]?.completedAt || '')
      );
      for (const oldId of sorted.slice(0, ids.length - 40)) {
        delete this.data.audits[oldId];
      }
    }

    const tmpPath = `${this.filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  saveAudit(audit: Audit): Audit {
    this.data.audits[audit.id] = audit;
    if (audit.projectId) {
      const proj = this.data.projects.find((p) => p.id === audit.projectId);
      if (proj && !proj.auditIds.includes(audit.id)) {
        proj.auditIds.unshift(audit.id);
      }
    }
    this.persist();
    return audit;
  }

  getAudit(id: string): Audit | undefined {
    return this.data.audits[id];
  }

  listAuditSummaries(): Array<{
    id: string;
    projectId?: string;
    targetUrl: string;
    pageTitle: string;
    mode: Audit['mode'];
    stateLabel: Audit['environment']['stateLabel'];
    findingsCount: number;
    completedAt: string;
  }> {
    return Object.values(this.data.audits)
      .map((a) => ({
        id: a.id,
        projectId: a.projectId,
        targetUrl: a.targetUrl,
        pageTitle: a.pageTitle,
        mode: a.mode,
        stateLabel: a.environment.stateLabel,
        findingsCount: a.findings.length,
        completedAt: a.completedAt,
      }))
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  }

  updateFinding(
    auditId: string,
    findingId: string,
    patch: { status?: AuditFinding['status']; responsibleRole?: ResponsibleRole }
  ): AuditFinding | null {
    const audit = this.data.audits[auditId];
    if (!audit) return null;
    const finding = audit.findings.find((f) => f.id === findingId);
    if (!finding) return null;
    if (patch.status) finding.status = patch.status;
    if (patch.responsibleRole) finding.responsibleRole = patch.responsibleRole;
    this.persist();
    return finding;
  }

  listProjects(): Project[] {
    return [...this.data.projects].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  createProject(project: Project): Project {
    this.data.projects.unshift(project);
    this.persist();
    return project;
  }

  attachAuditToProject(projectId: string, auditId: string): Project | null {
    const proj = this.data.projects.find((p) => p.id === projectId);
    const audit = this.data.audits[auditId];
    if (!proj || !audit) return null;
    if (!proj.auditIds.includes(auditId)) {
      proj.auditIds.unshift(auditId);
    }
    audit.projectId = projectId;
    this.persist();
    return proj;
  }

  savePilotSubmission(sub: PilotSubmission): PilotSubmission {
    this.data.pilotSubmissions.unshift(sub);
    this.persist();
    return sub;
  }

  listPilotSubmissions(): PilotSubmission[] {
    return [...this.data.pilotSubmissions];
  }

  saveUserTest(ut: UserTest): UserTest {
    this.data.userTests.unshift(ut);
    this.persist();
    return ut;
  }

  listUserTests(projectId?: string): UserTest[] {
    return projectId
      ? this.data.userTests.filter((u) => u.projectId === projectId)
      : [...this.data.userTests];
  }
}
