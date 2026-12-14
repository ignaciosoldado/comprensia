import React, { useEffect, useState } from 'react';
import { ArrowRightLeft, Cloud, FolderPlus, Lock, LogIn, Plus, Printer } from 'lucide-react';
import type {
  Audit,
  AuditComparison,
  AuditFinding,
  Project,
  ResponsibleRole,
  UserTest,
} from '../../shared/types';
import type { AppRoute } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import {
  createCloudProject,
  createCloudUserTest,
  listAdminPilotSubmissions,
  listCloudAudits,
  listCloudFindings,
  listCloudProjects,
  listCloudUserTests,
  saveAuditToCloudProject,
  updateCloudFindingTriage,
  updatePilotSubmissionStatus,
  type CloudAuditRecord,
  type CloudPilotRecord,
} from '../services/cloudStore';
import { normalizeAuditUrlInput, safeParseJson } from '../utils/http';

interface ProjectsPageProps {
  navigate: (to: AppRoute, query?: string) => void;
}

interface SavedAuditSummary {
  id: string;
  projectId?: string;
  targetUrl: string;
  pageTitle: string;
  mode: string;
  completedAt: string;
  findingsCount: number;
}

const ROLE_OPTIONS: Array<{ value: ResponsibleRole; label: string }> = [
  { value: 'developer', label: 'Desarrollo' },
  { value: 'designer', label: 'Diseño / UX' },
  { value: 'copywriter', label: 'Redacción' },
  { value: 'translator', label: 'Traducción' },
  { value: 'legal', label: 'Legal' },
  { value: 'hr', label: 'RR. HH.' },
  { value: 'customer-service', label: 'Atención' },
  { value: 'accessibility', label: 'Accesibilidad' },
  { value: 'management', label: 'Dirección' },
];

const STATUS_OPTIONS: Array<{ value: AuditFinding['status']; label: string }> = [
  { value: 'open', label: 'Abierto' },
  { value: 'needs-review', label: 'Revisar' },
  { value: 'accepted', label: 'Aceptado' },
  { value: 'fixed', label: 'Corregido' },
  { value: 'dismissed', label: 'Descartado' },
];

