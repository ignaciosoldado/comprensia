import React, { useEffect, useState } from 'react';
import { AccessProvider } from './client/context/AccessContext';
import { AuthProvider } from './client/context/AuthContext';
import { ErrorBoundary } from './client/components/ErrorBoundary';
import { I18nProvider } from './client/i18n/I18nContext';
import { Layout, type AppRoute } from './client/components/Layout';
import { HomePage } from './client/pages/HomePage';
import { DemoPage } from './client/pages/DemoPage';
import { AuditPage } from './client/pages/AuditPage';
import { ReportPage } from './client/pages/ReportPage';
import { LanguagePage } from './client/pages/LanguagePage';
import { ProjectsPage } from './client/pages/ProjectsPage';
import { AccessPage } from './client/pages/AccessPage';
import { ImpactPage } from './client/pages/ImpactPage';
import { GovernancePage } from './client/pages/GovernancePage';
import { StandardsPage } from './client/pages/StandardsPage';
import { DemoDayPage } from './client/pages/DemoDayPage';
import { PilotPage } from './client/pages/PilotPage';
import {
  AccessibilityStatementPage,
  EvidencePage,
  MethodologyPage,
  PrivacyPage,
  TermsPage,
} from './client/pages/InfoPages';

const VALID_ROUTES = new Set<AppRoute>([
  '/',
  '/audit',
  '/report',
  '/language',
  '/projects',
  '/access',
  '/impact',
  '/governance',
  '/demo',
  '/demoday',
  '/pilot',
  '/methodology',
  '/standards',
  '/evidence',
  '/privacy',
  '/accessibility',
  '/terms',
]);

function parseLocation(): {
  route: AppRoute;
  auditUrl: string;
  reportId: string;
  reportMode: 'executive' | 'technical';
} {
  if (typeof window === 'undefined') {
    return { route: '/', auditUrl: '', reportId: '', reportMode: 'executive' };
  }
  const path = window.location.pathname as AppRoute;
  const params = new URLSearchParams(window.location.search);
  const route = VALID_ROUTES.has(path) ? path : '/';
  return {
    route,
    auditUrl: params.get('url') || '',
    reportId: params.get('id') || '',
    reportMode: params.get('mode') === 'technical' ? 'technical' : 'executive',
  };
}

function AppContent() {
  const [loc, setLoc] = useState(parseLocation);

  useEffect(() => {
    const onPop = () => setLoc(parseLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (to: AppRoute, query = '') => {
    const nextUrl = `${to}${query}`;
    window.history.pushState({}, '', nextUrl);
    setLoc(parseLocation());
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <Layout route={loc.route} navigate={navigate}>
      {loc.route === '/' && <HomePage navigate={navigate} />}
      {loc.route === '/demo' && <DemoPage navigate={navigate} />}
      {loc.route === '/audit' && <AuditPage initialUrl={loc.auditUrl} navigate={navigate} />}
      {loc.route === '/report' && (
        <ReportPage auditId={loc.reportId} initialMode={loc.reportMode} navigate={navigate} />
      )}
      {loc.route === '/language' && <LanguagePage />}
      {loc.route === '/projects' && <ProjectsPage navigate={navigate} />}
      {loc.route === '/access' && <AccessPage />}
      {loc.route === '/impact' && <ImpactPage />}
      {loc.route === '/governance' && <GovernancePage />}
      {loc.route === '/standards' && <StandardsPage />}
      {loc.route === '/demoday' && <DemoDayPage navigate={navigate} />}
      {loc.route === '/pilot' && <PilotPage />}
      {loc.route === '/methodology' && <MethodologyPage />}
      {loc.route === '/evidence' && <EvidencePage />}
      {loc.route === '/accessibility' && <AccessibilityStatementPage />}
      {loc.route === '/privacy' && <PrivacyPage />}
      {loc.route === '/terms' && <TermsPage />}
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <AuthProvider>
          <AccessProvider>
            <AppContent />
          </AccessProvider>
        </AuthProvider>
      </I18nProvider>
    </ErrorBoundary>
  );
}
