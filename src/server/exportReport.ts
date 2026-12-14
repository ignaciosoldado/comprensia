import type { Audit } from '../shared/types';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeCsv(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function exportAuditAsMarkdown(audit: Audit, mode: 'executive' | 'technical'): string {
  const lines: string[] = [
    `# Comprensia — Informe de diagnóstico (${mode === 'executive' ? 'Ejecutivo' : 'Técnico'})`,
    '',
    `- **URL / Origen**: ${audit.targetUrl}`,
    `- **Título**: ${audit.pageTitle}`,
    `- **Idioma declarado**: ${audit.documentLanguage ?? 'No declarado'}`,
    `- **Alcance**: ${audit.scopeLabel}`,
    `- **Modo y motor**: ${audit.environment.stateLabel} (${audit.environment.mode} · ${audit.environment.engineVersion})`,
    `- **Fecha**: ${audit.completedAt}`,
    '',
  ];

  if (audit.dimensions && audit.dimensions.length > 0) {
    lines.push('## Resumen de 10 dimensiones (evidencia cuantitativa verificable)');
    lines.push('| Dimensión | Confirmadas | Pendientes revisión | Bloqueos críticos | Comprobadas / Sin comprobar |');
    lines.push('| --- | ---: | ---: | ---: | --- |');
    for (const d of audit.dimensions) {
      lines.push(
        `| ${d.label} | ${d.confirmedBarriers} | ${d.potentialBarriers} | ${d.criticalBlockers} | ${d.testedRequirements} / ${d.untestedRequirements} |`
      );
    }
    lines.push('');
  }

  lines.push('## Comprensia Index (metodología experimental — apoyo a decisiones, no certificación)');
  lines.push(`- **Estado**: ${audit.comprensiaIndex.overall !== null ? `${audit.comprensiaIndex.overall}/100` : audit.comprensiaIndex.statusMessage}`);
  lines.push(`- **E (Sostenibilidad digital)**: ${audit.comprensiaIndex.environmental.score ?? 'No disponible'} (cobertura ${audit.comprensiaIndex.environmental.coverage}%)`);
  lines.push(`- **S (Accesibilidad y claridad)**: ${audit.comprensiaIndex.social.score ?? 'No disponible'} (cobertura ${audit.comprensiaIndex.social.coverage}%)`);
  lines.push(`- **G (Gobernanza comunicativa)**: ${audit.comprensiaIndex.governance.score ?? 'No disponible'} (cobertura ${audit.comprensiaIndex.governance.coverage}%)`);
  lines.push('');

  if (audit.renderedTelemetry && audit.renderedTelemetry.contrastFailuresMeasured.length > 0) {
    lines.push('## Pares de contraste CSS medidos por debajo de WCAG 2.2');
    for (const c of audit.renderedTelemetry.contrastFailuresMeasured) {
      lines.push(
        `- \`${c.selector}\` («${c.textSample}»): **${c.ratio}:1** (mínimo ${c.requiredRatio}:1) · ${c.fgHex} sobre ${c.bgHex} → sugerencia \`${c.suggestedFg}\``
      );
    }
    lines.push('');
  }

  lines.push('## Cobertura y limitaciones');
  lines.push(`- **Comprobaciones automáticas ejecutadas**: ${audit.coverage.automatedChecksRun.join('; ')}`);
  lines.push(`- **Requiere revisión humana**: ${audit.coverage.manualReviewRequired.join('; ')}`);
  lines.push(`- **No evaluado**: ${audit.coverage.notEvaluated.join('; ')}`);
  lines.push('');
  lines.push('## Hallazgos priorizados');

  for (const f of audit.findings) {
    lines.push(`### [${f.severity.toUpperCase()}] ${f.title}`);
    lines.push(`- **Dimensión**: ${f.universalDimension ?? f.category} · **Clasificación**: ${f.classification} · **Responsable**: ${f.responsibleRole ?? 'developer'} · **Estado**: ${f.status}`);
    lines.push(`- **Descripción**: ${f.description}`);
    lines.push(`- **Recomendación**: ${f.recommendation}`);
    if (mode === 'technical') {
      if (f.selector) lines.push(`- **Selector**: \`${f.selector}\``);
      if (f.originalValue) lines.push(`- **Valor medido**: \`${f.originalValue}\``);
      if (f.codeSuggestion) lines.push(`\n\`\`\`css\n${f.codeSuggestion}\n\`\`\``);
      if (f.standardReferences.length > 0) {
        lines.push(`- **Referencias**: ${f.standardReferences.join(', ')}`);
      }
    }
    lines.push('');
  }

  lines.push('## Limitaciones técnicas y alcance');
  for (const lim of audit.limitations) {
    lines.push(`- ${lim}`);
  }
  return lines.join('\n');
}

export function exportAuditAsCsv(audit: Audit): string {
  const header = [
    'id',
    'dimension',
    'category',
    'severity',
    'classification',
    'verification',
    'responsible_role',
    'status',
    'effort',
    'title',
    'recommendation',
    'selector',
    'standards',
  ].join(',');

  const rows = audit.findings.map((f) =>
    [
      escapeCsv(f.id),
      escapeCsv(f.universalDimension ?? f.category),
      escapeCsv(f.category),
      escapeCsv(f.severity),
      escapeCsv(f.classification),
      escapeCsv(f.verification),
      escapeCsv(f.responsibleRole ?? ''),
      escapeCsv(f.status),
      escapeCsv(f.effort),
      escapeCsv(f.title),
      escapeCsv(f.recommendation),
      escapeCsv(f.selector ?? ''),
      escapeCsv(f.standardReferences.join('; ')),
    ].join(',')
  );

  return [header, ...rows].join('\n');
}

export function exportAuditAsHtml(audit: Audit, mode: 'executive' | 'technical'): string {
  const dimRows = (audit.dimensions ?? [])
    .map(
      (d) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #d5dee6;">${escapeHtml(d.label)}</td>
        <td style="padding:8px;border-bottom:1px solid #d5dee6;text-align:right;">${d.confirmedBarriers}</td>
        <td style="padding:8px;border-bottom:1px solid #d5dee6;text-align:right;">${d.potentialBarriers}</td>
        <td style="padding:8px;border-bottom:1px solid #d5dee6;text-align:right;">${d.criticalBlockers}</td>
        <td style="padding:8px;border-bottom:1px solid #d5dee6;">${escapeHtml(d.evidenceQuality)}</td>
      </tr>`
    )
    .join('');

  const findingsHtml = audit.findings
    .map(
      (f) => `
      <article style="border:1px solid #d5dee6;padding:16px;margin-bottom:14px;background:#ffffff;">
        <p style="font-size:12px;color:#526373;margin:0 0 6px 0;">
          ${escapeHtml(f.severity.toUpperCase())} · ${escapeHtml(f.universalDimension ?? f.category)} · ${escapeHtml(f.classification)} · Rol: ${escapeHtml(f.responsibleRole ?? 'developer')} · Estado: ${escapeHtml(f.status)}
        </p>
        <h3 style="margin:0 0 8px 0;color:#0F2D4A;font-size:17px;">${escapeHtml(f.title)}</h3>
        <p style="margin:0 0 8px 0;">${escapeHtml(f.description)}</p>
        <p style="margin:0;"><strong>Recomendación:</strong> ${escapeHtml(f.recommendation)}</p>
        ${
          mode === 'technical' && f.selector
            ? `<p style="margin:8px 0 0 0;font-family:monospace;font-size:12px;">Selector: ${escapeHtml(f.selector)}</p>`
            : ''
        }
        ${
          mode === 'technical' && f.codeSuggestion
            ? `<pre style="margin:8px 0 0 0;background:#F8F7F2;padding:10px;border:1px solid #d5dee6;font-size:12px;overflow-x:auto;">${escapeHtml(f.codeSuggestion)}</pre>`
            : ''
        }
      </article>`
    )
    .join('');

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Comprensia — Informe ${escapeHtml(audit.pageTitle)}</title>
</head>
<body style="font-family:system-ui,sans-serif;background:#F8F7F2;color:#0F2D4A;max-width:960px;margin:40px auto;padding:0 20px;line-height:1.6;">
  <header style="border-bottom:2px solid #0F2D4A;padding-bottom:16px;margin-bottom:24px;">
    <p style="margin:0;font-size:13px;color:#167D73;font-weight:700;">COMPRENSIA — EL DERECHO A COMPRENDER</p>
    <h1 style="margin:8px 0;">Informe de diagnóstico (${mode === 'executive' ? 'Ejecutivo' : 'Técnico'})</h1>
    <p style="margin:4px 0;font-size:14px;">Origen: ${escapeHtml(audit.targetUrl)} · Fecha: ${escapeHtml(audit.completedAt)}</p>
    <p style="margin:4px 0;font-size:14px;">Alcance: ${escapeHtml(audit.scopeLabel)} · Motor: ${escapeHtml(audit.environment.engineVersion)}</p>
  </header>
  <main>
    ${
      dimRows
        ? `<section aria-labelledby="dim-heading" style="margin-bottom:24px;">
      <h2 id="dim-heading">Matriz de 10 dimensiones</h2>
      <table style="width:100%;border-collapse:collapse;background:#fff;border:1px solid #d5dee6;font-size:13px;">
        <thead><tr style="background:#EEF1F4;text-align:left;"><th style="padding:8px;">Dimensión</th><th style="padding:8px;text-align:right;">Confirmadas</th><th style="padding:8px;text-align:right;">Revisión humana</th><th style="padding:8px;text-align:right;">Bloqueos</th><th style="padding:8px;">Evidencia</th></tr></thead>
        <tbody>${dimRows}</tbody>
      </table>
    </section>`
        : ''
    }
    <section aria-labelledby="idx-heading" style="margin-bottom:24px;">
      <h2 id="idx-heading">Comprensia Index (metodología experimental)</h2>
      <p>${escapeHtml(audit.comprensiaIndex.statusMessage)}</p>
    </section>
    <section aria-labelledby="findings-heading">
      <h2 id="findings-heading">Hallazgos (${audit.findings.length})</h2>
      ${findingsHtml || '<p>No se detectaron incidencias automáticas en el alcance analizado.</p>'}
    </section>
    <section aria-labelledby="limits-heading" style="margin-top:24px;border-top:1px solid #d5dee6;padding-top:16px;">
      <h2 id="limits-heading">Cobertura y limitaciones</h2>
      <p><strong>No evaluado:</strong> ${escapeHtml(audit.coverage.notEvaluated.join('; '))}</p>
      <p>Este informe es un diagnóstico técnico y comunicativo delimitado; no constituye certificación legal.</p>
    </section>
  </main>
</body>
</html>`;
}
