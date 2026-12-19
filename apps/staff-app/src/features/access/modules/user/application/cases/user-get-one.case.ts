import { Injectable } from '@nestjs/common';

import { UserGetOneModel } from '../../domain';
import { UserAccessService } from '../services/user-access.service';
import type { IUserGetOneCommand, IUserView } from '../types';

@Injectable()
export class UserGetOneCase {
  constructor(private readonly accessService: UserAccessService) {}

  public async execute(command: IUserGetOneCommand): Promise<IUserView> {
    const { userId } = command;
    const user = await this.accessService.load({ userId }, UserGetOneModel.reconstitute);

    return user.toSnapshot();
  }
}
