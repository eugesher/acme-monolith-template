import { Injectable } from '@nestjs/common';

import { TagGetOneModel } from '../../domain';
import { TagAccessService } from '../services/tag-access.service';
import type { ITagGetOneCommand, ITagView } from '../types';

@Injectable()
export class TagGetOneCase {
  constructor(private readonly accessService: TagAccessService) {}

  public async execute(command: ITagGetOneCommand): Promise<ITagView> {
    const { tagId } = command;
    const tag = await this.accessService.load({ tagId }, TagGetOneModel.reconstitute);

    return tag.toSnapshot();
  }
}
