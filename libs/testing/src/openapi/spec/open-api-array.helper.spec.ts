import { Controller, Get, Module, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NodeAdapter } from '@nestjs/platform-node';
import { ApiOkResponse } from '@nestjs/swagger';

import { AppNameEnum } from '@acme-libs/kernel';
import { ApiDocument } from '@acme-libs/openapi';

import { OpenApiArrayHelper } from '../open-api-array.helper';

class ItemResponseDto {
  public id: string;
}

class ItemListResponseDto {
  public data: ItemResponseDto[];
}

@Controller('items')
class ItemController {
  @Get()
  @ApiOkResponse({ type: ItemListResponseDto })
  public getMany(): ItemListResponseDto {
    return { data: [] };
  }

  @Get('bare')
  @ApiOkResponse({ type: [ItemResponseDto] })
  public getBare(): ItemResponseDto[] {
    return [];
  }
}

@Module({ controllers: [ItemController] })
class ItemModule {}

describe('OpenApiArrayHelper', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await NestFactory.create(ItemModule, new NodeAdapter(), { logger: false });
    app.setGlobalPrefix('api');
  });

  afterAll(async () => {
    await app.close();
  });

  it('finds the answer whose schema is an array at the top level and none other', () => {
    const document = ApiDocument.create(app, AppNameEnum.STAFF_APP);

    expect(OpenApiArrayHelper.arrayResponses(document)).toEqual(['GET /api/items/bare 200']);
  });
});
