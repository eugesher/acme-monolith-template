import { Module, type ClassProvider } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { TRANSACTION_PORT } from '@acme-libs/contracts/local-storage';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import { TAG_COMMON_PORT, type ITagCommonPort } from '@acme-staff/contracts/tag';

import {
  TagCommonFindCase,
  TagCommonFindSubjectIdsCase,
  TagCommonReplaceCase,
} from '../application';
import { TagCommonReadRepository, TagCommonRepository } from '../infrastructure';
import { TAG_COMMON_READ_REPOSITORY_PORT, TAG_COMMON_REPOSITORY_PORT } from '../outbound';
import { TagCommonFacade } from '../presentation';

@Module({
  exports: [TAG_COMMON_PORT],
  providers: [
    { provide: TAG_COMMON_PORT, useClass: TagCommonFacade } satisfies ClassProvider<ITagCommonPort>,
    ApplicationProviderHelper.create(TagCommonFindCase, [TAG_COMMON_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(TagCommonFindSubjectIdsCase, [
      TAG_COMMON_READ_REPOSITORY_PORT,
    ]),
    ApplicationProviderHelper.create(TagCommonReplaceCase, [
      TAG_COMMON_REPOSITORY_PORT,
      TAG_COMMON_READ_REPOSITORY_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    TagCommonReadRepository.PROVIDER,
    TagCommonRepository.PROVIDER,
  ],
})
export class TagCommonModule {}
