import { UserNotFoundException } from '../../domain';
import type { IUserReadRepositoryPort, IUserView } from '../../outbound';
import type { IUserGetOneCommand } from '../types';

export class UserGetOneCase {
  constructor(private readonly readRepository: IUserReadRepositoryPort) {}

  public async execute(command: IUserGetOneCommand): Promise<IUserView> {
    const { userId } = command;
    const user = await this.readRepository.findOne(userId);

    if (!user) {
      throw new UserNotFoundException(userId);
    }

    return user;
  }
}
