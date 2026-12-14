import React, { useState } from 'react';
import { CheckCircle2, Download } from 'lucide-react';
import { MEMORIA_5_SUMMARY } from '../../shared/businessPlanData';
import type { PilotSubmission } from '../../shared/types';
import { useAuth } from '../context/AuthContext';
import { createCloudPilotSubmission } from '../services/cloudStore';
import { normalizeAuditUrlInput, safeParseJson } from '../utils/http';

export function PilotPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    organisation: '',
    name: '',
    workEmail: '',
    role: '',
    website: '',
    organisationType: 'Asociación o fundación social',
    principalChallenge: 'Explicar requisitos, citas o ayudas con claridad',
    estimatedSize: '1-5 páginas críticas',
    preferredLanguage: 'es',
    message: '',
    privacyConsent: false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<PilotSubmission | null>(null);
  const [cloudSavedId, setCloudSavedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.privacyConsent) {
      setError('Debes aceptar explícitamente el aviso de privacidad para registrar la solicitud.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        website: form.website.trim() ? normalizeAuditUrlInput(form.website) : '',
      };
      const res = await fetch('/api/v1/pilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await safeParseJson<{ submission?: PilotSubmission; userMessage?: string }>(res);
      if (!res.ok || !data?.submission) {
        setError(data?.userMessage || 'Revisa los campos obligatorios.');
      } else {
        let nextCloudId: string | null = null;
        if (!user || user.emailVerified) {
          try {
            nextCloudId = await createCloudPilotSubmission(
              user ? user.uid : null,
              {
                organisation: payload.organisation,
                name: payload.name,
                workEmail: payload.workEmail,
                role: payload.role,
                website: payload.website,
                organisationType: payload.organisationType,
                principalChallenge: payload.principalChallenge,
                estimatedSize: payload.estimatedSize,
                preferredLanguage: payload.preferredLanguage,
                message: payload.message,
                privacyConsent: true,
              }
            );
          } catch {
            // Local submission + JSON export remain valid even if cloud network is unreachable
          }
        }
        setCloudSavedId(nextCloudId);
        setSubmitted(data.submission);
      }
    } catch {
      setError('No se pudo registrar la solicitud en este momento.');
    } finally {
      setSubmitting(false);
    }
  };

  const downloadSubmissionJson = () => {
    if (!submitted) return;
    const blob = new Blob([JSON.stringify(submitted, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `comprensia-piloto-${submitted.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <header className="space-y-3 max-w-3xl">
        <p className="text-xs font-semibold text-[var(--interactive)]">
          Validación comercial y pilotos · Cupo inicial máximo de 5 entidades
        </p>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Solicitar piloto de validación o presupuesto acotado
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          El piloto revisa 1 página pública y 1 tarea crítica sin coste ni compromiso de compra. Los datos se almacenan localmente en este servidor (.comprensia-data) para seguimiento y exportación sin cesión a terceros.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 sm:p-8 space-y-6">
          {submitted ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[var(--success)] font-bold text-lg">
                <CheckCircle2 size={22} aria-hidden="true" />
                <span>
                  Solicitud registrada ({cloudSavedId ? `Nube ${cloudSavedId}` : `Local ${submitted.id}`})
                </span>
              </div>
              <p className="text-sm text-[var(--text-secondary)]">
                La ficha de piloto para <strong>{submitted.organisation}</strong>{' '}
                {cloudSavedId
                  ? 'se ha guardado de forma segura en Firestore y en el almacén local para descarga JSON.'
                  : 'se ha registrado en el almacén local del servidor para descarga JSON.'}{' '}
                No se ha enviado ningún correo externo automáticamente.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={downloadSubmissionJson}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--interactive)] text-white text-sm font-semibold cursor-pointer"
                >
                  <Download size={16} aria-hidden="true" />
                  Descargar ficha JSON
                </button>
                <button
                  type="button"
                  onClick={() => setSubmitted(null)}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-semibold cursor-pointer"
                >
                  Enviar otra solicitud
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="p-org" className="block font-semibold mb-1">
                    Organización *
                  </label>
                  <input
                    id="p-org"
                    required
                    value={form.organisation}
                    onChange={(e) => setForm({ ...form, organisation: e.target.value })}
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                  />
                </div>
                <div>
                  <label htmlFor="p-name" className="block font-semibold mb-1">
                    Nombre y apellidos *
                  </label>
                  <input
                    id="p-name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="p-email" className="block font-semibold mb-1">
                    Correo profesional *
                  </label>
                  <input
                    id="p-email"
                    type="email"
                    required
                    value={form.workEmail}
                    onChange={(e) => setForm({ ...form, workEmail: e.target.value })}
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                  />
                </div>
                <div>
                  <label htmlFor="p-role" className="block font-semibold mb-1">
                    Cargo o área *
                  </label>
                  <input
                    id="p-role"
                    required
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    placeholder="Dirección, comunicación, programas..."
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="p-web" className="block font-semibold mb-1">
                    Página web o URL candidata
                  </label>
                  <input
                    id="p-web"
                    type="url"
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                    placeholder="https://..."
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                  />
                </div>
                <div>
                  <label htmlFor="p-type" className="block font-semibold mb-1">
                    Tipo de entidad
                  </label>
                  <select
                    id="p-type"
                    value={form.organisationType}
                    onChange={(e) => setForm({ ...form, organisationType: e.target.value })}
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                  >
                    <option>Asociación o fundación social</option>
                    <option>Centro especial de empleo / inserción</option>
                    <option>Agencia digital o de comunicación</option>
                    <option>Pyme / comercio electrónico</option>
                    <option>Organismo público</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="p-challenge" className="block font-semibold mb-1">
                    Reto principal
                  </label>
                  <input
                    id="p-challenge"
                    required
                    value={form.principalChallenge}
                    onChange={(e) => setForm({ ...form, principalChallenge: e.target.value })}
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                  />
                </div>
                <div>
                  <label htmlFor="p-size" className="block font-semibold mb-1">
                    Alcance estimado
                  </label>
                  <select
                    id="p-size"
                    value={form.estimatedSize}
                    onChange={(e) => setForm({ ...form, estimatedSize: e.target.value })}
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                  >
                    <option>1 página crítica (piloto / 49 €)</option>
                    <option>Hasta 3 páginas (149 €)</option>
                    <option>Sitio web completo / agencia</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="p-msg" className="block font-semibold mb-1">
                  Comentarios adicionales (opcional — no incluir datos sensibles de salud)
                </label>
                <textarea
                  id="p-msg"
                  rows={3}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full p-3 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                />
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={form.privacyConsent}
                  onChange={(e) => setForm({ ...form, privacyConsent: e.target.checked })}
                  className="mt-0.5"
                />
                <span>
                  Acepto que estos datos de contacto profesional se utilicen exclusivamente para evaluar un piloto de Comprensia sin compromiso comercial ni cesión a terceros.
                </span>
              </label>

              {error && (
                <p role="alert" className="text-xs font-semibold text-[var(--danger)]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="min-h-11 px-6 py-2.5 rounded-lg bg-[var(--interactive)] text-white font-semibold hover:bg-[var(--interactive-hover)] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Registrando...' : 'Registrar solicitud de piloto'}
              </button>
            </form>
          )}
        </section>

        <aside className="lg:col-span-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)] border-b border-[var(--border)] pb-3">
            Hipótesis futuras de plataforma SaaS (no validadas)
          </h2>
          <p className="text-xs text-[var(--warning)] font-semibold">
            Estos precios no han sido validados comercialmente ni representan ingresos actuales.
          </p>
          <ul className="space-y-3 text-sm">
            {MEMORIA_5_SUMMARY.saasHypotheses.map((tier) => (
              <li
                key={tier.name}
                className="p-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-1"
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>{tier.name}</span>
                  <span className="font-mono text-xs text-[var(--interactive)]">{tier.price}</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">{tier.notes}</p>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
