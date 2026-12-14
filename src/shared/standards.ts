import type { StandardReference } from './types';

export const STANDARDS_REGISTRY: StandardReference[] = [
  {
    id: 'wcag-2-2',
    title: 'Web Content Accessibility Guidelines (WCAG) 2.2',
    issuer: 'W3C',
    jurisdiction: 'International',
    type: 'technical-standard',
    version: '2.2 (W3C Recommendation)',
    publicationDate: '2023-10-05',
    url: 'https://www.w3.org/TR/WCAG22/',
    applicabilityNotes:
      'Technical recommendation defining success criteria (A, AA, AAA). Automated tooling detects only a subset of criteria; human testing is required.',
    lastVerified: '2026-12-11',
  },
  {
    id: 'en-301-549',
    title: 'EN 301 549 V4.1.1 — Accessibility requirements for ICT products and services',
    issuer: 'CEN / CENELEC / ETSI',
    jurisdiction: 'European Union',
    type: 'technical-standard',
    version: 'V4.1.1 (2026-09)',
    publicationDate: '2026-09',
    url: 'https://www.etsi.org/standards',
    applicabilityNotes:
      'Published ETSI edition verified as V4.1.1 (2026-09). Verify separately whether a given edition is formally cited/harmonised in the Official Journal for a specific directive.',
    lastVerified: '2026-12-11',
  },
  {
    id: 'dir-2019-882',
    title: 'Directive (EU) 2019/882 — European Accessibility Act (EAA)',
    issuer: 'European Parliament and Council',
    jurisdiction: 'European Union',
    type: 'directive',
    publicationDate: '2019-04-17',
    effectiveDate: '2025-06-28',
    url: 'https://eur-lex.europa.eu/eli/dir/2019/882/oj',
    applicabilityNotes:
      'Applies to specified products and consumer services (e.g., e-commerce, consumer banking, transport, telecoms, e-books). Includes microenterprise service exemptions; not a blanket rule for every website.',
    lastVerified: '2026-12-11',
  },
  {
    id: 'ley-11-2023',
    title: 'Ley 11/2023, de 8 de mayo (transposición Directiva (UE) 2019/882)',
    issuer: 'Jefatura del Estado (España)',
    jurisdiction: 'Spain',
    type: 'law',
    publicationDate: '2023-05-09',
    effectiveDate: '2025-06-28',
    url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2023-11022',
    applicabilityNotes:
      'Transposes EAA in Title I with specific scope (Art. 2), microenterprise exemptions (Art. 3), and transitional provisions. Requires entity-level verification.',
    lastVerified: '2026-12-11',
  },
  {
    id: 'dir-2016-2102',
    title: 'Directive (EU) 2016/2102 — Public Sector Web Accessibility',
    issuer: 'European Parliament and Council',
    jurisdiction: 'European Union',
    type: 'directive',
    publicationDate: '2016-10-26',
    url: 'https://eur-lex.europa.eu/eli/dir/2016/2102/oj',
    applicabilityNotes:
      'Governs websites and mobile applications of public-sector bodies across the EU.',
    lastVerified: '2026-12-11',
  },
  {
    id: 'rd-1112-2018',
    title: 'Real Decreto 1112/2018, de 7 de septiembre',
    issuer: 'Ministerio de Política Territorial y Función Pública (España)',
    jurisdiction: 'Spain',
    type: 'regulation',
    publicationDate: '2018-09-19',
    url: 'https://www.boe.es/eli/es/rd/2018/09/07/1112',
    applicabilityNotes:
      'Regulates accessibility of websites and mobile applications of Spanish public-sector entities within its statutory scope.',
    lastVerified: '2026-12-11',
  },
  {
    id: 'rd-193-2023',
    title: 'Real Decreto 193/2023 — Condiciones básicas de accesibilidad y no discriminación',
    issuer: 'Ministerio de Derechos Sociales y Agenda 2030 (España)',
    jurisdiction: 'Spain',
    type: 'regulation',
    publicationDate: '2023-03-22',
    url: 'https://www.boe.es/eli/es/rd/2023/03/21/193',
    applicabilityNotes:
      'Addresses basic accessibility conditions for goods and services available to the public in Spain, including web/mobile provisions within scope.',
    lastVerified: '2026-12-11',
  },
  {
    id: 'rd-707-2026',
    title: 'Real Decreto 707/2026, de 2 de septiembre — Reglamento de accesibilidad cognitiva',
    issuer: 'Gobierno de España',
    jurisdiction: 'Spain',
    type: 'regulation',
    publicationDate: '2026-09-03',
    effectiveDate: '2027-01-02',
    url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2026-18509',
    applicabilityNotes:
      'Published in BOE on 3 September 2026; enters into force on 2 January 2027. Covers cognitive accessibility across textual/non-textual content, documents, forms, multimedia, consent, identification, and digital processes within scope. Not every entity is automatically obligated without analysing scope and exemptions.',
    lastVerified: '2026-12-11',
  },
  {
    id: 'gdpr-2016-679',
    title: 'Regulation (EU) 2016/679 — General Data Protection Regulation (GDPR)',
    issuer: 'European Parliament and Council',
    jurisdiction: 'European Union / EEA',
    type: 'regulation',
    publicationDate: '2016-04-27',
    effectiveDate: '2018-05-25',
    url: 'https://eur-lex.europa.eu/eli/reg/2016/679/oj',
    applicabilityNotes:
      'Baseline privacy regulation for personal data processing, transparency notices, consent clarity, and data minimisation.',
    lastVerified: '2026-12-11',
  },
  {
    id: 'eu-ai-act-2024-1689',
    title: 'Regulation (EU) 2024/1689 — Artificial Intelligence Act',
    issuer: 'European Parliament and Council',
    jurisdiction: 'European Union',
    type: 'regulation',
    publicationDate: '2024-07-12',
    url: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj',
    applicabilityNotes:
      'Staged application dates (including Art. 4 AI literacy and transparency duties). Editorial assistance is not automatically high-risk; automated eligibility decisions require dedicated legal classification.',
    lastVerified: '2026-12-11',
  },
  {
    id: 'iso-24495-1',
    title: 'ISO 24495-1:2023 — Plain language — Part 1: Governing principles and guidelines',
    issuer: 'ISO',
    jurisdiction: 'International',
    type: 'standard',
    version: '2023',
    url: 'https://www.iso.org/standard/78907.html',
    applicabilityNotes:
      'Methodological reference for reader-centred plain language (find, understand, use). Used as guidance; not an automated certification.',
    lastVerified: '2026-12-11',
  },
  {
    id: 'iso-24495-2',
    title: 'ISO 24495-2:2025 — Plain language — Part 2: Legal communication',
    issuer: 'ISO',
    jurisdiction: 'International',
    type: 'standard',
    version: '2025',
    url: 'https://www.iso.org/standards',
    applicabilityNotes:
      'Extends plain-language principles specifically to legal and contractual communication.',
    lastVerified: '2026-12-11',
  },
  {
    id: 'une-153101-ex',
    title: 'UNE 153101:2018 EX — Lectura Fácil. Pautas y recomendaciones',
    issuer: 'UNE (España)',
    jurisdiction: 'Spain',
    type: 'standard',
    version: '2018 EX',
    url: 'https://www.une.org/',
    applicabilityNotes:
      'Experimental Spanish standard for creating and validating Easy Read materials with target user groups. AI drafts must never be labelled as validated Easy Read.',
    lastVerified: '2026-12-11',
  },
  {
    id: 'w3c-coga',
    title: 'W3C COGA — Making Content Usable for People with Cognitive and Learning Disabilities',
    issuer: 'W3C',
    jurisdiction: 'International',
    type: 'guideline',
    url: 'https://www.w3.org/TR/coga-usable/',
    applicabilityNotes:
      'W3C Working Group Note offering design patterns for cognitive accessibility beyond WCAG minimums; not a standalone conformance standard.',
    lastVerified: '2026-12-11',
  },
  {
    id: 'w3c-wsg',
    title: 'W3C Web Sustainability Guidelines (WSG)',
    issuer: 'W3C Sustainable Web Design Community Group',
    jurisdiction: 'International',
    type: 'draft-guideline',
    url: 'https://w3c.github.io/sustyweb/',
    applicabilityNotes:
      'Published as a W3C Group Note Draft; serves as a technical reference for digital sustainability practices, not a statutory mandate.',
    lastVerified: '2026-12-11',
  },
];

