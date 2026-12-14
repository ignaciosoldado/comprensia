import React from 'react';
import { MEMORIA_5_SUMMARY } from '../../shared/businessPlanData';

export function MethodologyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold text-[var(--interactive)]">Transparencia metodológica</p>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Metodología y Comprensia Index
        </h1>
      </header>
      <section className="space-y-4 text-sm text-[var(--text-secondary)] leading-relaxed">
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Clasificación obligatoria de resultados
        </h2>
        <p>
          Todo resultado en Comprensia distingue explícitamente entre hallazgo medido (peso HTML en bytes, contraste CSS computado, desbordamiento en 390px), comprobación determinista automática (axe-core, recorrido de foco Tab, tamaño mínimo de controles, fórmulas Fernández-Huerta / INFLESZ), resultado asistido por IA, confirmación manual o elemento pendiente de revisión humana.
        </p>
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Fórmula y límites del Comprensia Index (v1.0 experimental)
        </h2>
        <p>
          Ponderación inicial: Ambiental/Digital (E) 20% · Inclusión Social (S) 50% · Gobernanza Comunicativa (G) 30%. Si la cobertura de evidencia en cualquier dimensión es inferior al 40%, el índice global se declara no disponible en lugar de rellenar ausencias con ceros. Un bloqueo crítico (ej. formulario imposible por teclado) se destaca siempre por encima de la media.
        </p>
        <p className="font-semibold text-[var(--text-primary)]">
          Comprensia nunca declara «certificación WCAG», «certificación EAA», «certificación ESG» ni «100% accesible».
        </p>
      </section>
    </div>
  );
}

export function EvidencePage() {
  const b = MEMORIA_5_SUMMARY.evidenceBoard;
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold text-[var(--interactive)]">Registro de rigor Demo Day</p>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Tablero honesto de evidencias (sin tracción inventada)
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Refleja exclusivamente métricas reales verificables a fecha de cierre documental ({MEMORIA_5_SUMMARY.documentDate}).
        </p>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 tabular-nums">
        <div className="p-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]">
          <p className="text-xs text-[var(--text-muted)]">Clientes de pago</p>
          <p className="font-mono text-3xl font-bold">{b.paidCustomers}</p>
        </div>
        <div className="p-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]">
          <p className="text-xs text-[var(--text-muted)]">Pilotos aceptados</p>
          <p className="font-mono text-3xl font-bold">{b.acceptedPilots}</p>
        </div>
        <div className="p-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]">
          <p className="text-xs text-[var(--text-muted)]">Entrevistas completadas</p>
          <p className="font-mono text-3xl font-bold">{b.completedInterviews}</p>
        </div>
        <div className="p-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]">
          <p className="text-xs text-[var(--text-muted)]">Pruebas con usuarios reales</p>
          <p className="font-mono text-3xl font-bold">{b.userTestsCompleted}</p>
        </div>
        <div className="p-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]">
          <p className="text-xs text-[var(--text-muted)]">Borradores de prospección</p>
          <p className="font-mono text-3xl font-bold">{b.preparedProspectDrafts}</p>
        </div>
        <div className="p-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]">
          <p className="text-xs text-[var(--text-muted)]">Referencias legales verificadas</p>
          <p className="font-mono text-3xl font-bold">{b.verifiedLegalReferences}</p>
        </div>
      </div>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-2 text-sm">
        <h2 className="font-display text-lg font-bold">Capacidades implementadas y limitaciones conocidas</h2>
        <ul className="list-disc pl-5 space-y-1 text-[var(--text-secondary)]">
          <li>Modo Demo Day local reproducible sin internet ni API externa (/demo).</li>
          <li>Analizador en navegador Chromium sin cabeza con bloqueo SSRF (incluidas subpeticiones de red), axe-core completo, contraste CSS computado, recorrido Tab, reflow móvil 390px, análisis multipágina del mismo origen, carga de HTML local y exportación HTML/MD/CSV/JSON.</li>
          <li>Limitación actual: las pruebas automáticas no sustituyen la evaluación con personas usuarias ni atraviesan flujos protegidos por inicio de sesión, captchas o pasarelas de pago reales.</li>
        </ul>
      </section>
    </div>
  );
}

export function AccessibilityStatementPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 text-sm text-[var(--text-secondary)] leading-relaxed">
      <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
        Declaración de accesibilidad de Comprensia
      </h1>
      <p>
        Esta aplicación busca cumplir los criterios técnicos de WCAG 2.2 nivel AA. Fecha de última revisión interna: 11 de diciembre de 2026. No constituye una certificación legal formal.
      </p>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>Alcance revisado: navegación principal por teclado, menú flotante de preferencias de lectura (Alt+A), enlaces de salto al contenido, contraste de tokens base, etiquetas de formularios, tablas semánticas y preferencia de movimiento reducido.</li>
        <li>Limitaciones conocidas: algunas traducciones automáticas fuera de español e inglés están pendientes de revisión humana nativa; las pruebas con usuarios reales con lectores de pantalla están planificadas en la fase de validación.</li>
        <li>Contacto para incidencias de accesibilidad: a través de ignaciosoldado.eu o del formulario de piloto.</li>
      </ul>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 text-sm text-[var(--text-secondary)] leading-relaxed">
      <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
        Política de privacidad y minimización de datos (RGPD)
      </h1>
      <p>
        Conforme al Reglamento (UE) 2016/679 (RGPD), Comprensia aplica el principio de minimización de datos: no exige crear cuenta ni introducir datos sensibles para ejecutar análisis iniciales de URL o texto.
      </p>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>Las auditorías, proyectos, registros de pruebas anonimizadas y solicitudes de piloto se guardan localmente en el almacén JSON del propio servidor (.comprensia-data/store.json) sin envío automático a terceros.</li>
        <li>Las páginas públicas analizadas no se utilizan para entrenar modelos de IA y su consulta respeta bloqueo estricto SSRF contra redes privadas.</li>
        <li>No se instalan cookies de seguimiento analítico ni perfiles de comportamiento.</li>
      </ul>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 text-sm text-[var(--text-secondary)] leading-relaxed">
      <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
        Alcance del servicio y exención de responsabilidad
      </h1>
      <p>
        El servicio inicial de Comprensia consiste exclusivamente en diagnóstico delimitado y recomendaciones editoriales o técnicas priorizadas. No incluye programación, intervención directa en webs ajenas, asesoramiento jurídico, dictamen legal ni certificación de conformidad normativa.
      </p>
    </div>
  );
}
