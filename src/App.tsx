import { Suspense, lazy, useCallback, useMemo, useState } from 'react';
import {
  ArcVisualizationMode,
  GlobeLensMode,
  MethodologyId,
  PensionEntity,
  PlanType,
  PrimaryTab,
  SponsorType,
  ViewMode,
} from './types/pension';
import {
  loadStoredDataset,
  resetStoredDataset,
  saveDatasetToStorage,
} from './utils/dataIO';
import { TopNavHeader } from './components/layout/TopNavHeader';
import { TimelineDock } from './components/layout/TimelineDock';
import { PensionGlobe3D } from './components/globe/PensionGlobe3D';
import { CountrySelectorRail } from './components/globe/CountrySelectorRail';
import { EntityDetailPanel } from './components/globe/EntityDetailPanel';
import { MobileCockpitOverlay } from './components/globe/MobileCockpitOverlay';

const Top50AndTypesView = lazy(() =>
  import('./components/views/Top50AndTypesView').then((m) => ({
    default: m.Top50AndTypesView,
  })),
);
const ComparisonView = lazy(() =>
  import('./components/views/ComparisonView').then((m) => ({ default: m.ComparisonView })),
);
const TrendsView = lazy(() =>
  import('./components/views/TrendsView').then((m) => ({ default: m.TrendsView })),
);
const DataWorkbenchView = lazy(() =>
  import('./components/views/DataWorkbenchView').then((m) => ({ default: m.DataWorkbenchView })),
);
const MethodologiesView = lazy(() =>
  import('./components/views/MethodologiesView').then((m) => ({ default: m.MethodologiesView })),
);
const MultiAssetStrategiesView = lazy(() =>
  import('./components/views/MultiAssetStrategiesView').then((m) => ({
    default: m.MultiAssetStrategiesView,
  })),
);

