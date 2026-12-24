import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { TRANSACTION_PORT } from '@acme-libs/contracts/local-storage';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';

import {
  TagCreateCase,
  TagDeleteCase,
  TagGetManyCase,
  TagGetOneCase,
  TagUpdateCase,
} from '../application';
import { TagReadRepository, TagRepository } from '../infrastructure';
import { TAG_READ_REPOSITORY_PORT, TAG_REPOSITORY_PORT } from '../outbound';
import { TagController } from '../presentation';

@Module({
  controllers: [TagController],
  providers: [
    ApplicationProviderHelper.create(TagCreateCase, [
      TAG_REPOSITORY_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(TagDeleteCase, [
      TAG_REPOSITORY_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(TagGetManyCase, [TAG_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(TagGetOneCase, [TAG_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(TagUpdateCase, [
      TAG_REPOSITORY_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    TagReadRepository.PROVIDER,
    TagRepository.PROVIDER,
  ],
})
export class TagModule {}
