import { Module } from '@nestjs/common';

import {
  NoteAccessService,
  NoteCreateCase,
  NoteDeleteCase,
  NoteGetDetailsCase,
  NoteGetListCase,
  NoteGetRevisionsCase,
  NoteResolveCase,
  NoteUpdateCase,
  NoteWriteService,
} from '../application';
import {
  NoteAccessRepository,
  NoteConfigOccRetryAttemptsProvider,
  NoteCreateRepository,
  NoteDeleteRepository,
  NoteGetListRepository,
  NoteGetRevisionsRepository,
  NoteTransactionAdapter,
  NoteUpdateRepository,
  NoteWriteRepository,
} from '../infrastructure';
import { NoteController } from './note.controller';

@Module({
  controllers: [NoteController],
  providers: [
    NoteCreateCase,
    NoteDeleteCase,
    NoteGetDetailsCase,
    NoteGetListCase,
    NoteGetRevisionsCase,
    NoteResolveCase,
    NoteUpdateCase,
    NoteAccessService,
    NoteWriteService,
    NoteAccessRepository.PROVIDER,
    NoteCreateRepository.PROVIDER,
    NoteDeleteRepository.PROVIDER,
    NoteGetListRepository.PROVIDER,
    NoteGetRevisionsRepository.PROVIDER,
    NoteUpdateRepository.PROVIDER,
    NoteWriteRepository.PROVIDER,
    NoteTransactionAdapter.PROVIDER,
    NoteConfigOccRetryAttemptsProvider,
  ],
})
export class NoteModule {}