export interface ApplicabilityInput {
  country: 'ES' | 'EU_OTHER' | 'NON_EU';
  sector: 'public' | 'private' | 'nonprofit';
  employeesUnder10AndTurnoverUnder2M: boolean;
  offersEcommerceOrConsumerService: boolean;
  offersBankingOrTransportOrTelecom: boolean;
  hasPublicFundingRequirements: boolean;
  processesPersonalDataOrUsesCookies: boolean;
  usesAiInUserDecisions: boolean;
}

export interface ApplicabilityMatch {
  standardId: string;
  title: string;
  relevance: 'likely-relevant' | 'check-scope' | 'good-practice';
  reason: string;
  questionsForLegalReview: string[];
}

export interface ApplicabilityResult {
  disclaimer: string;
  matches: ApplicabilityMatch[];
}

export function evaluateLegalApplicability(
  input: ApplicabilityInput
): ApplicabilityResult {
  const matches: ApplicabilityMatch[] = [];

  if (input.sector === 'public' && input.country === 'ES') {
    matches.push({
      standardId: 'rd-1112-2018',
      title: 'Real Decreto 1112/2018 y Directiva (UE) 2016/2102',
      relevance: 'likely-relevant',
      reason: 'Public-sector websites and mobile apps in Spain fall under RD 1112/2018 within its statutory scope.',
      questionsForLegalReview: [
        'Is the entity classified as a public-sector body or assimilated organism under Art. 2?',
        'Is an up-to-date accessibility statement published and maintained?',
      ],
    });
  } else if (input.sector === 'public' && input.country === 'EU_OTHER') {
    matches.push({
      standardId: 'dir-2016-2102',
      title: 'Directive (EU) 2016/2102',
      relevance: 'likely-relevant',
      reason: 'EU public-sector bodies are governed by national transpositions of Directive (EU) 2016/2102.',
      questionsForLegalReview: [
        'Which national transposition instrument applies in your Member State?',
      ],
    });
  }

  if (
    input.country !== 'NON_EU' &&
    (input.offersEcommerceOrConsumerService || input.offersBankingOrTransportOrTelecom)
  ) {
    const isMicroExempt =
      input.sector === 'private' &&
      input.employeesUnder10AndTurnoverUnder2M &&
      !input.offersBankingOrTransportOrTelecom;

    matches.push({
      standardId: input.country === 'ES' ? 'ley-11-2023' : 'dir-2019-882',
      title:
        input.country === 'ES'
          ? 'Ley 11/2023 (transposición EAA / Directiva (UE) 2019/882)'
          : 'Directive (EU) 2019/882 (European Accessibility Act)',
      relevance: isMicroExempt ? 'check-scope' : 'likely-relevant',
      reason: isMicroExempt
        ? 'Microenterprises providing services may qualify for an exemption under Art. 3, though product rules and other national norms may still apply.'
        : 'Consumer-facing digital services in specified categories (e-commerce, banking, transport, telecoms, e-books) fall within scope subject to transitional dates.',
      questionsForLegalReview: [
        'Does the specific digital service match the exact list in Art. 2?',
        'Do microenterprise thresholds or disproportionate-burden exemptions apply?',
      ],
    });
  }

  if (input.country === 'ES') {
    matches.push({
      standardId: 'rd-707-2026',
      title: 'Real Decreto 707/2026 — Accesibilidad cognitiva (en vigor 2 de enero de 2027)',
      relevance:
        input.sector === 'public' || input.offersEcommerceOrConsumerService
          ? 'likely-relevant'
          : 'check-scope',
      reason:
        'Published in BOE on 3 September 2026 and entering into force on 2 January 2027; covers cognitive accessibility of content, forms, consent, and digital processes within its scope.',
      questionsForLegalReview: [
        'Verify article-by-article applicability, transitional periods, and entity scope in the consolidated BOE text.',
      ],
    });

    if (input.offersEcommerceOrConsumerService) {
      matches.push({
        standardId: 'rd-193-2023',
        title: 'Real Decreto 193/2023 — Bienes y servicios a disposición del público',
        relevance: 'check-scope',
        reason: 'Contains public-facing goods and services accessibility rules in Spain.',
        questionsForLegalReview: [
          'Confirm whether the organisation provides public-facing services covered by RD 193/2023.',
        ],
      });
    }
  }

  if (input.hasPublicFundingRequirements) {
    matches.push({
      standardId: 'wcag-2-2',
      title: 'Condiciones contractuales / subvenciones + WCAG 2.2 / ISO 24495-1',
      relevance: 'likely-relevant',
      reason: 'Public grants and procurement specifications frequently mandate WCAG 2.2 AA or clear-language deliverables.',
      questionsForLegalReview: [
        'Review specific grant terms or public tender clauses for accessibility and plain-language requirements.',
      ],
    });
  }

  if (input.processesPersonalDataOrUsesCookies && input.country !== 'NON_EU') {
    matches.push({
      standardId: 'gdpr-2016-679',
      title: 'RGPD — Reglamento (UE) 2016/679 (transparencia y consentimiento comprensible)',
      relevance: 'likely-relevant',
      reason: 'Art. 12 GDPR requires privacy notices and consent communications to be concise, transparent, intelligible, and written in clear and plain language.',
      questionsForLegalReview: [
        'Are privacy notices, cookie banners, and refusal paths equally clear and prominent?',
      ],
    });
  }

  if (input.usesAiInUserDecisions && input.country !== 'NON_EU') {
    matches.push({
      standardId: 'eu-ai-act-2024-1689',
      title: 'Reglamento (UE) 2024/1689 — Reglamento de IA',
      relevance: 'check-scope',
      reason: 'Depending on whether AI assists editorial work or influences eligibility/access to services, transparency, AI literacy (Art. 4), or high-risk obligations may apply.',
      questionsForLegalReview: [
        'Classify deployer vs provider role and check whether any decision impacts access to essential services or employment.',
      ],
    });
  }

  matches.push({
    standardId: 'iso-24495-1',
    title: 'ISO 24495-1:2023 & W3C COGA',
    relevance: 'good-practice',
    reason: 'International methodological references for clear, findable, understandable communication and cognitive usability.',
    questionsForLegalReview: [
      'Adopt as editorial quality baseline even where statutory mandates do not apply.',
    ],
  });

  return {
    disclaimer:
      'This is general informational guidance, not legal advice or a determination of compliance.',
    matches,
  };
}
