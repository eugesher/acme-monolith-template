import { UserNotFoundException } from '../../domain';
import type { IUserReadRepositoryPort } from '../../outbound';
import type { IUserGetRolesCommand, IUserRolesView } from '../types';

export class UserGetRolesCase {
  constructor(private readonly readRepository: IUserReadRepositoryPort) {}

  public async execute(command: IUserGetRolesCommand): Promise<IUserRolesView> {
    const { userId } = command;
    const user = await this.readRepository.findOne(userId);

    if (!user) {
      throw new UserNotFoundException(userId);
    }

    const data = await this.readRepository.findRoles(user.roleIds);

    return { data };
  }
}
