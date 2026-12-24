import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { TRANSACTION_PORT } from '@acme-libs/contracts/local-storage';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';

import {
  NoteCreateCase,
  NoteDeleteCase,
  NoteGetDetailsCase,
  NoteGetListCase,
  NoteGetRevisionsCase,
  NoteResolveCase,
  NoteUpdateCase,
  NoteWriteService,
} from '../application';
import { NoteReadRepository, NoteRepository } from '../infrastructure';
import { NOTE_READ_REPOSITORY_PORT, NOTE_REPOSITORY_PORT } from '../outbound';
import { NoteController } from '../presentation';

@Module({
  controllers: [NoteController],
  providers: [
    ApplicationProviderHelper.create(NoteCreateCase, [
      NOTE_REPOSITORY_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(NoteDeleteCase, [
      NOTE_REPOSITORY_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(NoteGetDetailsCase, [NOTE_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(NoteGetListCase, [NOTE_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(NoteGetRevisionsCase, [NOTE_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(NoteResolveCase, [NoteWriteService, LOGGER_PORT]),
    ApplicationProviderHelper.create(NoteUpdateCase, [NoteWriteService, LOGGER_PORT]),
    ApplicationProviderHelper.create(NoteWriteService, [
      NOTE_REPOSITORY_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    NoteReadRepository.PROVIDER,
    NoteRepository.PROVIDER,
  ],
})
export class NoteModule {}
