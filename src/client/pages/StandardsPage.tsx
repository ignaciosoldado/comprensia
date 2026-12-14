import React, { useState } from 'react';
import {
  evaluateLegalApplicability,
  STANDARDS_REGISTRY,
  type ApplicabilityInput,
} from '../../shared/standards';

export function StandardsPage() {
  const [form, setForm] = useState<ApplicabilityInput>({
    country: 'ES',
    sector: 'nonprofit',
    employeesUnder10AndTurnoverUnder2M: true,
    offersEcommerceOrConsumerService: false,
    offersBankingOrTransportOrTelecom: false,
    hasPublicFundingRequirements: true,
    processesPersonalDataOrUsesCookies: true,
    usesAiInUserDecisions: false,
  });

  const result = evaluateLegalApplicability(form);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <header className="space-y-3 max-w-3xl">
        <p className="text-xs font-semibold text-[var(--interactive)]">
          Marco normativo y estándares · Registro verificado (11 de diciembre de 2026)
        </p>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Normativa europea y española de accesibilidad, lenguaje claro e IA
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          La existencia de una norma no implica que sea exigible a toda entidad. Revisa ámbito, fechas, exenciones y consulta con asesoramiento jurídico cuando exista duda.
        </p>
      </header>

      {/* RD 707/2026 Factual Card */}
      <section className="rounded-xl border border-[var(--border)] bg-[#0F2D4A] text-white p-6 sm:p-8 space-y-3">
        <p className="text-xs font-semibold text-[#5EEAD4]">
          Ficha factual verificada · España
        </p>
        <h2 className="font-display text-xl sm:text-2xl font-bold">
          El nuevo reglamento español de accesibilidad cognitiva (Real Decreto 707/2026) entra en vigor el 2 de enero de 2027.
        </h2>
        <p className="text-sm text-slate-200 max-w-3xl">
          Publicado en el BOE el 3 de septiembre de 2026, contempla condiciones básicas de accesibilidad cognitiva en contenidos textuales y no textuales, documentos, formularios y procesos digitales dentro de su ámbito de aplicación. No implica obligación automática universal ni sustituye la verificación jurídica caso por caso.
        </p>
      </section>

      {/* Interactive Non-Authoritative Applicability Questionnaire */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-6">
        <div className="space-y-1 border-b border-[var(--border)] pb-3">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Cuestionario orientativo de aplicabilidad normativa
          </h2>
          <p className="text-xs text-[var(--warning)] font-semibold">
            {result.disclaimer}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="space-y-4">
            <div>
              <label htmlFor="app-country" className="block font-semibold mb-1">
                Jurisdicción principal
              </label>
              <select
                id="app-country"
                value={form.country}
                onChange={(e) =>
                  setForm({ ...form, country: e.target.value as ApplicabilityInput['country'] })
                }
                className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              >
                <option value="ES">España</option>
                <option value="EU_OTHER">Otro Estado miembro de la UE</option>
                <option value="NON_EU">Fuera de la UE</option>
              </select>
            </div>

            <div>
              <label htmlFor="app-sector" className="block font-semibold mb-1">
                Tipo de organización
              </label>
              <select
                id="app-sector"
                value={form.sector}
                onChange={(e) =>
                  setForm({ ...form, sector: e.target.value as ApplicabilityInput['sector'] })
                }
                className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              >
                <option value="nonprofit">Entidad social / ONG / fundación</option>
                <option value="private">Empresa privada / pyme / agencia</option>
                <option value="public">Organismo del sector público</option>
              </select>
            </div>

            <div className="space-y-2.5 pt-2">
              {[
                { key: 'employeesUnder10AndTurnoverUnder2M' as const, label: 'Menos de 10 personas empleadas y < 2M € volumen anual (umbral microempresa)' },
                { key: 'offersEcommerceOrConsumerService' as const, label: 'Comercio electrónico o servicios al consumidor en línea' },
                { key: 'offersBankingOrTransportOrTelecom' as const, label: 'Servicios bancarios, transporte, telecomunicaciones o libros electrónicos' },
                { key: 'hasPublicFundingRequirements' as const, label: 'Recibe subvenciones o contratos públicos con cláusulas de accesibilidad' },
                { key: 'processesPersonalDataOrUsesCookies' as const, label: 'Recoge datos personales en formularios o usa cookies' },
                { key: 'usesAiInUserDecisions' as const, label: 'Utiliza sistemas de IA en decisiones que afectan a personas usuarias' },
              ].map((item) => (
                <label key={item.key} className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={form[item.key]}
                    onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-[var(--text-primary)]">
              Instrumentos potencialmente relevantes ({result.matches.length})
            </h3>
            <div className="space-y-3">
              {result.matches.map((m) => (
                <div
                  key={m.standardId}
                  className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-1.5"
                >
                  <p className="text-xs font-mono text-[var(--interactive)]">
                    {m.relevance}
                  </p>
                  <p className="font-semibold text-[var(--text-primary)]">{m.title}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{m.reason}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Full Authoritative Registry */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          Registro de referencias oficiales y técnicas
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {STANDARDS_REGISTRY.map((std) => (
            <article
              key={std.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5 space-y-2"
            >
              <p className="text-xs text-[var(--text-muted)]">
                {std.issuer} · {std.jurisdiction} · {std.type} · Verificado: {std.lastVerified}
              </p>
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                {std.title}
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">{std.applicabilityNotes}</p>
              <a
                href={std.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-xs font-semibold text-[var(--interactive)] hover:underline"
              >
                Fuente oficial / técnica →
              </a>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
