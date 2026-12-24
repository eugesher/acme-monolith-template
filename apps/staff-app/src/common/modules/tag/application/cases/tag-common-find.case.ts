import type { ITagCommonFindCommand, ITagCommonTagView } from '@acme-staff/contracts/tag';

import type { ITagCommonReadRepositoryPort } from '../../outbound';

export class TagCommonFindCase {
  constructor(private readonly readRepository: ITagCommonReadRepositoryPort) {}

  public async execute(command: ITagCommonFindCommand): Promise<ITagCommonTagView[]> {
    const { subjectType, subjectId } = command;

    return await this.readRepository.listTags({ subjectType, subjectId });
  }
}
