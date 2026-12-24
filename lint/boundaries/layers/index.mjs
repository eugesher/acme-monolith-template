import { layersOf } from '../helpers/index.mjs';
import { appsAppIndex } from './apps/app/app-index.mjs';
import { appsAppSetupConfig } from './apps/app/setup/config.mjs';
import { appsAppSetupEntities } from './apps/app/setup/entities.mjs';
import { appsAppSetupModule } from './apps/app/setup/module.mjs';
import { appsAppShell } from './apps/app/shell.mjs';
import { appsCommonEntities } from './apps/common/entities.mjs';
import { appsCommonModulesIndex } from './apps/common/modules/modules-index.mjs';
import { appsCommonModulesUnitApplication } from './apps/common/modules/unit/application.mjs';
import { appsCommonModulesUnitDomain } from './apps/common/modules/unit/domain.mjs';
import { appsCommonModulesUnitInfrastructureCache } from './apps/common/modules/unit/infrastructure/cache.mjs';
import { appsCommonModulesUnitInfrastructureCommonAdapters } from './apps/common/modules/unit/infrastructure/common-adapters.mjs';
import { appsCommonModulesUnitInfrastructureCoreAdapters } from './apps/common/modules/unit/infrastructure/core-adapters.mjs';
import { appsCommonModulesUnitInfrastructureIndex } from './apps/common/modules/unit/infrastructure/infrastructure-index.mjs';
import { appsCommonModulesUnitInfrastructurePersistence } from './apps/common/modules/unit/infrastructure/persistence.mjs';
import { appsCommonModulesUnitOutboundIndex } from './apps/common/modules/unit/outbound/outbound-index.mjs';
import { appsCommonModulesUnitOutboundPorts } from './apps/common/modules/unit/outbound/ports.mjs';
import { appsCommonModulesUnitOutboundTokens } from './apps/common/modules/unit/outbound/tokens.mjs';
import { appsCommonModulesUnitOutboundTypesCommands } from './apps/common/modules/unit/outbound/types/commands.mjs';
import { appsCommonModulesUnitOutboundTypesEnums } from './apps/common/modules/unit/outbound/types/enums.mjs';
import { appsCommonModulesUnitOutboundTypesQueries } from './apps/common/modules/unit/outbound/types/queries.mjs';
import { appsCommonModulesUnitOutboundTypesRecords } from './apps/common/modules/unit/outbound/types/records.mjs';
import { appsCommonModulesUnitOutboundTypesIndex } from './apps/common/modules/unit/outbound/types/types-index.mjs';
import { appsCommonModulesUnitOutboundTypesViews } from './apps/common/modules/unit/outbound/types/views.mjs';
import { appsCommonModulesUnitPresentationFacade } from './apps/common/modules/unit/presentation/facade.mjs';
import { appsCommonModulesUnitPresentationIndex } from './apps/common/modules/unit/presentation/presentation-index.mjs';
import { appsCommonModulesUnitShellFacade } from './apps/common/modules/unit/shell/facade.mjs';
import { appsCommonModulesUnitShellModule } from './apps/common/modules/unit/shell/module.mjs';
import { appsCommonModulesUnitIndex } from './apps/common/modules/unit/unit-index.mjs';
import { appsContracts } from './apps/contracts/contracts.mjs';
import { appsFeaturesIndex } from './apps/features/features-index.mjs';
import { appsFeaturesUnitApplication } from './apps/features/unit/application.mjs';
import { appsFeaturesUnitDomain } from './apps/features/unit/domain.mjs';
import { appsFeaturesUnitInfrastructureCache } from './apps/features/unit/infrastructure/cache.mjs';
import { appsFeaturesUnitInfrastructureCommonAdaptersSpec } from './apps/features/unit/infrastructure/common-adapters-spec.mjs';
import { appsFeaturesUnitInfrastructureCommonAdapters } from './apps/features/unit/infrastructure/common-adapters.mjs';
import { appsFeaturesUnitInfrastructureConfigSpec } from './apps/features/unit/infrastructure/config-spec.mjs';
import { appsFeaturesUnitInfrastructureConfig } from './apps/features/unit/infrastructure/config.mjs';
import { appsFeaturesUnitInfrastructureCoreAdaptersSpec } from './apps/features/unit/infrastructure/core-adapters-spec.mjs';
import { appsFeaturesUnitInfrastructureCoreAdapters } from './apps/features/unit/infrastructure/core-adapters.mjs';
import { appsFeaturesUnitInfrastructureIndex } from './apps/features/unit/infrastructure/infrastructure-index.mjs';
import { appsFeaturesUnitInfrastructureLibAdaptersSpec } from './apps/features/unit/infrastructure/lib-adapters-spec.mjs';
import { appsFeaturesUnitInfrastructureLibAdapters } from './apps/features/unit/infrastructure/lib-adapters.mjs';
import { appsFeaturesUnitInfrastructurePersistence } from './apps/features/unit/infrastructure/persistence.mjs';
import { appsFeaturesUnitInfrastructureQueue } from './apps/features/unit/infrastructure/queue.mjs';
import { appsFeaturesUnitModulesIndex } from './apps/features/unit/modules-index.mjs';
import { appsFeaturesUnitOutboundIndex } from './apps/features/unit/outbound/outbound-index.mjs';
import { appsFeaturesUnitOutboundPorts } from './apps/features/unit/outbound/ports.mjs';
import { appsFeaturesUnitOutboundTokens } from './apps/features/unit/outbound/tokens.mjs';
import { appsFeaturesUnitOutboundTypesCommands } from './apps/features/unit/outbound/types/commands.mjs';
import { appsFeaturesUnitOutboundTypesEnums } from './apps/features/unit/outbound/types/enums.mjs';
import { appsFeaturesUnitOutboundTypesQueries } from './apps/features/unit/outbound/types/queries.mjs';
import { appsFeaturesUnitOutboundTypesRecords } from './apps/features/unit/outbound/types/records.mjs';
import { appsFeaturesUnitOutboundTypesIndex } from './apps/features/unit/outbound/types/types-index.mjs';
import { appsFeaturesUnitOutboundTypesViews } from './apps/features/unit/outbound/types/views.mjs';
import { appsFeaturesUnitPresentationController } from './apps/features/unit/presentation/controller.mjs';
import { appsFeaturesUnitPresentationDto } from './apps/features/unit/presentation/dto.mjs';
import { appsFeaturesUnitPresentationFilters } from './apps/features/unit/presentation/filters.mjs';
import { appsFeaturesUnitPresentationIndex } from './apps/features/unit/presentation/presentation-index.mjs';
import { appsFeaturesUnitShellController } from './apps/features/unit/shell/controller.mjs';
import { appsFeaturesUnitShellModule } from './apps/features/unit/shell/module.mjs';
import { appsFeaturesUnitIndex } from './apps/features/unit/unit-index.mjs';
import { appsGlobalIndex } from './apps/global/global-index.mjs';
import { appsGlobalUnitApplication } from './apps/global/unit/application.mjs';
import { appsGlobalUnitInfrastructureCache } from './apps/global/unit/infrastructure/cache.mjs';
import { appsGlobalUnitInfrastructureCommonAdaptersSpec } from './apps/global/unit/infrastructure/common-adapters-spec.mjs';
import { appsGlobalUnitInfrastructureCommonAdapters } from './apps/global/unit/infrastructure/common-adapters.mjs';
import { appsGlobalUnitInfrastructureCoreAdapters } from './apps/global/unit/infrastructure/core-adapters.mjs';
import { appsGlobalUnitInfrastructureIndex } from './apps/global/unit/infrastructure/infrastructure-index.mjs';
import { appsGlobalUnitInfrastructureLibAdaptersSpec } from './apps/global/unit/infrastructure/lib-adapters-spec.mjs';
import { appsGlobalUnitInfrastructureLibAdapters } from './apps/global/unit/infrastructure/lib-adapters.mjs';
import { appsGlobalUnitInfrastructurePersistence } from './apps/global/unit/infrastructure/persistence.mjs';
import { appsGlobalUnitOutboundIndex } from './apps/global/unit/outbound/outbound-index.mjs';
import { appsGlobalUnitOutboundPorts } from './apps/global/unit/outbound/ports.mjs';
import { appsGlobalUnitOutboundTokens } from './apps/global/unit/outbound/tokens.mjs';
import { appsGlobalUnitOutboundTypesCommands } from './apps/global/unit/outbound/types/commands.mjs';
import { appsGlobalUnitOutboundTypesEnums } from './apps/global/unit/outbound/types/enums.mjs';
import { appsGlobalUnitOutboundTypesQueries } from './apps/global/unit/outbound/types/queries.mjs';
import { appsGlobalUnitOutboundTypesRecords } from './apps/global/unit/outbound/types/records.mjs';
import { appsGlobalUnitOutboundTypesIndex } from './apps/global/unit/outbound/types/types-index.mjs';
import { appsGlobalUnitOutboundTypesViews } from './apps/global/unit/outbound/types/views.mjs';
import { appsGlobalUnitPresentationFacade } from './apps/global/unit/presentation/facade.mjs';
import { appsGlobalUnitPresentationIndex } from './apps/global/unit/presentation/presentation-index.mjs';
import { appsGlobalUnitShellModule } from './apps/global/unit/shell/module.mjs';
import { appsGlobalUnitIndex } from './apps/global/unit/unit-index.mjs';
import { appsMain } from './apps/main.mjs';
import { appsProcessorsIndex } from './apps/processors/processors-index.mjs';
import { appsProcessorsUnitApplication } from './apps/processors/unit/application.mjs';
import { appsProcessorsUnitDomain } from './apps/processors/unit/domain.mjs';
import { appsProcessorsUnitInfrastructureCache } from './apps/processors/unit/infrastructure/cache.mjs';
import { appsProcessorsUnitInfrastructureCommonAdapters } from './apps/processors/unit/infrastructure/common-adapters.mjs';
import { appsProcessorsUnitInfrastructureConfigSpec } from './apps/processors/unit/infrastructure/config-spec.mjs';
import { appsProcessorsUnitInfrastructureConfig } from './apps/processors/unit/infrastructure/config.mjs';
import { appsProcessorsUnitInfrastructureCoreAdapters } from './apps/processors/unit/infrastructure/core-adapters.mjs';
import { appsProcessorsUnitInfrastructureIndex } from './apps/processors/unit/infrastructure/infrastructure-index.mjs';
import { appsProcessorsUnitInfrastructureLibAdapters } from './apps/processors/unit/infrastructure/lib-adapters.mjs';
import { appsProcessorsUnitInfrastructurePersistence } from './apps/processors/unit/infrastructure/persistence.mjs';
import { appsProcessorsUnitInfrastructureQueue } from './apps/processors/unit/infrastructure/queue.mjs';
import { appsProcessorsUnitModulesIndex } from './apps/processors/unit/modules-index.mjs';
import { appsProcessorsUnitOutboundIndex } from './apps/processors/unit/outbound/outbound-index.mjs';
import { appsProcessorsUnitOutboundPorts } from './apps/processors/unit/outbound/ports.mjs';
import { appsProcessorsUnitOutboundTokens } from './apps/processors/unit/outbound/tokens.mjs';
import { appsProcessorsUnitOutboundTypesCommands } from './apps/processors/unit/outbound/types/commands.mjs';
import { appsProcessorsUnitOutboundTypesEnums } from './apps/processors/unit/outbound/types/enums.mjs';
import { appsProcessorsUnitOutboundTypesQueries } from './apps/processors/unit/outbound/types/queries.mjs';
import { appsProcessorsUnitOutboundTypesRecords } from './apps/processors/unit/outbound/types/records.mjs';
import { appsProcessorsUnitOutboundTypesIndex } from './apps/processors/unit/outbound/types/types-index.mjs';
import { appsProcessorsUnitOutboundTypesViews } from './apps/processors/unit/outbound/types/views.mjs';
import { appsProcessorsUnitPresentationIndex } from './apps/processors/unit/presentation/presentation-index.mjs';
import { appsProcessorsUnitPresentationProcessorSpec } from './apps/processors/unit/presentation/processor-spec.mjs';
import { appsProcessorsUnitPresentationProcessor } from './apps/processors/unit/presentation/processor.mjs';
import { appsProcessorsUnitQueues } from './apps/processors/unit/queues.mjs';
import { appsProcessorsUnitShellModule } from './apps/processors/unit/shell/module.mjs';
import { appsProcessorsUnitShellProcessor } from './apps/processors/unit/shell/processor.mjs';
import { appsProcessorsUnitShellProcessorSpec } from './apps/processors/unit/shell/processor-spec.mjs';
import { appsProcessorsUnitIndex } from './apps/processors/unit/unit-index.mjs';
import { appsTestScripts } from './apps/test/scripts.mjs';
import { appsTest } from './apps/test/test.mjs';
import { coreContracts } from './core/contracts.mjs';
import { coreDomain } from './core/domain.mjs';
import { coreEntities } from './core/entities.mjs';
import { coreModulesUnitApplication } from './core/modules/unit/application.mjs';
import { coreModulesUnitDomain } from './core/modules/unit/domain.mjs';
import { coreModulesUnitInfrastructureCache } from './core/modules/unit/infrastructure/cache.mjs';
import { coreModulesUnitInfrastructureConfig } from './core/modules/unit/infrastructure/config.mjs';
import { coreModulesUnitInfrastructureCoreAdaptersSpec } from './core/modules/unit/infrastructure/core-adapters-spec.mjs';
import { coreModulesUnitInfrastructureCoreAdapters } from './core/modules/unit/infrastructure/core-adapters.mjs';
import { coreModulesUnitInfrastructureIndex } from './core/modules/unit/infrastructure/infrastructure-index.mjs';
import { coreModulesUnitInfrastructureLibAdapters } from './core/modules/unit/infrastructure/lib-adapters.mjs';
import { coreModulesUnitInfrastructurePersistence } from './core/modules/unit/infrastructure/persistence.mjs';
import { coreModulesUnitInfrastructureQueue } from './core/modules/unit/infrastructure/queue.mjs';
import { coreModulesUnitOutboundIndex } from './core/modules/unit/outbound/outbound-index.mjs';
import { coreModulesUnitOutboundPorts } from './core/modules/unit/outbound/ports.mjs';
import { coreModulesUnitOutboundTypesCommands } from './core/modules/unit/outbound/types/commands.mjs';
import { coreModulesUnitOutboundTypesQueries } from './core/modules/unit/outbound/types/queries.mjs';
import { coreModulesUnitOutboundTypesIndex } from './core/modules/unit/outbound/types/types-index.mjs';
import { coreModulesUnitOutboundTypesViews } from './core/modules/unit/outbound/types/views.mjs';
import { coreModulesUnitPresentationFacade } from './core/modules/unit/presentation/facade.mjs';
import { coreModulesUnitPresentationIndex } from './core/modules/unit/presentation/presentation-index.mjs';
import { coreModulesUnitShellModule } from './core/modules/unit/shell/module.mjs';
import { coreModulesUnitIndex } from './core/modules/unit/unit-index.mjs';
import { coreQueues } from './core/queues.mjs';
import { libsApp } from './libs/app/app.mjs';
import { libsAppBootstrap } from './libs/app/bootstrap.mjs';
import { libsAppHttpAdapter } from './libs/app/http-adapter.mjs';
import { libsAppHttpAdapterSpec } from './libs/app/http-adapter-spec.mjs';
import { libsAppSetup } from './libs/app/setup.mjs';
import { libsAuth } from './libs/auth/auth.mjs';
import { libsCache } from './libs/cache/cache.mjs';
import { libsConfig } from './libs/config/config.mjs';
import { libsContracts } from './libs/contracts/contracts.mjs';
import { libsContractsDatabase } from './libs/contracts/database.mjs';
import { libsCredentials } from './libs/credentials/credentials.mjs';
import { libsDatabase } from './libs/database/database.mjs';
import { libsDatabaseOrmApplication } from './libs/database/orm-application.mjs';
import { libsDatabaseOrmShell } from './libs/database/orm-shell.mjs';
import { libsDatabaseSpec } from './libs/database/spec.mjs';
import { libsHealth } from './libs/health/health.mjs';
import { libsHealthPresentation } from './libs/health/presentation.mjs';
import { libsHealthShell } from './libs/health/shell.mjs';
import { libsHttp } from './libs/http/http.mjs';
import { libsLayersApplication } from './libs/layers/application.mjs';
import { libsLayersInfrastructure } from './libs/layers/infrastructure.mjs';
import { libsLayersOutbound } from './libs/layers/outbound.mjs';
import { libsLayersPresentation } from './libs/layers/presentation.mjs';
import { libsLayersShell } from './libs/layers/shell.mjs';
import { libsLayersShellSpec } from './libs/layers/shell-spec.mjs';
import { libs } from './libs/libs.mjs';
import { libsLocalStorage } from './libs/local-storage/local-storage.mjs';
import { libsObservability } from './libs/observability/observability.mjs';
import { libsOpenapi } from './libs/openapi/openapi.mjs';
import { libsQueue } from './libs/queue/queue.mjs';
import { libsQueueSpec } from './libs/queue/spec.mjs';
import { libsTesting } from './libs/testing/testing.mjs';
import { libsToolkit } from './libs/toolkit/toolkit.mjs';
import { repoMigrations } from './repo/migrations.mjs';
import { repoScripts } from './repo/scripts.mjs';
import { repoSpec } from './repo/spec.mjs';
import { repoTestInfra } from './repo/test-infra.mjs';
import { repoTestSystem } from './repo/test-system.mjs';
import { rootSpec } from './root/spec.mjs';

