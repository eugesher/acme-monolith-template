import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { ClsModule } from 'nestjs-cls';
import { DataSource } from 'typeorm';
import type { ClassProvider, DynamicModule } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { TRANSACTION_PORT, type ITransactionPort } from '@acme-libs/contracts/local-storage';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';

import {
  LocalStorageTransactionalAfterCommitCase,
  LocalStorageTransactionalRunCase,
} from '../application';
import {
  LocalStorageTransactionalContextAdapter,
  LocalStorageTransactionalHostAdapter,
} from '../infrastructure';
import {
  LOCAL_STORAGE_TRANSACTIONAL_CONTEXT_PORT,
  LOCAL_STORAGE_TRANSACTIONAL_HOST_PORT,
} from '../outbound';
import { LocalStorageTransactionalFacade } from '../presentation';

export class LocalStorageTransactionalModule {
  public static forRoot(): DynamicModule {
    const adapter = new TransactionalAdapterTypeOrm({ dataSourceToken: DataSource });
    const transactional = new ClsPluginTransactional({ adapter });

    return {
      module: LocalStorageTransactionalModule,
      global: true,
      imports: [ClsModule.registerPlugins([transactional])],
      exports: [TRANSACTION_PORT],
      providers: [
        {
          provide: TRANSACTION_PORT,
          useClass: LocalStorageTransactionalFacade,
        } satisfies ClassProvider<ITransactionPort>,
        ApplicationProviderHelper.create(LocalStorageTransactionalAfterCommitCase, [
          LOCAL_STORAGE_TRANSACTIONAL_CONTEXT_PORT,
          LOCAL_STORAGE_TRANSACTIONAL_HOST_PORT,
        ]),
        ApplicationProviderHelper.create(LocalStorageTransactionalRunCase, [
          LOCAL_STORAGE_TRANSACTIONAL_CONTEXT_PORT,
          LOCAL_STORAGE_TRANSACTIONAL_HOST_PORT,
          LOGGER_PORT,
        ]),
        LocalStorageTransactionalContextAdapter.PROVIDER,
        LocalStorageTransactionalHostAdapter.PROVIDER,
      ],
    };
  }
}
