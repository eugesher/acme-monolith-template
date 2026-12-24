import { TagNotFoundException } from '../../domain';
import type { ITagReadRepositoryPort, ITagView } from '../../outbound';
import type { ITagGetOneCommand } from '../types';

export class TagGetOneCase {
  constructor(private readonly readRepository: ITagReadRepositoryPort) {}

  public async execute(command: ITagGetOneCommand): Promise<ITagView> {
    const { tagId } = command;
    const tag = await this.readRepository.findOne(tagId);

    if (!tag) {
      throw new TagNotFoundException(tagId);
    }

    return tag;
  }
}
