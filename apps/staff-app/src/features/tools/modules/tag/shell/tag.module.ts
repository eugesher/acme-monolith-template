import { Module } from '@nestjs/common';

import {
  TagAccessService,
  TagCreateCase,
  TagDeleteCase,
  TagGetManyCase,
  TagGetOneCase,
  TagUpdateCase,
} from '../application';
import {
  TagAccessRepository,
  TagCreateRepository,
  TagDeleteRepository,
  TagGetManyRepository,
  TagTransactionAdapter,
  TagUpdateRepository,
} from '../infrastructure';
import { TagController } from './tag.controller';

@Module({
  controllers: [TagController],
  providers: [
    TagCreateCase,
    TagDeleteCase,
    TagGetManyCase,
    TagGetOneCase,
    TagUpdateCase,
    TagAccessService,
    TagAccessRepository.PROVIDER,
    TagCreateRepository.PROVIDER,
    TagDeleteRepository.PROVIDER,
    TagGetManyRepository.PROVIDER,
    TagUpdateRepository.PROVIDER,
    TagTransactionAdapter.PROVIDER,
  ],
})
export class TagModule {}