export const layers = layersOf(import.meta.dirname, [
  appsMain,
  appsGlobalIndex,
  appsGlobalUnitIndex,
  appsGlobalUnitInfrastructureCoreAdapters,
  appsGlobalUnitInfrastructureCommonAdapters,
  appsGlobalUnitInfrastructureLibAdapters,
  appsGlobalUnitApplication,
  appsGlobalUnitOutboundPorts,
  appsGlobalUnitOutboundTokens,
  appsGlobalUnitOutboundTypesCommands,
  appsGlobalUnitOutboundTypesEnums,
  appsGlobalUnitOutboundTypesQueries,
  appsGlobalUnitOutboundTypesRecords,
  appsGlobalUnitOutboundTypesViews,
  appsGlobalUnitOutboundTypesIndex,
  appsGlobalUnitOutboundIndex,
  appsGlobalUnitInfrastructurePersistence,
  appsGlobalUnitInfrastructureCache,
  appsGlobalUnitInfrastructureIndex,
  appsGlobalUnitShellModule,
  appsGlobalUnitPresentationFacade,
  appsGlobalUnitPresentationIndex,
  appsAppIndex,
  appsAppShell,
  appsAppSetupEntities,
  appsAppSetupConfig,
  appsAppSetupModule,
  appsCommonModulesUnitDomain,
  appsCommonModulesUnitOutboundPorts,
  appsCommonModulesUnitOutboundTokens,
  appsCommonModulesUnitOutboundTypesCommands,
  appsCommonModulesUnitOutboundTypesEnums,
  appsCommonModulesUnitOutboundTypesQueries,
  appsCommonModulesUnitOutboundTypesRecords,
  appsCommonModulesUnitOutboundTypesViews,
  appsCommonModulesUnitOutboundTypesIndex,
  appsCommonModulesUnitOutboundIndex,
  appsCommonModulesUnitApplication,
  appsCommonModulesUnitInfrastructureCoreAdapters,
  appsCommonModulesUnitInfrastructureCommonAdapters,
  appsCommonModulesUnitInfrastructurePersistence,
  appsCommonModulesUnitInfrastructureCache,
  appsCommonModulesUnitInfrastructureIndex,
  appsCommonModulesUnitPresentationFacade,
  appsCommonModulesUnitPresentationIndex,
  appsCommonModulesUnitShellFacade,
  appsCommonModulesUnitShellModule,
  appsCommonModulesIndex,
  appsCommonModulesUnitIndex,
  appsCommonEntities,
  appsContracts,
  appsTest,
  appsTestScripts,
  appsFeaturesIndex,
  appsFeaturesUnitModulesIndex,
  appsFeaturesUnitShellModule,
  appsFeaturesUnitDomain,
  appsFeaturesUnitOutboundPorts,
  appsFeaturesUnitOutboundTokens,
  appsFeaturesUnitOutboundTypesCommands,
  appsFeaturesUnitOutboundTypesEnums,
  appsFeaturesUnitOutboundTypesQueries,
  appsFeaturesUnitOutboundTypesRecords,
  appsFeaturesUnitOutboundTypesViews,
  appsFeaturesUnitOutboundTypesIndex,
  appsFeaturesUnitOutboundIndex,
  appsFeaturesUnitApplication,
  appsFeaturesUnitInfrastructureCoreAdapters,
  appsFeaturesUnitInfrastructureCommonAdapters,
  appsFeaturesUnitInfrastructureLibAdapters,
  appsFeaturesUnitInfrastructureQueue,
  appsFeaturesUnitInfrastructureConfig,
  appsFeaturesUnitInfrastructurePersistence,
  appsFeaturesUnitInfrastructureCache,
  appsFeaturesUnitInfrastructureIndex,
  appsFeaturesUnitPresentationDto,
  appsFeaturesUnitPresentationFilters,
  appsFeaturesUnitPresentationController,
  appsFeaturesUnitPresentationIndex,
  appsFeaturesUnitShellController,
  appsFeaturesUnitIndex,
  appsProcessorsIndex,
  appsProcessorsUnitModulesIndex,
  appsProcessorsUnitShellModule,
  appsProcessorsUnitDomain,
  appsProcessorsUnitOutboundPorts,
  appsProcessorsUnitOutboundTokens,
  appsProcessorsUnitOutboundTypesCommands,
  appsProcessorsUnitOutboundTypesEnums,
  appsProcessorsUnitOutboundTypesQueries,
  appsProcessorsUnitOutboundTypesRecords,
  appsProcessorsUnitOutboundTypesViews,
  appsProcessorsUnitOutboundTypesIndex,
  appsProcessorsUnitOutboundIndex,
  appsProcessorsUnitApplication,
  appsProcessorsUnitInfrastructureCoreAdapters,
  appsProcessorsUnitInfrastructureCommonAdapters,
  appsProcessorsUnitInfrastructureLibAdapters,
  appsProcessorsUnitInfrastructureQueue,
  appsProcessorsUnitInfrastructureConfig,
  appsProcessorsUnitInfrastructurePersistence,
  appsProcessorsUnitInfrastructureCache,
  appsProcessorsUnitInfrastructureIndex,
  appsProcessorsUnitPresentationProcessor,
  appsProcessorsUnitPresentationProcessorSpec,
  appsProcessorsUnitPresentationIndex,
  appsProcessorsUnitShellProcessor,
  appsProcessorsUnitShellProcessorSpec,
  appsProcessorsUnitQueues,
  appsProcessorsUnitIndex,
  coreModulesUnitDomain,
  coreModulesUnitOutboundPorts,
  coreModulesUnitOutboundTypesCommands,
  coreModulesUnitOutboundTypesQueries,
  coreModulesUnitOutboundTypesViews,
  coreModulesUnitOutboundTypesIndex,
  coreModulesUnitOutboundIndex,
  coreModulesUnitApplication,
  coreModulesUnitInfrastructureQueue,
  coreModulesUnitInfrastructureConfig,
  coreModulesUnitInfrastructureCoreAdapters,
  coreModulesUnitInfrastructureLibAdapters,
  coreModulesUnitInfrastructurePersistence,
  coreModulesUnitInfrastructureCache,
  coreModulesUnitInfrastructureIndex,
  coreModulesUnitPresentationFacade,
  coreModulesUnitPresentationIndex,
  coreModulesUnitShellModule,
  coreModulesUnitIndex,
  coreContracts,
  coreDomain,
  coreEntities,
  coreQueues,
  libsContracts,
  libs,
  repoSpec,
  repoScripts,
  repoMigrations,
  repoTestSystem,
  repoTestInfra,
  appsFeaturesUnitInfrastructureCoreAdaptersSpec,
  appsFeaturesUnitInfrastructureCommonAdaptersSpec,
  appsFeaturesUnitInfrastructureLibAdaptersSpec,
  appsFeaturesUnitInfrastructureConfigSpec,
  appsProcessorsUnitInfrastructureConfigSpec,
  appsGlobalUnitInfrastructureCommonAdaptersSpec,
  appsGlobalUnitInfrastructureLibAdaptersSpec,
  coreModulesUnitInfrastructureCoreAdaptersSpec,
  libsContractsDatabase,
  libsApp,
  libsAuth,
  libsCache,
  libsConfig,
  libsCredentials,
  libsDatabase,
  libsHealth,
  libsHttp,
  libsLocalStorage,
  libsObservability,
  libsOpenapi,
  libsQueue,
  libsTesting,
  libsAppHttpAdapter,
  libsAppHttpAdapterSpec,
  libsAppSetup,
  libsAppBootstrap,
  libsHealthPresentation,
  libsHealthShell,
  rootSpec,
  libsDatabaseSpec,
  libsQueueSpec,
  libsToolkit,
  libsLayersShell,
  libsLayersApplication,
  libsLayersInfrastructure,
  libsLayersOutbound,
  libsLayersPresentation,
  libsLayersShellSpec,
  libsDatabaseOrmShell,
  libsDatabaseOrmApplication,
]);
