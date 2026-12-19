import { PageResponseType } from '@acme-libs/http';

import { NoteRevisionResponseDto } from './note-revision.response.dto';

export class NoteRevisionPageResponseDto extends PageResponseType(NoteRevisionResponseDto) {}
