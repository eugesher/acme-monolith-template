import type { ITagCommonFindSubjectIdsCommand } from '@acme-staff/contracts/tag';

import type { ITagCommonReadRepositoryPort } from '../../outbound';

export class TagCommonFindSubjectIdsCase {
  constructor(private readonly readRepository: ITagCommonReadRepositoryPort) {}

  public async execute(command: ITagCommonFindSubjectIdsCommand): Promise<string[]> {
    const { subjectType, tagId } = command;

    return await this.readRepository.listSubjectIds({ subjectType, tagId });
  }
}
