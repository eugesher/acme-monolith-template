import type { IAuthCommonAssertManagesCommand } from '@acme-staff/contracts/auth';

import { AuthAccessPolicy } from '../../domain';
import type { IAuthCommonReadRepositoryPort } from '../../outbound';

export class AuthCommonAssertManagesCase {
  constructor(private readonly readRepository: IAuthCommonReadRepositoryPort) {}

  public async execute(command: IAuthCommonAssertManagesCommand): Promise<void> {
    const { userId } = command;
    const user = await this.readRepository.lockActiveOne(userId);

    AuthAccessPolicy.assertManages(user?.roles ?? []);
  }
}
