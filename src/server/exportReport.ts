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

export function exportAuditAsHtml(
  audit: Audit,
  mode: 'executive' | 'technical',
  options: { autoPrint?: boolean } = {}
): string {
  const criticalCount = audit.findings.filter(
    (f) => f.severity === 'critical' || f.severity === 'serious'
  ).length;

  const roleGroups = new Map<string, number>();
  for (const f of audit.findings) {
    const role = f.responsibleRole ?? 'developer';
    roleGroups.set(role, (roleGroups.get(role) ?? 0) + 1);
  }
  const roleSummaryRows = Array.from(roleGroups.entries())
    .sort((a, b) => b[1] - a[1])
    .map(
      ([role, count]) =>
        `<tr><td style="padding:7px 8px;border-bottom:1px solid #d5dee6;">${escapeHtml(role)}</td><td style="padding:7px 8px;border-bottom:1px solid #d5dee6;text-align:right;font-family:monospace;">${count}</td></tr>`
    )
    .join('');

  const dimRows = (audit.dimensions ?? [])
    .map(
      (d) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #d5dee6;">${escapeHtml(d.label)}</td>
        <td style="padding:8px;border-bottom:1px solid #d5dee6;text-align:right;font-family:monospace;">${d.confirmedBarriers}</td>
        <td style="padding:8px;border-bottom:1px solid #d5dee6;text-align:right;font-family:monospace;">${d.potentialBarriers}</td>
        <td style="padding:8px;border-bottom:1px solid #d5dee6;text-align:right;font-family:monospace;">${d.criticalBlockers}</td>
        <td style="padding:8px;border-bottom:1px solid #d5dee6;">${escapeHtml(d.evidenceQuality)}</td>
      </tr>`
    )
    .join('');

  const contrastRows = (audit.renderedTelemetry?.contrastFailuresMeasured ?? [])
    .slice(0, 12)
    .map(
      (c) => `
      <tr>
        <td style="padding:7px 8px;border-bottom:1px solid #d5dee6;font-family:monospace;font-size:11px;">${escapeHtml(c.selector)}</td>
        <td style="padding:7px 8px;border-bottom:1px solid #d5dee6;">
          <span style="display:inline-block;width:12px;height:12px;background:${escapeHtml(c.fgHex)};border:1px solid #0F2D4A;vertical-align:middle;margin-right:4px;"></span>
          <code>${escapeHtml(c.fgHex)}</code> sobre <code>${escapeHtml(c.bgHex)}</code>
        </td>
        <td style="padding:7px 8px;border-bottom:1px solid #d5dee6;text-align:right;font-family:monospace;">${c.ratio}:1 (min ${c.requiredRatio}:1)</td>
        <td style="padding:7px 8px;border-bottom:1px solid #d5dee6;font-family:monospace;">${escapeHtml(c.suggestedFg)}</td>
      </tr>`
    )
    .join('');

  const findingsHtml = audit.findings
    .map(
      (f) => `
      <article class="avoid-break" style="border:1px solid #d5dee6;padding:14px 16px;margin-bottom:12px;background:#ffffff;border-radius:6px;">
        <p style="font-size:11px;color:#526373;margin:0 0 6px 0;">
          ${escapeHtml(f.severity.toUpperCase())} · ${escapeHtml(f.universalDimension ?? f.category)} · ${escapeHtml(f.classification)} · Rol: ${escapeHtml(f.responsibleRole ?? 'developer')} · Estado: ${escapeHtml(f.status)}
        </p>
        <h3 style="margin:0 0 6px 0;color:#0F2D4A;font-size:16px;">${escapeHtml(f.title)}</h3>
        <p style="margin:0 0 6px 0;font-size:13px;">${escapeHtml(f.description)}</p>
        <p style="margin:0;font-size:13px;"><strong>Recomendación:</strong> ${escapeHtml(f.recommendation)}</p>
        ${
          mode === 'technical' && f.selector
            ? `<p style="margin:6px 0 0 0;font-family:monospace;font-size:11px;color:#3D4F60;">Selector: ${escapeHtml(f.selector)}</p>`
            : ''
        }
        ${
          mode === 'technical' && f.codeSuggestion
            ? `<pre style="margin:8px 0 0 0;background:#F8F7F2;padding:8px 10px;border:1px solid #d5dee6;font-size:11px;overflow-x:auto;white-space:pre-wrap;">${escapeHtml(f.codeSuggestion)}</pre>`
            : ''
        }
      </article>`
    )
    .join('');

  const safeScreenshot =
    audit.screenshotDataUrl && audit.screenshotDataUrl.startsWith('data:image/')
      ? `<section class="avoid-break" style="margin-bottom:22px;">
          <h2 style="font-size:16px;margin:0 0 8px 0;">Captura visual inspeccionada</h2>
          <img src="${audit.screenshotDataUrl}" alt="Captura del viewport analizado" style="max-width:100%;max-height:360px;object-fit:contain;border:1px solid #d5dee6;border-radius:6px;" />
        </section>`
      : '';

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Comprensia — Informe Ejecutivo ${escapeHtml(audit.pageTitle)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    body { font-family: system-ui, -apple-system, sans-serif; background: #F8F7F2; color: #0F2D4A; max-width: 960px; margin: 32px auto; padding: 0 20px; line-height: 1.55; }
    .avoid-break { break-inside: avoid; page-break-inside: avoid; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
    .kpi-box { background: #fff; border: 1px solid #d5dee6; padding: 10px 12px; border-radius: 6px; }
    .kpi-label { font-size: 11px; color: #526373; margin: 0 0 4px 0; }
    .kpi-val { font-size: 18px; font-weight: 700; margin: 0; font-family: ui-monospace, monospace; }
    .print-bar { background: #0F2D4A; color: #fff; padding: 10px 16px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; font-size: 13px; }
    .print-btn { background: #167D73; color: #fff; border: none; padding: 8px 14px; border-radius: 6px; font-weight: 600; cursor: pointer; }
    @media print {
      body { background: #ffffff !important; margin: 0; padding: 0; max-width: none; }
      .print-bar { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="print-bar">
    <span>Vista ejecutiva lista para A4 · Usa «Guardar como PDF» en el cuadro de impresión</span>
    <button type="button" class="print-btn" onclick="window.print()">Imprimir / Guardar PDF</button>
  </div>
  <header style="border-bottom:2px solid #0F2D4A;padding-bottom:16px;margin-bottom:22px;">
    <p style="margin:0;font-size:12px;color:#167D73;font-weight:700;letter-spacing:0.04em;">COMPRENSIA — EL DERECHO A COMPRENDER · ignaciosoldado.eu</p>
    <h1 style="margin:8px 0 6px 0;font-size:24px;">Informe de diagnóstico (${mode === 'executive' ? 'Ejecutivo' : 'Técnico'})</h1>
    <p style="margin:3px 0;font-size:13px;"><strong>Destino:</strong> ${escapeHtml(audit.targetUrl)} · <strong>Fecha:</strong> ${escapeHtml(audit.completedAt)}</p>
    <p style="margin:3px 0;font-size:13px;"><strong>Alcance:</strong> ${escapeHtml(audit.scopeLabel)} · <strong>Motor:</strong> ${escapeHtml(audit.environment.engineVersion)}</p>
  </header>
  <main>
    <div class="kpi-grid avoid-break">
      <div class="kpi-box"><p class="kpi-label">Hallazgos totales</p><p class="kpi-val">${audit.findings.length}</p></div>
      <div class="kpi-box"><p class="kpi-label">Críticos / serios</p><p class="kpi-val">${criticalCount}</p></div>
      <div class="kpi-box"><p class="kpi-label">Transferencia</p><p class="kpi-val">${(audit.assets.totalTransferBytes / 1024).toFixed(1)} KB</p></div>
      <div class="kpi-box"><p class="kpi-label">Pal. / frase</p><p class="kpi-val">${audit.languageSummary.avgWordsPerSentence}</p></div>
    </div>
    ${safeScreenshot}
    ${
      dimRows
        ? `<section class="avoid-break" aria-labelledby="dim-heading" style="margin-bottom:22px;">
      <h2 id="dim-heading" style="font-size:16px;margin:0 0 8px 0;">Matriz de 10 dimensiones</h2>
      <table style="width:100%;border-collapse:collapse;background:#fff;border:1px solid #d5dee6;font-size:12px;">
        <thead><tr style="background:#EEF1F4;text-align:left;"><th style="padding:8px;">Dimensión</th><th style="padding:8px;text-align:right;">Confirmadas</th><th style="padding:8px;text-align:right;">Revisión humana</th><th style="padding:8px;text-align:right;">Bloqueos</th><th style="padding:8px;">Evidencia</th></tr></thead>
        <tbody>${dimRows}</tbody>
      </table>
    </section>`
        : ''
    }
    ${
      contrastRows
        ? `<section class="avoid-break" style="margin-bottom:22px;">
      <h2 style="font-size:16px;margin:0 0 8px 0;">Contraste CSS medido por debajo de WCAG 2.2</h2>
      <table style="width:100%;border-collapse:collapse;background:#fff;border:1px solid #d5dee6;font-size:12px;">
        <thead><tr style="background:#EEF1F4;text-align:left;"><th style="padding:7px 8px;">Selector</th><th style="padding:7px 8px;">Colores</th><th style="padding:7px 8px;text-align:right;">Ratio</th><th style="padding:7px 8px;">Sugerencia</th></tr></thead>
        <tbody>${contrastRows}</tbody>
      </table>
    </section>`
        : ''
    }
    ${
      roleSummaryRows
        ? `<section class="avoid-break" style="margin-bottom:22px;">
      <h2 style="font-size:16px;margin:0 0 8px 0;">Distribución por equipo responsable</h2>
      <table style="width:100%;max-width:420px;border-collapse:collapse;background:#fff;border:1px solid #d5dee6;font-size:12px;">
        <thead><tr style="background:#EEF1F4;text-align:left;"><th style="padding:7px 8px;">Rol</th><th style="padding:7px 8px;text-align:right;">Incidencias</th></tr></thead>
        <tbody>${roleSummaryRows}</tbody>
      </table>
    </section>`
        : ''
    }
    <section class="avoid-break" aria-labelledby="idx-heading" style="margin-bottom:20px;">
      <h2 id="idx-heading" style="font-size:16px;margin:0 0 6px 0;">Comprensia Index (metodología experimental)</h2>
      <p style="font-size:13px;margin:0;">${escapeHtml(audit.comprensiaIndex.statusMessage)}</p>
    </section>
    <section aria-labelledby="findings-heading">
      <h2 id="findings-heading" style="font-size:16px;margin:0 0 10px 0;">Hallazgos (${audit.findings.length})</h2>
      ${findingsHtml || '<p>No se detectaron incidencias automáticas en el alcance analizado.</p>'}
    </section>
    <section class="avoid-break" aria-labelledby="limits-heading" style="margin-top:24px;border-top:1px solid #d5dee6;padding-top:14px;font-size:12px;">
      <h2 id="limits-heading" style="font-size:15px;margin:0 0 6px 0;">Cobertura y limitaciones</h2>
      <p style="margin:4px 0;"><strong>No evaluado:</strong> ${escapeHtml(audit.coverage.notEvaluated.join('; '))}</p>
      <p style="margin:4px 0;">Este informe es un diagnóstico técnico y comunicativo delimitado; no constituye certificación legal ni auditoría integral.</p>
    </section>
  </main>
  ${options.autoPrint ? '<script>window.addEventListener("load", () => { setTimeout(() => window.print(), 250); });</script>' : ''}
</body>
</html>`;
}
