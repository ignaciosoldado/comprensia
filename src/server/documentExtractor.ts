import * as cheerio from 'cheerio';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const MAX_EXTRACTED_CHARS = 20_000;
const MAX_PDF_PAGES = 40;

export interface ExtractedDocument {
  fileName: string;
  fileType: 'pdf' | 'txt' | 'md' | 'html';
  byteSize: number;
  pageCount: number;
  extractedChars: number;
  truncated: boolean;
  likelyScannedPdf: boolean;
  warnings: string[];
  text: string;
}

export class DocumentExtractionError extends Error {
  code: string;
  userMessage: string;

  constructor(code: string, message: string, userMessage: string) {
    super(message);
    this.code = code;
    this.userMessage = userMessage;
  }
}

function normalizeWhitespace(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/\u0000/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function detectExtension(fileName: string, mimeType: string, buffer: Buffer): 'pdf' | 'txt' | 'md' | 'html' {
  const lower = fileName.toLowerCase();
  const isPdfMagic = buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  if (lower.endsWith('.pdf') || mimeType === 'application/pdf' || isPdfMagic) {
    return 'pdf';
  }
  if (lower.endsWith('.html') || lower.endsWith('.htm') || mimeType === 'text/html') {
    return 'html';
  }
  if (lower.endsWith('.md') || lower.endsWith('.markdown') || mimeType === 'text/markdown') {
    return 'md';
  }
  if (
    lower.endsWith('.txt') ||
    lower.endsWith('.csv') ||
    mimeType.startsWith('text/') ||
    mimeType === 'application/octet-stream'
  ) {
    return 'txt';
  }
  throw new DocumentExtractionError(
    'UNSUPPORTED_FILE_TYPE',
    `Unsupported file extension or mime type: ${fileName} (${mimeType})`,
    'Formato no admitido. Sube un archivo .pdf, .txt, .md o .html (máximo 5 MB).'
  );
}

async function extractPdfText(buffer: Buffer): Promise<{ text: string; totalPages: number; processedPages: number }> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    useWorkerFetch: false,
    verbosity: 0,
  });

  const pdfDoc = await loadingTask.promise;
  try {
    const totalPages = pdfDoc.numPages;
    const pagesToRead = Math.min(totalPages, MAX_PDF_PAGES);
    const pageTexts: string[] = [];

    for (let p = 1; p <= pagesToRead; p++) {
      const page = await pdfDoc.getPage(p);
      const content = await page.getTextContent();
      let pageOut = '';
      let lastY: number | null = null;
      for (const item of content.items as Array<{ str?: string; hasEOL?: boolean; transform?: number[] }>) {
        const chunk = item.str ?? '';
        const y = Array.isArray(item.transform) ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
          pageOut += '\n';
        }
        pageOut += chunk;
        if (item.hasEOL) {
          pageOut += '\n';
        } else if (chunk && !chunk.endsWith(' ')) {
          pageOut += ' ';
        }
        if (y !== null) lastY = y;
      }
      const cleanedPage = normalizeWhitespace(pageOut);
      if (cleanedPage) {
        pageTexts.push(cleanedPage);
      }
    }

    return {
      text: normalizeWhitespace(pageTexts.join('\n\n')),
      totalPages,
      processedPages: pagesToRead,
    };
  } finally {
    await pdfDoc.cleanup().catch(() => {});
    await loadingTask.destroy().catch(() => {});
  }
}

export async function extractDocumentText(params: {
  buffer: Buffer;
  fileName: string;
  mimeType?: string;
}): Promise<ExtractedDocument> {
  const { buffer, fileName, mimeType = '' } = params;
  if (!buffer || buffer.length === 0) {
    throw new DocumentExtractionError(
      'EMPTY_FILE',
      'Uploaded file is empty',
      'El archivo seleccionado está vacío.'
    );
  }
  if (buffer.length > MAX_DOCUMENT_BYTES) {
    throw new DocumentExtractionError(
      'FILE_TOO_LARGE',
      `Uploaded file exceeds ${MAX_DOCUMENT_BYTES} bytes`,
      'El archivo supera el límite de 5 MB.'
    );
  }

  const safeName = fileName.replace(/[^a-zA-Z0-9._\-\s]/g, '_').slice(0, 140) || 'documento';
  const fileType = detectExtension(safeName, mimeType, buffer);
  const warnings: string[] = [];
  let pageCount = 1;
  let likelyScannedPdf = false;
  let rawText = '';

  if (fileType === 'pdf') {
    try {
      const pdfResult = await extractPdfText(buffer);
      pageCount = pdfResult.totalPages;
      rawText = pdfResult.text;
      if (pdfResult.totalPages > pdfResult.processedPages) {
        warnings.push(
          `El documento tiene ${pdfResult.totalPages} páginas; se han procesado las primeras ${pdfResult.processedPages} páginas para mantener la respuesta ágil.`
        );
      }
      if (rawText.length < 15) {
        likelyScannedPdf = true;
        warnings.push(
          'No se detectó capa de texto seleccionable en este PDF (posible documento escaneado como imagen). Comprensia no inventa texto no extraíble.'
        );
      }
    } catch {
      throw new DocumentExtractionError(
        'PDF_PARSE_FAILED',
        'Could not parse PDF stream cleanly',
        'No se pudo leer este PDF. Comprueba que no esté cifrado con contraseña o dañado.'
      );
    }
  } else if (fileType === 'html') {
    const htmlStr = buffer.toString('utf8');
    const $ = cheerio.load(htmlStr);
    $('script, style, noscript, svg').remove();
    rawText = normalizeWhitespace($('body').text() || $.root().text());
  } else {
    const textStr = buffer.toString('utf8');
    if (textStr.includes('\uFFFD') && buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
      throw new DocumentExtractionError(
        'PDF_MISMATCH',
        'Binary PDF uploaded with wrong extension',
        'El archivo parece binario y no texto plano válido.'
      );
    }
    rawText = normalizeWhitespace(textStr);
  }

  const truncated = rawText.length > MAX_EXTRACTED_CHARS;
  const text = truncated ? rawText.slice(0, MAX_EXTRACTED_CHARS) : rawText;
  if (truncated) {
    warnings.push(
      `Texto recortado a ${MAX_EXTRACTED_CHARS.toLocaleString('es-ES')} caracteres para el análisis lingüístico.`
    );
  }

  return {
    fileName: safeName,
    fileType,
    byteSize: buffer.length,
    pageCount,
    extractedChars: text.length,
    truncated,
    likelyScannedPdf,
    warnings,
    text,
  };
}