export function App() {
  const [entities, setEntities] = useState<PensionEntity[]>(() => loadStoredDataset());
  const [primaryTab, setPrimaryTab] = useState<PrimaryTab>('panorama');
  const [activeView, setActiveView] = useState<ViewMode>('cockpit');
  const [activeMethodology, setActiveMethodology] = useState<MethodologyId>('TPA');
  const [selectedCountryId, setSelectedCountryId] = useState<string>('GLOBAL');
  const [selectedEntityId, setSelectedEntityId] = useState<string>('USA_MACRO');
  const [currentYear, setCurrentYear] = useState<number>(2025);
  const [arcMode, setArcMode] = useState<ArcVisualizationMode>('weight');
  const [globeLens, setGlobeLens] = useState<GlobeLensMode>('countries');
  const [sponsorFilter, setSponsorFilter] = useState<'ALL' | SponsorType>('ALL');
  const [planFilter, setPlanFilter] = useState<'ALL' | PlanType>('ALL');
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [resetSignal, setResetSignal] = useState<number>(0);

  const selectedEntity = useMemo(() => {
    if (selectedCountryId === 'GLOBAL') return null;
    return (
      entities.find((e) => e.id === selectedEntityId) ||
      entities.find((e) => e.countryId === selectedCountryId) ||
      null
    );
  }, [entities, selectedCountryId, selectedEntityId]);

  const handleSelectGlobal = useCallback(() => {
    setSelectedCountryId('GLOBAL');
  }, []);

  const handleSelectCountry = useCallback(
    (countryId: string) => {
      setSelectedCountryId(countryId);
      const firstFlagship = entities
        .filter((e) => e.countryId === countryId && e.level === 'institution')
        .sort((a, b) => (a.top50Rank ?? 999) - (b.top50Rank ?? 999))[0];
      const macro = entities.find(
        (e) => e.countryId === countryId && e.level === 'country',
      );
      if (firstFlagship) {
        setSelectedEntityId(firstFlagship.id);
      } else if (macro) {
        setSelectedEntityId(macro.id);
      }
    },
    [entities],
  );

  const handleSelectCountryAndEntity = useCallback((countryId: string, entityId: string) => {
    setSelectedCountryId(countryId);
    setSelectedEntityId(entityId);
    setPrimaryTab('panorama');
    setActiveView('cockpit');
  }, []);

  const handleOpenMethodology = useCallback((methodId: MethodologyId) => {
    setActiveMethodology(methodId);
    setPrimaryTab('methodologies');
  }, []);

  const handleUpdateDataset = useCallback((nextEntities: PensionEntity[]) => {
    setEntities(nextEntities);
    saveDatasetToStorage(nextEntities);
  }, []);

  const handleResetDataset = useCallback(() => {
    const reset = resetStoredDataset();
    setEntities(reset);
  }, []);

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#040914] text-slate-100 overflow-hidden">
      <TopNavHeader
        primaryTab={primaryTab}
        onChangePrimaryTab={setPrimaryTab}
        activeView={activeView}
        onChangeView={setActiveView}
        entities={entities}
        currentYear={currentYear}
      />

      {primaryTab === 'panorama' && activeView === 'cockpit' && (
        <main className="relative flex-1 min-h-0 overflow-hidden">
          {/* Full-screen 3D Earth Canvas */}
          <PensionGlobe3D
            entities={entities}
            selectedCountryId={selectedCountryId}
            selectedEntity={selectedEntity}
            currentYear={currentYear}
            arcMode={arcMode}
            globeLens={globeLens}
            sponsorFilter={sponsorFilter}
            planFilter={planFilter}
            autoRotate={autoRotate}
            resetSignal={resetSignal}
            onToggleAutoRotate={() => setAutoRotate((prev) => !prev)}
            onChangeArcMode={setArcMode}
            onSelectCountry={handleSelectCountry}
            onSelectCountryAndEntity={handleSelectCountryAndEntity}
          />

          {/* Mobile & Tablet Cockpit Overlay (Top Country/Top50 Strip + Bottom Sheet Inspector) */}
          <MobileCockpitOverlay
            entities={entities}
            selectedCountryId={selectedCountryId}
            selectedEntity={selectedEntity}
            currentYear={currentYear}
            arcMode={arcMode}
            globeLens={globeLens}
            sponsorFilter={sponsorFilter}
            planFilter={planFilter}
            onChangeGlobeLens={setGlobeLens}
            onChangeSponsorFilter={setSponsorFilter}
            onChangePlanFilter={setPlanFilter}
            onChangeArcMode={setArcMode}
            onResetCamera={() => setResetSignal((n) => n + 1)}
            onSelectGlobal={handleSelectGlobal}
            onSelectCountry={handleSelectCountry}
            onSelectCountryAndEntity={handleSelectCountryAndEntity}
          />

          {/* Left Floating 22-Market & Top 50 Selector (Desktop/Tablet md+) */}
          <div className="pointer-events-none absolute top-4 bottom-24 left-4 z-20 hidden md:flex">
            <div className="pointer-events-auto h-full">
              <CountrySelectorRail
                entities={entities}
                selectedCountryId={selectedCountryId}
                selectedEntityId={selectedEntityId}
                currentYear={currentYear}
                globeLens={globeLens}
                sponsorFilter={sponsorFilter}
                planFilter={planFilter}
                onChangeGlobeLens={setGlobeLens}
                onChangeSponsorFilter={setSponsorFilter}
                onChangePlanFilter={setPlanFilter}
                onSelectGlobal={handleSelectGlobal}
                onSelectCountry={handleSelectCountry}
                onSelectEntity={setSelectedEntityId}
                onSelectCountryAndEntity={handleSelectCountryAndEntity}
              />
            </div>
          </div>

          {/* Right Floating Deep-Dive Inspector (Desktop lg+) */}
          <div className="pointer-events-none absolute top-4 bottom-24 right-4 z-20 hidden lg:flex">
            <div className="pointer-events-auto h-full">
              <EntityDetailPanel
                entities={entities}
                selectedCountryId={selectedCountryId}
                selectedEntity={selectedEntity}
                currentYear={currentYear}
                globeLens={globeLens}
                sponsorFilter={sponsorFilter}
                planFilter={planFilter}
                onSelectCountryAndEntity={handleSelectCountryAndEntity}
                onOpenMethodology={handleOpenMethodology}
              />
            </div>
          </div>

          {/* Bottom Floating 2015-2025 Timeline Scrubber */}
          <div className="pointer-events-none absolute bottom-3 sm:bottom-4 left-3 right-3 md:left-1/2 md:-translate-x-1/2 md:w-[600px] lg:w-[660px] z-20 pb-safe">
            <div className="pointer-events-auto">
              <TimelineDock currentYear={currentYear} onChangeYear={setCurrentYear} />
            </div>
          </div>
        </main>
      )}

      {primaryTab === 'panorama' && activeView !== 'cockpit' && (
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center text-xs text-cyan-300">
              正在加载分析模块...
            </div>
          }
        >
          {activeView === 'top50' && (
            <Top50AndTypesView
              entities={entities}
              currentYear={currentYear}
              onChangeYear={setCurrentYear}
              onJumpToGlobeEntity={handleSelectCountryAndEntity}
            />
          )}

          {activeView === 'comparison' && (
            <ComparisonView
              entities={entities}
              currentYear={currentYear}
              onChangeYear={setCurrentYear}
              onJumpToGlobeEntity={handleSelectCountryAndEntity}
            />
          )}

          {activeView === 'trends' && (
            <TrendsView entities={entities} initialEntityId={selectedEntityId} />
          )}

          {activeView === 'workbench' && (
            <DataWorkbenchView
              entities={entities}
              onUpdateDataset={handleUpdateDataset}
              onResetDataset={handleResetDataset}
            />
          )}
        </Suspense>
      )}

      {primaryTab === 'methodologies' && (
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center text-xs text-emerald-300">
              正在加载配置方法论与业绩检验模块...
            </div>
          }
        >
          <MethodologiesView
            entities={entities}
            activeMethod={activeMethodology}
            onSelectMethod={setActiveMethodology}
            onJumpToGlobeEntity={handleSelectCountryAndEntity}
          />
        </Suspense>
      )}

      {primaryTab === 'strategies' && (
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center text-xs text-violet-300">
              正在加载多资产与细分子策略模块...
            </div>
          }
        >
          <MultiAssetStrategiesView
            entities={entities}
            onJumpToGlobeEntity={handleSelectCountryAndEntity}
            onOpenMethodology={handleOpenMethodology}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
