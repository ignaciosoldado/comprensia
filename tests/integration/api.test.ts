import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../../server';
import { inspectRenderedUrlWithChromium, resolveChromeBinary } from '../../src/server/browserEngine';

function withServer(dataDir: string, fn: (baseUrl: string) => Promise<void>) {
  return new Promise<void>((resolve, reject) => {
    const app = createApp({ dataDir });
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', async () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        server.close();
        return reject(new Error('Invalid server address'));
      }
      const baseUrl = `http://127.0.0.1:${addr.port}`;
      try {
        await fn(baseUrl);
        server.close(() => resolve());
      } catch (err) {
        server.close(() => reject(err));
      }
    });
  });
}

test('API integration: health, SSRF block, HTML upload, projects & PATCH persistence, compare, user-tests, language/analyse, and exports', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'comprensia-int-'));
  try {
    await withServer(tmpDir, async (baseUrl) => {
      // Health
      const healthRes = await fetch(`${baseUrl}/api/v1/health`);
      assert.equal(healthRes.status, 200);
      const healthJson = await healthRes.json();
      assert.equal(healthJson.status, 'ok');
      assert.equal(healthJson.persistenceMode, 'local-json-disk');

      // SSRF block on /api/v1/audits (even in rendered mode)
      const ssrfRes = await fetch(`${baseUrl}/api/v1/audits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: 'http://127.0.0.1:3000/secret', mode: 'rendered' }),
      });
      assert.equal(ssrfRes.status, 400);
      const ssrfErr = await ssrfRes.json();
      assert.equal(ssrfErr.code, 'PRIVATE_IP_BLOCKED');

      // HTML Upload audit with 10 dimensions
      const uploadRes = await fetch(`${baseUrl}/api/v1/audits/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'fixture-prueba.html',
          html: '<html lang="es"><head><title>Fixture</title></head><body><h1>Prueba</h1><form><input type="text" /></form></body></html>',
          journeyType: 'contact',
          includeEmployment: true,
        }),
      });
      assert.equal(uploadRes.status, 201);
      const uploadedAudit = await uploadRes.json();
      assert.equal(uploadedAudit.mode, 'uploaded-html');
      assert.equal(uploadedAudit.dimensions.length, 10);
      assert.ok(uploadedAudit.findings.length >= 1);

      // Project creation & attachment + Finding PATCH
      const projRes = await fetch(`${baseUrl}/api/v1/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Proyecto Málaga Demo',
          baseUrl: 'https://example.org',
          sector: 'Tercer Sector',
        }),
      });
      assert.equal(projRes.status, 201);
      const project = await projRes.json();

      const attachRes = await fetch(`${baseUrl}/api/v1/projects/${project.id}/attach`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ auditId: uploadedAudit.id }),
      });
      assert.equal(attachRes.status, 200);

      const firstFindingId = uploadedAudit.findings[0].id;
      const patchRes = await fetch(
        `${baseUrl}/api/v1/audits/${uploadedAudit.id}/findings/${firstFindingId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'accepted', responsibleRole: 'copywriter' }),
        }
      );
      assert.equal(patchRes.status, 200);
      const patched = await patchRes.json();
      assert.equal(patched.status, 'accepted');
      assert.equal(patched.responsibleRole, 'copywriter');

      // Compare Before vs After
      const compareRes = await fetch(`${baseUrl}/api/v1/audits/compare`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beforeAuditId: 'demo-fixture-before',
          afterAuditId: 'demo-fixture-after',
        }),
      });
      assert.equal(compareRes.status, 200);
      const cmp = await compareRes.json();
      assert.ok(cmp.resolvedCount > 0);
      assert.ok(cmp.bytesDelta < 0);

      // Human user test validation & creation
      const badTestRes = await fetch(`${baseUrl}/api/v1/user-tests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: project.id,
          task: 'Solicitar cita',
          audienceDescription: 'Usuarios externos',
          participantCount: 5,
          methodology: 'Pensar en voz alta',
          consentRecorded: false,
          anonymised: true,
        }),
      });
      assert.equal(badTestRes.status, 400);

      const goodTestRes = await fetch(`${baseUrl}/api/v1/user-tests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: project.id,
          task: 'Solicitar cita',
          audienceDescription: 'Usuarios externos anonimizados',
          participantCount: 5,
          methodology: 'Pensar en voz alta',
          completionRate: 80,
          comprehensionScore: 85,
          consentRecorded: true,
          anonymised: true,
        }),
      });
      assert.equal(goodTestRes.status, 201);

      // Language analyse endpoint
      const analyseRes = await fetch(`${baseUrl}/api/v1/language/analyse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: 'Buscamos perfil nativo digital para puesto de trabajo. Responderemos en breve antes del 04/05/2026.',
          includeEmployment: true,
        }),
      });
      assert.equal(analyseRes.status, 200);
      const analyseJson = await analyseRes.json();
      assert.ok(analyseJson.neurodiversityFindings.length >= 1);
      assert.ok(analyseJson.interculturalFindings.length >= 1);
      assert.equal(analyseJson.employmentSummary.isRecruitmentPage, true);

      // Export HTML & CSV & A4 autoprint
      const htmlExport = await fetch(
        `${baseUrl}/api/v1/audits/demo-fixture-before/export?format=html&mode=technical&autoprint=1`
      );
      assert.equal(htmlExport.status, 200);
      const htmlBody = await htmlExport.text();
      assert.match(htmlBody, /Comprensia/);
      assert.match(htmlBody, /@page\s*\{\s*size:\s*A4;/);
      assert.match(htmlBody, /window\.print\(\)/);

      // Multipart document upload (.txt) -> text extraction + deterministic analysis
      const form = new FormData();
      form.append(
        'file',
        new Blob(
          ['El plazo de presentacion finaliza el 20 de enero de 2027. La participacion no tiene coste alguno para las entidades.'],
          { type: 'text/plain' }
        ),
        'convocatoria.txt'
      );
      const docUploadRes = await fetch(`${baseUrl}/api/v1/language/upload`, {
        method: 'POST',
        body: form,
      });
      assert.equal(docUploadRes.status, 200);
      const docUploadJson = await docUploadRes.json();
      assert.equal(docUploadJson.document.fileType, 'txt');
      assert.match(docUploadJson.document.text, /20 de enero de 2027/);
      assert.ok(docUploadJson.analysis.wordCount >= 18);
    });

    // Verify persistence across new createApp instance pointing at same tmpDir
    await withServer(tmpDir, async (baseUrl) => {
      const projRes = await fetch(`${baseUrl}/api/v1/projects`);
      const projData = await projRes.json();
      assert.equal(projData.projects.length, 1);
      assert.equal(projData.projects[0].name, 'Proyecto Málaga Demo');
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Rendered headless Chromium browser engine captures computed CSS contrast, target size, Tab stops, and screenshot on controlled fixture', async () => {
  if (!resolveChromeBinary()) {
    return;
  }

  const fixtureHtml = `<!doctype html>
  <html lang="es">
    <head><title>Fixture Renderizado Chromium</title></head>
    <body style="background:#ffffff;color:#0F2D4A;font-family:sans-serif;margin:0;padding:16px;">
      <main>
        <h1>Trámite de prueba</h1>
        <p id="low-contrast" style="color:#999999;background:#ffffff;">Texto con bajo contraste real</p>
        <form>
          <input id="no-label" type="text" placeholder="Nombre" />
          <button type="submit" style="width:14px;height:14px;padding:0;font-size:10px;">X</button>
        </form>
      </main>
    </body>
  </html>`;

  await new Promise<void>((resolve, reject) => {
    const fixtureServer = http.createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fixtureHtml);
    });
    fixtureServer.listen(0, '127.0.0.1', async () => {
      const addr = fixtureServer.address();
      if (!addr || typeof addr === 'string') {
        fixtureServer.close();
        return reject(new Error('Invalid fixture server'));
      }
      const origin = `http://127.0.0.1:${addr.port}`;
      try {
        const cap = await inspectRenderedUrlWithChromium(`${origin}/`, {
          allowExactLocalOrigin: origin,
          totalTimeoutMs: 20000,
        });
        assert.equal(cap.pageTitle, 'Fixture Renderizado Chromium');
        assert.ok(cap.screenshotDataUrl?.startsWith('data:image/jpeg;base64,'));
        assert.ok(
          cap.telemetry.contrastFailuresMeasured.some(
            (c) => c.fgHex === '#999999' && c.ratio === 2.85
          ),
          'Expected Chromium computed CSS contrast check to measure #999999 on #FFFFFF at 2.85:1'
        );
        assert.ok(cap.telemetry.undersizedTargetsCount >= 1);
        assert.ok(cap.telemetry.unlabelledFormsCount >= 1);
        assert.ok(cap.telemetry.keyboardTabStops >= 1);
        fixtureServer.close(() => resolve());
      } catch (err) {
        fixtureServer.close(() => reject(err));
      }
    });
  });
});
