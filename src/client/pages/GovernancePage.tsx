import React, { useState } from 'react';

interface GovernanceCheckItem {
  id: string;
  area: string;
  question: string;
  status: 'pending' | 'verified' | 'risk-flagged';
  notes: string;
}

const INITIAL_ITEMS: GovernanceCheckItem[] = [
  {
    id: 'gov-1',
    area: 'Consentimiento y cookies',
    question: '¿El rechazo de cookies no esenciales es tan claro y accesible como su aceptación?',
    status: 'pending',
    notes: 'Si la interfaz dificulta rechazar, clasificar como «posible riesgo de diseño manipulativo; requiere revisión humana».',
  },
  {
    id: 'gov-2',
    area: 'Cancelación y bajas',
    question: '¿Se explican plazo, canal y efectos de la baja con la misma claridad que el alta?',
    status: 'pending',
    notes: 'Referencia metodológica: ISO 24495-2:2025 (comunicación jurídica clara).',
  },
  {
    id: 'gov-3',
    area: 'Transparencia de precios',
    question: '¿Se distinguen importes sin IVA, impuestos aplicables y condiciones de renovación?',
    status: 'pending',
    notes: 'Evitar costes ocultos o renovaciones automáticas sin aviso legible.',
  },
  {
    id: 'gov-4',
    area: 'Divulgación de IA (Reglamento UE 2024/1689)',
    question: '¿Se indica claramente cuándo una recomendación editorial fue asistida por IA y su revisión humana?',
    status: 'verified',
    notes: 'Comprensia etiqueta toda salida generativa con modelo, fecha, limitaciones y supervisión humana.',
  },
];

export function GovernancePage() {
  const [items, setItems] = useState<GovernanceCheckItem[]>(INITIAL_ITEMS);

  const updateStatus = (id: string, status: GovernanceCheckItem['status']) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status } : it)));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <header className="space-y-3 max-w-3xl">
        <p className="text-xs font-semibold text-[var(--interactive)]">
          Comprensia Governance · Gobernanza comunicativa y transparencia de IA
        </p>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Revisión de transparencia digital y trazabilidad de IA
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          Comprensia evalúa la claridad de avisos, condiciones y consentimientos sin atribuir intención engañosa a ninguna entidad y sin emitir certificaciones jurídicas.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Lista de control comunicativo (con anulación humana explícita)
        </h2>

        <div className="space-y-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  {item.area}
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <label htmlFor={`gov-select-${item.id}`} className="sr-only">
                    Estado de {item.area}
                  </label>
                  <select
                    id={`gov-select-${item.id}`}
                    value={item.status}
                    onChange={(e) =>
                      updateStatus(item.id, e.target.value as GovernanceCheckItem['status'])
                    }
                    className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-medium"
                  >
                    <option value="pending">Pendiente de revisión humana</option>
                    <option value="verified">Confirmado manualmente</option>
                    <option value="risk-flagged">Posible riesgo de transparencia</option>
                  </select>
                </div>
              </div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {item.question}
              </h3>
              <p className="text-sm text-[var(--text-secondary)]">{item.notes}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-3">
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Evaluación interna frente al Reglamento (UE) 2024/1689 (AI Act)
        </h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Documento informativo interno sujeto a revisión jurídica. Comprensia utiliza asistencia editorial opcional (separada de los cálculos deterministas) y no realiza decisiones automatizadas sobre acceso de personas a ayudas, empleo o prestaciones.
        </p>
        <ul className="list-disc pl-5 text-sm text-[var(--text-secondary)] space-y-1">
          <li>Rol: apoyo editorial y diagnóstico comunicativo con supervisión humana obligatoria.</li>
          <li>Defensa frente a inyección de instrucciones: el texto web externo se encapsula como dato no confiable.</li>
          <li>Privacidad: no se entrena ningún modelo con documentos de clientes; los datos de prueba se minimizan conforme al RGPD.</li>
        </ul>
      </section>
    </div>
  );
}