export function ProjectsPage({ navigate }: ProjectsPageProps) {
  const { user, authReady, isAdmin, signingIn, signInWithGoogle } = useAuth();
  const isCloudMode = Boolean(authReady && user && user.emailVerified);

  const [projects, setProjects] = useState<Project[]>([]);
  const [localAudits, setLocalAudits] = useState<SavedAuditSummary[]>([]);
  const [cloudAudits, setCloudAudits] = useState<CloudAuditRecord[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [userTests, setUserTests] = useState<UserTest[]>([]);
  const [pilotSubmissions, setPilotSubmissions] = useState<CloudPilotRecord[]>([]);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);

  // Create project form
  const [projName, setProjName] = useState('');
  const [projUrl, setProjUrl] = useState('');
  const [projSector, setProjSector] = useState('Entidad social / tercer sector');
  const [projError, setProjError] = useState<string | null>(null);
  const [savingProj, setSavingProj] = useState(false);

  // Attach / sync audit
  const [auditToAttach, setAuditToAttach] = useState('');
  const [attaching, setAttaching] = useState(false);

  // Before / After compare (always backed by full stored audits)
  const [beforeId, setBeforeId] = useState('demo-fixture-before');
  const [afterId, setAfterId] = useState('demo-fixture-after');
  const [comparison, setComparison] = useState<AuditComparison | null>(null);

  // User test registry form
  const [testTask, setTestTask] = useState('Localizar requisitos y plazo de solicitud');
  const [testAudience, setTestAudience] = useState('Personas usuarias externas sin experiencia previa en el trámite');
  const [testParticipants, setTestParticipants] = useState(5);
  const [testMethodology, setTestMethodology] = useState('Protocolo pensar en voz alta + 3 preguntas de comprensión');
  const [testCompletionRate, setTestCompletionRate] = useState(80);
  const [testComprehensionScore, setTestComprehensionScore] = useState(85);
  const [testNotes, setTestNotes] = useState('');
  const [consentRecorded, setConsentRecorded] = useState(false);
  const [anonymised, setAnonymised] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);

  // Findings detail view (works for both local audit & cloud audit)
  const [inspectedTitle, setInspectedTitle] = useState<string>('');
  const [inspectedAuditId, setInspectedAuditId] = useState<string>('');
  const [inspectedFindings, setInspectedFindings] = useState<AuditFinding[]>([]);
  const [inspectedSource, setInspectedSource] = useState<'local' | 'cloud' | null>(null);

  const loadLocalWorkspace = async (focusProjId?: string) => {
    const [pRes, aRes, uRes] = await Promise.all([
      fetch('/api/v1/projects'),
      fetch('/api/v1/audits'),
      fetch('/api/v1/user-tests'),
    ]);
    if (pRes.ok) {
      const pData = await pRes.json();
      const list: Project[] = pData.projects || [];
      setProjects(list);
      if (focusProjId) {
        setSelectedProjectId(focusProjId);
      } else if (list.length > 0 && !list.some((p) => p.id === selectedProjectId)) {
        setSelectedProjectId(list[0].id);
      }
    }
    if (aRes.ok) {
      const aData = await aRes.json();
      setLocalAudits(aData.audits || []);
    }
    if (uRes.ok) {
      const uData = await uRes.json();
      setUserTests(uData.userTests || []);
    }
  };

  const loadCloudProjectChildren = async (uid: string, projId: string) => {
    if (!projId) {
      setCloudAudits([]);
      setUserTests([]);
      return;
    }
    const [auds, uts] = await Promise.all([
      listCloudAudits(uid, projId),
      listCloudUserTests(uid, projId),
    ]);
    setCloudAudits(auds);
    setUserTests(uts);
  };

  const loadCloudWorkspace = async (focusProjId?: string) => {
    if (!user || !user.emailVerified) return;
    setCloudNotice(null);
    try {
      const [aRes, cloudProjs, pilots] = await Promise.all([
        fetch('/api/v1/audits'),
        listCloudProjects(user.uid),
        listAdminPilotSubmissions(user).catch(() => []),
      ]);
      if (aRes.ok) {
        const aData = await aRes.json();
        setLocalAudits(aData.audits || []);
      }
      setProjects(cloudProjs);
      setPilotSubmissions(pilots);
      const nextId =
        focusProjId ||
        (cloudProjs.some((p) => p.id === selectedProjectId) ? selectedProjectId : cloudProjs[0]?.id || '');
      setSelectedProjectId(nextId);
      if (nextId) {
        await loadCloudProjectChildren(user.uid, nextId);
      } else {
        setCloudAudits([]);
        setUserTests([]);
      }
    } catch {
      setCloudNotice('No se pudo cargar Firestore en este momento; puedes seguir usando el comparador local.');
    }
  };

  useEffect(() => {
    if (!authReady) return;
    if (isCloudMode) {
      loadCloudWorkspace();
    } else {
      setPilotSubmissions([]);
      setCloudAudits([]);
      loadLocalWorkspace();
    }
  }, [authReady, isCloudMode, user?.uid]);

  useEffect(() => {
    if (isCloudMode && user && selectedProjectId) {
      loadCloudProjectChildren(user.uid, selectedProjectId).catch(() => {});
    }
  }, [selectedProjectId, isCloudMode, user?.uid]);

  const selectedProject = projects.find((p) => p.id === selectedProjectId) || null;
  const visibleAudits: SavedAuditSummary[] = isCloudMode
    ? cloudAudits.map((ca) => ({
        id: ca.id,
        projectId: ca.projectId,
        targetUrl: ca.targetUrl,
        pageTitle: ca.pageTitle,
        mode: ca.mode,
        completedAt: ca.createdAt,
        findingsCount: ca.findingsCount,
      }))
    : selectedProject
      ? localAudits.filter(
          (a) => selectedProject.auditIds.includes(a.id) || a.projectId === selectedProject.id
        )
      : localAudits;

  const visibleUserTests = isCloudMode
    ? userTests
    : selectedProject
      ? userTests.filter((ut) => ut.projectId === selectedProject.id)
      : userTests;

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setProjError(null);
    setSavingProj(true);
    try {
      const normalizedUrl = normalizeAuditUrlInput(projUrl);
      if (isCloudMode && user) {
        const created = await createCloudProject(user.uid, {
          name: projName.trim(),
          baseUrl: normalizedUrl,
          sector: projSector.trim(),
        });
        setProjName('');
        setProjUrl('');
        await loadCloudWorkspace(created.id);
      } else {
        const res = await fetch('/api/v1/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: projName.trim(),
            baseUrl: normalizedUrl,
            sector: projSector,
          }),
        });
        const data = await safeParseJson<{ id?: string; userMessage?: string }>(res);
        if (!res.ok || !data?.id) {
          setProjError(data?.userMessage || 'No se pudo crear el proyecto.');
          return;
        }
        setProjName('');
        setProjUrl('');
        await loadLocalWorkspace(data.id);
      }
    } catch (err) {
      setProjError(err instanceof Error ? err.message : 'No se pudo guardar el proyecto.');
    } finally {
      setSavingProj(false);
    }
  };

  const handleAttachAudit = async () => {
    if (!selectedProjectId || !auditToAttach) return;
    setAttaching(true);
    setCloudNotice(null);
    try {
      if (isCloudMode && user) {
        const res = await fetch(`/api/v1/audits/${encodeURIComponent(auditToAttach)}`);
        if (!res.ok) {
          setCloudNotice('No se pudo recuperar el diagnóstico local para subirlo a la nube.');
          return;
        }
        const fullAudit = await safeParseJson<Audit>(res);
        if (!fullAudit) return;
        await saveAuditToCloudProject(user.uid, selectedProjectId, fullAudit);
        setAuditToAttach('');
        await loadCloudWorkspace(selectedProjectId);
      } else {
        const res = await fetch(`/api/v1/projects/${selectedProjectId}/attach`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ auditId: auditToAttach }),
        });
        if (res.ok) {
          setAuditToAttach('');
          await loadLocalWorkspace(selectedProjectId);
        }
      }
    } catch {
      setCloudNotice('No se pudo vincular el diagnóstico al proyecto en este momento.');
    } finally {
      setAttaching(false);
    }
  };

  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!beforeId || !afterId) return;
    setCloudNotice(null);
    try {
      const res = await fetch('/api/v1/audits/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ beforeAuditId: beforeId, afterAuditId: afterId }),
      });
      const data = await safeParseJson<AuditComparison & { userMessage?: string }>(res);
      if (res.ok && data) {
        setComparison(data);
      } else {
        setCloudNotice(data?.userMessage || 'No se pudieron comparar esas dos auditorías.');
      }
    } catch {
      setCloudNotice('No se pudo completar la comparativa en este momento.');
    }
  };

  const handleSaveUserTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestError(null);
    if (!selectedProjectId) {
      setTestError('Crea o selecciona un proyecto primero para asociar la prueba.');
      return;
    }
    if (!consentRecorded || !anonymised) {
      setTestError('Debes confirmar consentimiento informado y anonimización antes de registrar.');
      return;
    }

    const parsedNotes = testNotes
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (isCloudMode && user) {
        await createCloudUserTest(user.uid, selectedProjectId, {
          task: testTask,
          audienceDescription: testAudience,
          participantCount: Number(testParticipants) || 1,
          methodology: testMethodology,
          completionRate: Number(testCompletionRate),
          comprehensionScore: Number(testComprehensionScore),
          notes: parsedNotes,
          consentRecorded: true,
          anonymised: true,
        });
        setTestNotes('');
        await loadCloudProjectChildren(user.uid, selectedProjectId);
      } else {
        const res = await fetch('/api/v1/user-tests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectId: selectedProjectId,
            task: testTask,
            audienceDescription: testAudience,
            participantCount: Number(testParticipants) || 1,
            methodology: testMethodology,
            completionRate: Number(testCompletionRate),
            comprehensionScore: Number(testComprehensionScore),
            notes: parsedNotes,
            consentRecorded: true,
            anonymised: true,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setTestError(data.userMessage || 'No se pudo registrar la prueba.');
          return;
        }
        setTestNotes('');
        await loadLocalWorkspace(selectedProjectId);
      }
    } catch {
      setTestError('No se pudo guardar el registro de prueba en este momento.');
    }
  };

  const inspectAuditDetails = async (auditId: string, pageTitle: string) => {
    try {
      if (isCloudMode && user && selectedProjectId) {
        const list = await listCloudFindings(user.uid, selectedProjectId, auditId);
        setInspectedAuditId(auditId);
        setInspectedTitle(pageTitle);
        setInspectedFindings(list);
        setInspectedSource('cloud');
      } else {
        const res = await fetch(`/api/v1/audits/${encodeURIComponent(auditId)}`);
        const data = await safeParseJson<Audit>(res);
        if (res.ok && data) {
          setInspectedAuditId(auditId);
          setInspectedTitle(data.pageTitle);
          setInspectedFindings(data.findings);
          setInspectedSource('local');
        }
      }
    } catch {
      setCloudNotice('No se pudo abrir la tabla de hallazgos en este momento.');
    }
  };

  const handleFindingTriage = async (
    finding: AuditFinding,
    patch: { status?: AuditFinding['status']; responsibleRole?: ResponsibleRole }
  ) => {
    const nextStatus = patch.status ?? finding.status;
    const nextRole = patch.responsibleRole ?? finding.responsibleRole ?? 'developer';

    try {
      if (inspectedSource === 'cloud' && selectedProjectId && inspectedAuditId) {
        await updateCloudFindingTriage(selectedProjectId, inspectedAuditId, finding.id, {
          status: nextStatus,
          responsibleRole: nextRole,
        });
      } else {
        const res = await fetch(`/api/v1/audits/${inspectedAuditId}/findings/${finding.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus, responsibleRole: nextRole }),
        });
        if (!res.ok) return;
      }

      setInspectedFindings((prev) =>
        prev.map((item) =>
          item.id === finding.id
            ? { ...item, status: nextStatus, responsibleRole: nextRole }
            : item
        )
      );
    } catch {
      setCloudNotice('No se pudo actualizar el estado del hallazgo en la nube.');
    }
  };

  const handlePilotStatusChange = async (
    submissionId: string,
    status: 'submitted' | 'reviewed' | 'accepted' | 'archived'
  ) => {
    try {
      await updatePilotSubmissionStatus(submissionId, status);
      setPilotSubmissions((prev) =>
        prev.map((s) => (s.id === submissionId ? { ...s, status } : s))
      );
    } catch {
      setCloudNotice('No se pudo cambiar el estado del piloto.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <header className="space-y-4">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-semibold text-[var(--interactive)]">
            Comprensia Projects · Modo mixto público / cuenta privada en la nube
          </p>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Proyectos web, comparativas y registro de pruebas reales
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Agrupa auditorías por proyecto, compara versiones Antes y Después con cifras medidas y documenta sesiones anonimizadas con personas usuarias.
          </p>
        </div>

        {/* Mixed-mode status bar */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          {isCloudMode && user ? (
            <div className="flex items-start gap-2.5">
              <Cloud size={18} className="text-[var(--interactive)] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="font-semibold text-[var(--text-primary)]">
                  Espacio privado en la nube activo ({user.email})
                </p>
                <p className="text-[var(--text-secondary)]">
                  Tus proyectos, hallazgos y pruebas con personas se sincronizan en Firestore bajo acceso exclusivo de tu cuenta.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-start gap-2.5">
                <Lock size={18} className="text-[var(--text-muted)] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-[var(--text-primary)]">
                    Modo demostración pública (sesión local del servidor)
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    Puedes probar todas las funciones sin registro. Inicia sesión con Google si quieres conservar tu espacio privado en la nube entre dispositivos.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={signingIn}
                onClick={() => signInWithGoogle()}
                className="inline-flex items-center justify-center gap-2 min-h-10 px-4 py-2 rounded-lg bg-[#0F2D4A] text-white font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn size={15} aria-hidden="true" />
                {signingIn ? 'Conectando...' : 'Acceder con Google'}
              </button>
            </>
          )}
        </div>

        {cloudNotice && (
          <p role="alert" className="text-xs font-medium text-[var(--warning)]">
            {cloudNotice}
          </p>
        )}
      </header>

      {/* Top Grid: Create Project + Select Active Project */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <FolderPlus size={18} aria-hidden="true" />
            {isCloudMode ? 'Crear proyecto en tu nube privada' : 'Crear proyecto en modo demo local'}
          </h2>
          <form onSubmit={handleCreateProject} className="space-y-3 text-sm">
            <div>
              <label htmlFor="proj-name" className="block text-xs font-semibold mb-1">
                Nombre del proyecto *
              </label>
              <input
                id="proj-name"
                required
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                placeholder="Portal ciudadano o web entidad"
                className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              />
            </div>
            <div>
              <label htmlFor="proj-url" className="block text-xs font-semibold mb-1">
                URL principal *
              </label>
              <input
                id="proj-url"
                required
                value={projUrl}
                onChange={(e) => setProjUrl(e.target.value)}
                placeholder="https://entidad.org"
                className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              />
            </div>
            <div>
              <label htmlFor="proj-sector" className="block text-xs font-semibold mb-1">
                Sector / tipo
              </label>
              <input
                id="proj-sector"
                required
                value={projSector}
                onChange={(e) => setProjSector(e.target.value)}
                className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              />
            </div>
            {projError && <p role="alert" className="text-xs text-[var(--danger)]">{projError}</p>}
            <button
              type="submit"
              disabled={savingProj}
              className="inline-flex items-center gap-1.5 min-h-10 px-4 py-2 rounded-lg bg-[var(--interactive)] text-white text-xs font-semibold hover:bg-[var(--interactive-hover)] disabled:opacity-50 cursor-pointer"
            >
              <Plus size={15} aria-hidden="true" />
              {savingProj ? 'Guardando...' : isCloudMode ? 'Guardar en nube' : 'Guardar proyecto'}
            </button>
          </form>
        </section>

        <section className="lg:col-span-7 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {isCloudMode ? 'Tus proyectos en la nube' : 'Proyectos registrados en demo'} ({projects.length})
            </h2>
            {projects.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <label htmlFor="select-active-project" className="sr-only">Proyecto activo</label>
                <select
                  id="select-active-project"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="min-h-9 px-2.5 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)]"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {projects.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Aún no hay proyectos en este espacio. Crea uno a la izquierda para organizar auditorías, triaje y pruebas de comprensión.
            </p>
          ) : (
            <div className="space-y-4">
              {selectedProject && (
                <div className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-sm text-[var(--text-primary)]">{selectedProject.name}</p>
                    <p className="text-[var(--text-secondary)]">
                      {selectedProject.baseUrl} · {selectedProject.sector}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/audit', `?url=${encodeURIComponent(selectedProject.baseUrl)}`)}
                    className="px-3 py-1.5 rounded bg-[var(--interactive)] text-white font-semibold cursor-pointer"
                  >
                    Auditar URL del proyecto
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label htmlFor="attach-audit-select" className="sr-only">Vincular auditoría</label>
                <select
                  id="attach-audit-select"
                  value={auditToAttach}
                  onChange={(e) => setAuditToAttach(e.target.value)}
                  className="flex-1 min-h-9 px-2.5 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)]"
                >
                  <option value="">
                    {isCloudMode
                      ? 'Subir diagnóstico reciente de esta sesión a la nube...'
                      : 'Seleccionar auditoría guardada para vincular...'}
                  </option>
                  {localAudits.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.pageTitle} ({a.mode}, {a.findingsCount} hallazgos)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAttachAudit}
                  disabled={!auditToAttach || !selectedProjectId || attaching}
                  className="min-h-9 px-3 py-1.5 rounded border border-[var(--border)] font-semibold hover:border-[var(--interactive)] disabled:opacity-50 cursor-pointer"
                >
                  {attaching ? 'Sincronizando...' : isCloudMode ? 'Sincronizar en nube' : 'Vincular al proyecto'}
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                      <th className="py-2 pr-2">Auditoría</th>
                      <th className="py-2 px-2">Modo</th>
                      <th className="py-2 px-2 text-right">Hallazgos</th>
                      <th className="py-2 pl-2 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleAudits.map((a) => (
                      <tr key={a.id} className="border-b border-[var(--border)] last:border-b-0">
                        <td className="py-2 pr-2">
                          <p className="font-semibold text-[var(--text-primary)]">{a.pageTitle}</p>
                          <p className="text-[11px] text-[var(--text-muted)] truncate max-w-xs">{a.targetUrl}</p>
                        </td>
                        <td className="py-2 px-2 font-mono">{a.mode}</td>
                        <td className="py-2 px-2 text-right font-mono">{a.findingsCount}</td>
                        <td className="py-2 pl-2 text-right space-x-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => inspectAuditDetails(a.id, a.pageTitle)}
                            className="underline text-[var(--interactive)] cursor-pointer"
                          >
                            Ver tabla
                          </button>
                          {localAudits.some((la) => la.id === a.id) && (
                            <button
                              type="button"
                              onClick={() => navigate('/report', `?id=${encodeURIComponent(a.id)}`)}
                              className="inline-flex items-center gap-1 underline text-[var(--text-primary)] cursor-pointer"
                            >
                              <Printer size={12} aria-hidden="true" />
                              PDF
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>

      {inspectedSource && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
            <h2 className="font-display text-lg font-bold">
              Hallazgos de {inspectedTitle} ({inspectedFindings.length})
            </h2>
            <button
              type="button"
              onClick={() => setInspectedSource(null)}
              className="text-xs underline cursor-pointer"
            >
              Cerrar vista
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                  <th className="py-2 pr-3">Severidad</th>
                  <th className="py-2 px-3">Título</th>
                  <th className="py-2 px-3">Rol</th>
                  <th className="py-2 pl-3">Estado</th>
                </tr>
              </thead>
              <tbody>
                {inspectedFindings.map((f) => (
                  <tr key={f.id} className="border-b border-[var(--border)] last:border-b-0">
                    <td className="py-2 pr-3 font-mono uppercase">{f.severity}</td>
                    <td className="py-2 px-3">{f.title}</td>
                    <td className="py-2 px-3">
                      <select
                        aria-label={`Rol para ${f.title}`}
                        value={f.responsibleRole || 'developer'}
                        onChange={(e) =>
                          handleFindingTriage(f, { responsibleRole: e.target.value as ResponsibleRole })
                        }
                        className="px-2 py-1 rounded border border-[var(--border)] bg-[var(--surface)]"
                      >
                        {ROLE_OPTIONS.map((ro) => (
                          <option key={ro.value} value={ro.value}>
                            {ro.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 pl-3">
                      <select
                        aria-label={`Estado para ${f.title}`}
                        value={f.status}
                        onChange={(e) =>
                          handleFindingTriage(f, { status: e.target.value as AuditFinding['status'] })
                        }
                        className="px-2 py-1 rounded border border-[var(--border)] bg-[var(--surface)]"
                      >
                        {STATUS_OPTIONS.map((so) => (
                          <option key={so.value} value={so.value}>
                            {so.label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Cloud Pilot Submissions Inbox (Admin / Owner visible only when authenticated) */}
      {isCloudMode && (isAdmin || pilotSubmissions.length > 0) && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-4">
          <div className="border-b border-[var(--border)] pb-3 space-y-1">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              {isAdmin ? 'Buzón de pilotos recibidos (Administración)' : 'Tus solicitudes de piloto enviadas'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Registros almacenados en Firestore con acceso restringido al remitente o la dirección del proyecto.
            </p>
          </div>
          {pilotSubmissions.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">
              Aún no hay solicitudes registradas en la nube.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                    <th className="py-2 pr-3">Organización</th>
                    <th className="py-2 px-3">Contacto</th>
                    <th className="py-2 px-3">Reto y alcance</th>
                    <th className="py-2 pl-3">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {pilotSubmissions.map((ps) => (
                    <tr key={ps.id} className="border-b border-[var(--border)] last:border-b-0">
                      <td className="py-2 pr-3 font-semibold">{ps.organisation}</td>
                      <td className="py-2 px-3">
                        <p>{ps.name}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">{ps.workEmail}</p>
                      </td>
                      <td className="py-2 px-3">
                        <p>{ps.principalChallenge}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">{ps.estimatedSize}</p>
                      </td>
                      <td className="py-2 pl-3">
                        {isAdmin ? (
                          <select
                            aria-label={`Estado piloto ${ps.organisation}`}
                            value={ps.status}
                            disabled={ps.status === 'archived'}
                            onChange={(e) =>
                              handlePilotStatusChange(
                                ps.id,
                                e.target.value as 'submitted' | 'reviewed' | 'accepted' | 'archived'
                              )
                            }
                            className="px-2 py-1 rounded border border-[var(--border)] bg-[var(--surface)]"
                          >
                            <option value="submitted">Recibido</option>
                            <option value="reviewed">Revisado</option>
                            <option value="accepted">Aceptado</option>
                            <option value="archived">Archivado</option>
                          </select>
                        ) : (
                          <span className="font-mono">{ps.status}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Before / After Comparison Engine */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-5">
        <div className="space-y-1 border-b border-[var(--border)] pb-3">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
            <ArrowRightLeft size={18} aria-hidden="true" />
            Comparativa Antes vs Después (auditorías reales o fixtures)
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Compara dos diagnósticos almacenados para verificar problemas resueltos, regresiones nuevas y variación real de bytes o longitud media de frase.
          </p>
        </div>

        <form onSubmit={handleCompare} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-sm">
          <div className="md:col-span-5">
            <label htmlFor="compare-before" className="block text-xs font-semibold mb-1">
              Versión Antes
            </label>
            <select
              id="compare-before"
              value={beforeId}
              onChange={(e) => setBeforeId(e.target.value)}
              className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs"
            >
              {localAudits.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.pageTitle} ({a.id})
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-5">
            <label htmlFor="compare-after" className="block text-xs font-semibold mb-1">
              Versión Después
            </label>
            <select
              id="compare-after"
              value={afterId}
              onChange={(e) => setAfterId(e.target.value)}
              className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs"
            >
              {localAudits.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.pageTitle} ({a.id})
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full min-h-10 px-4 py-2 rounded-lg bg-[var(--interactive)] text-white text-xs font-semibold hover:bg-[var(--interactive-hover)] cursor-pointer"
            >
              Comparar
            </button>
          </div>
        </form>

        {comparison && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums text-center">
              <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                <p className="text-xs text-[var(--text-muted)]">Resueltos</p>
                <p className="font-mono text-2xl font-bold text-[var(--success)]">{comparison.resolvedCount}</p>
              </div>
              <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                <p className="text-xs text-[var(--text-muted)]">Persisten</p>
                <p className="font-mono text-2xl font-bold">{comparison.persistingCount}</p>
              </div>
              <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                <p className="text-xs text-[var(--text-muted)]">Regresiones</p>
                <p className="font-mono text-2xl font-bold text-[var(--danger)]">{comparison.newRegressionCount}</p>
              </div>
              <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                <p className="text-xs text-[var(--text-muted)]">Delta transferencia</p>
                <p className="font-mono text-lg font-bold pt-1">
                  {comparison.bytesDelta > 0 ? `+${(comparison.bytesDelta / 1024).toFixed(1)}` : (comparison.bytesDelta / 1024).toFixed(1)} KB
                </p>
              </div>
              <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                <p className="text-xs text-[var(--text-muted)]">Delta pal./frase</p>
                <p className="font-mono text-lg font-bold pt-1">
                  {comparison.wordsPerSentenceDelta > 0 ? `+${comparison.wordsPerSentenceDelta}` : comparison.wordsPerSentenceDelta}
                </p>
              </div>
            </div>

            {comparison.resolvedTitles.length > 0 && (
              <div className="text-xs space-y-1">
                <p className="font-semibold text-[var(--text-primary)]">Barreras resueltas:</p>
                <ul className="list-disc pl-5 text-[var(--text-secondary)]">
                  {comparison.resolvedTitles.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Human Comprehension Tests Registry */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-5">
        <div className="space-y-1 border-b border-[var(--border)] pb-3">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Registro de pruebas de comprensión con personas usuarias
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Comprensia solo registra resultados reales cuando las pruebas han sido ejecutadas manualmente con consentimiento informado y anonimización estricta.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveUserTest} className="lg:col-span-6 space-y-3 text-xs">
            <div>
              <label htmlFor="ut-task" className="block font-semibold mb-1">
                Tarea crítica evaluada *
              </label>
              <input
                id="ut-task"
                required
                value={testTask}
                onChange={(e) => setTestTask(e.target.value)}
                className="w-full min-h-9 px-3 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ut-aud" className="block font-semibold mb-1">
                  Perfil de participantes (sin nombres) *
                </label>
                <input
                  id="ut-aud"
                  required
                  value={testAudience}
                  onChange={(e) => setTestAudience(e.target.value)}
                  className="w-full min-h-9 px-3 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)]"
                />
              </div>
              <div>
                <label htmlFor="ut-count" className="block font-semibold mb-1">
                  N.º participantes *
                </label>
                <input
                  id="ut-count"
                  type="number"
                  min={1}
                  max={500}
                  value={testParticipants}
                  onChange={(e) => setTestParticipants(Number(e.target.value))}
                  className="w-full min-h-9 px-3 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)] font-mono"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ut-meth" className="block font-semibold mb-1">
                Metodología *
              </label>
              <input
                id="ut-meth"
                required
                value={testMethodology}
                onChange={(e) => setTestMethodology(e.target.value)}
                className="w-full min-h-9 px-3 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ut-comp" className="block font-semibold mb-1">
                  Tasa de completado (%)
                </label>
                <input
                  id="ut-comp"
                  type="number"
                  min={0}
                  max={100}
                  value={testCompletionRate}
                  onChange={(e) => setTestCompletionRate(Number(e.target.value))}
                  className="w-full min-h-9 px-3 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)] font-mono"
                />
              </div>
              <div>
                <label htmlFor="ut-score" className="block font-semibold mb-1">
                  Comprensión verificada (%)
                </label>
                <input
                  id="ut-score"
                  type="number"
                  min={0}
                  max={100}
                  value={testComprehensionScore}
                  onChange={(e) => setTestComprehensionScore(Number(e.target.value))}
                  className="w-full min-h-9 px-3 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)] font-mono"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ut-notes" className="block font-semibold mb-1">
                Observaciones clave (una por línea, sin datos personales)
              </label>
              <textarea
                id="ut-notes"
                rows={2}
                value={testNotes}
                onChange={(e) => setTestNotes(e.target.value)}
                className="w-full p-2.5 rounded border border-[var(--border)] bg-[var(--surface)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentRecorded}
                  onChange={(e) => setConsentRecorded(e.target.checked)}
                  className="mt-0.5"
                />
                <span>Confirmo que se recogió consentimiento informado previo de las personas participantes.</span>
              </label>
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={anonymised}
                  onChange={(e) => setAnonymised(e.target.checked)}
                  className="mt-0.5"
                />
                <span>Confirmo que el registro está completamente anonimizado (sin nombres, correos ni datos médicos).</span>
              </label>
            </div>

            {testError && <p role="alert" className="text-[var(--danger)] font-semibold">{testError}</p>}

            <button
              type="submit"
              className="min-h-10 px-4 py-2 rounded-lg bg-[var(--interactive)] text-white font-semibold hover:bg-[var(--interactive-hover)] cursor-pointer"
            >
              Registrar prueba con personas
            </button>
          </form>

          <div className="lg:col-span-6 space-y-4">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Sesiones registradas ({visibleUserTests.length})
            </h3>
            {visibleUserTests.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                Sin pruebas reales registradas en este proyecto. Recuerda que actualmente en la Memoria 5.0 las pruebas con usuarios reales registradas son 0.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                      <th className="py-2 pr-2">Tarea</th>
                      <th className="py-2 px-2 text-right">n</th>
                      <th className="py-2 px-2 text-right">Completado</th>
                      <th className="py-2 pl-2 text-right">Comprensión</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleUserTests.map((ut) => (
                      <tr key={ut.id} className="border-b border-[var(--border)] last:border-b-0">
                        <td className="py-2 pr-2">
                          <p className="font-semibold">{ut.task}</p>
                          <p className="text-[11px] text-[var(--text-muted)]">{ut.methodology}</p>
                        </td>
                        <td className="py-2 px-2 text-right font-mono">{ut.participantCount}</td>
                        <td className="py-2 px-2 text-right font-mono">{ut.completionRate ?? '—'}%</td>
                        <td className="py-2 pl-2 text-right font-mono">{ut.comprehensionScore ?? '—'}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
