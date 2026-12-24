import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseFilters,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { CurrentUser } from '@acme-libs/auth';
import { ApiErrorResponses, ApiIfMatchHeader, IfMatch } from '@acme-libs/http';
import type { Maybe } from '@acme-libs/toolkit';
import type { IAuthCurrentUserView } from '@acme-libs/contracts/auth';

import {
  NoteCreateCase,
  NoteDeleteCase,
  NoteGetDetailsCase,
  NoteGetListCase,
  NoteGetRevisionsCase,
  NoteResolveCase,
  NoteUpdateCase,
} from '../application';
import { NoteExceptionCodeEnum } from '../domain';
import {
  NoteCreateRequestDto,
  NoteGetListQueryDto,
  NoteGetRevisionsQueryDto,
  NoteIdParamDto,
  NoteResponseDto,
  NoteRevisionPageResponseDto,
  NoteSummaryPageResponseDto,
  NoteUpdateRequestDto,
} from './dto';
import { NoteHttpExceptionFilter } from './filters/note-http-exception.filter';

@ApiTags('Tools/Note')
@UseFilters(NoteHttpExceptionFilter)
@Controller('tools/notes')
export class NoteController {
  constructor(
    private readonly createCase: NoteCreateCase,
    private readonly getListCase: NoteGetListCase,
    private readonly getDetailsCase: NoteGetDetailsCase,
    private readonly updateCase: NoteUpdateCase,
    private readonly resolveCase: NoteResolveCase,
    private readonly getRevisionsCase: NoteGetRevisionsCase,
    private readonly deleteCase: NoteDeleteCase,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a back-office note about any subject' })
  @ApiCreatedResponse({ type: NoteResponseDto })
  public async create(
    @Body() request: NoteCreateRequestDto,
    @CurrentUser() user: IAuthCurrentUserView,
  ): Promise<NoteResponseDto> {
    const { subjectType, subjectId, title, body } = request;
    const { id: authorId } = user;

    return await this.createCase.execute({ subjectType, subjectId, title, body, authorId });
  }

  @Get()
  @ApiOperation({ summary: 'List your notes, newest first, optionally of one subject' })
  @ApiOkResponse({ type: NoteSummaryPageResponseDto })
  public async getList(
    @Query() query: NoteGetListQueryDto,
    @CurrentUser() user: IAuthCurrentUserView,
  ): Promise<NoteSummaryPageResponseDto> {
    const { page, limit, subjectType, subjectId, resolved } = query;
    const { id: authorId } = user;

    return await this.getListCase.execute({
      page,
      limit,
      subjectType,
      subjectId,
      resolved,
      authorId,
    });
  }

  @Get(':noteId')
  @ApiOperation({ summary: 'Read one of your notes' })
  @ApiOkResponse({ type: NoteResponseDto })
  @ApiErrorResponses({
    filterStatus: NoteHttpExceptionFilter.STATUS,
    filterDetails: NoteHttpExceptionFilter.DETAILS,
    codes: [NoteExceptionCodeEnum.NOTE_NOT_FOUND],
  })
  public async getDetails(
    @Param() params: NoteIdParamDto,
    @CurrentUser() user: IAuthCurrentUserView,
  ): Promise<NoteResponseDto> {
    const { noteId } = params;
    const { id: authorId } = user;

    return await this.getDetailsCase.execute({ noteId, authorId });
  }

  @Patch(':noteId')
  @ApiIfMatchHeader()
  @ApiOperation({
    summary:
      'Update the fields of one of your notes and record the revision (optimistic concurrency)',
  })
  @ApiOkResponse({ type: NoteResponseDto })
  @ApiErrorResponses({
    filterStatus: NoteHttpExceptionFilter.STATUS,
    filterDetails: NoteHttpExceptionFilter.DETAILS,
    codes: [
      NoteExceptionCodeEnum.NOTE_NOT_FOUND,
      NoteExceptionCodeEnum.NOTE_RESOLVED,
      NoteExceptionCodeEnum.NOTE_VERSION_CONFLICT,
      NoteExceptionCodeEnum.NOTE_VERSION_MISMATCH,
    ],
  })
  public async update(
    @Param() params: NoteIdParamDto,
    @Body() request: NoteUpdateRequestDto,
    @CurrentUser() user: IAuthCurrentUserView,
    @IfMatch() expectedVersion: Maybe<number>,
  ): Promise<NoteResponseDto> {
    const { noteId } = params;
    const { title, body } = request;
    const { id: authorId } = user;

    return await this.updateCase.execute({ noteId, title, body, authorId, expectedVersion });
  }

  @Post(':noteId/resolve')
  @HttpCode(HttpStatus.OK)
  @ApiIfMatchHeader()
  @ApiOperation({
    summary:
      'Resolve one of your notes for good, it can no longer be updated (optimistic concurrency)',
  })
  @ApiOkResponse({ type: NoteResponseDto })
  @ApiErrorResponses({
    filterStatus: NoteHttpExceptionFilter.STATUS,
    filterDetails: NoteHttpExceptionFilter.DETAILS,
    codes: [
      NoteExceptionCodeEnum.NOTE_NOT_FOUND,
      NoteExceptionCodeEnum.NOTE_VERSION_CONFLICT,
      NoteExceptionCodeEnum.NOTE_VERSION_MISMATCH,
    ],
  })
  public async resolve(
    @Param() params: NoteIdParamDto,
    @CurrentUser() user: IAuthCurrentUserView,
    @IfMatch() expectedVersion: Maybe<number>,
  ): Promise<NoteResponseDto> {
    const { noteId } = params;
    const { id: authorId } = user;

    return await this.resolveCase.execute({ noteId, authorId, expectedVersion });
  }

  @Get(':noteId/revisions')
  @ApiOperation({ summary: 'List the revisions of one of your notes, newest first' })
  @ApiOkResponse({ type: NoteRevisionPageResponseDto })
  @ApiErrorResponses({
    filterStatus: NoteHttpExceptionFilter.STATUS,
    filterDetails: NoteHttpExceptionFilter.DETAILS,
    codes: [NoteExceptionCodeEnum.NOTE_NOT_FOUND],
  })
  public async getRevisions(
    @Param() params: NoteIdParamDto,
    @Query() query: NoteGetRevisionsQueryDto,
    @CurrentUser() user: IAuthCurrentUserView,
  ): Promise<NoteRevisionPageResponseDto> {
    const { noteId } = params;
    const { page, limit } = query;
    const { id: authorId } = user;

    return await this.getRevisionsCase.execute({ noteId, authorId, page, limit });
  }

  @Delete(':noteId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiIfMatchHeader()
  @ApiOperation({ summary: 'Delete one of your notes (optimistic concurrency)' })
  @ApiNoContentResponse()
  @ApiErrorResponses({
    filterStatus: NoteHttpExceptionFilter.STATUS,
    filterDetails: NoteHttpExceptionFilter.DETAILS,
    codes: [NoteExceptionCodeEnum.NOTE_NOT_FOUND, NoteExceptionCodeEnum.NOTE_VERSION_MISMATCH],
  })
  public async delete(
    @Param() params: NoteIdParamDto,
    @CurrentUser() user: IAuthCurrentUserView,
    @IfMatch() expectedVersion: Maybe<number>,
  ): Promise<void> {
    const { noteId } = params;
    const { id: authorId } = user;

    await this.deleteCase.execute({ noteId, authorId, expectedVersion });
  }
}
