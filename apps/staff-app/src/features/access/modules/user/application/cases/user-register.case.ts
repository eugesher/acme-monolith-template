import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { UserCandidateModel, UserEmailTakenException, UserRegisterModel } from '../../domain';
import {
  USER_CREDENTIALS_PORT,
  USER_REGISTER_REPOSITORY_PORT,
  USER_TRANSACTION_PORT,
  UserRegisterInsertOutcomeEnum,
  type IUserCredentialsPort,
  type IUserRegisterRepositoryPort,
  type IUserTransactionPort,
} from '../../outbound';
import type { IUserRegisterCommand, IUserView } from '../types';

@Injectable()
export class UserRegisterCase {
  constructor(
    @Inject(USER_REGISTER_REPOSITORY_PORT)
    private readonly repository: IUserRegisterRepositoryPort,
    @Inject(USER_CREDENTIALS_PORT)
    private readonly credentials: IUserCredentialsPort,
    @Inject(USER_TRANSACTION_PORT)
    private readonly transaction: IUserTransactionPort,
    @InjectPinoLogger(UserRegisterCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IUserRegisterCommand): Promise<IUserView> {
    const { email, password, roleIds } = command;

    UserCandidateModel.assertPasswordStrength(password);

    const passwordHash = await this.credentials.hashPassword(password);
    const userCandidate = UserCandidateModel.create({ email, passwordHash, roleIds });

    userCandidate.assertEmail();

    const registeredUser = await this.transaction.run(() => this.register(userCandidate));
    const userLoggerPayload = registeredUser.toLoggerPayload();

    this.logger.info(userLoggerPayload, 'User registered');

    return registeredUser.toSnapshot();
  }

  private async register(candidate: UserCandidateModel): Promise<UserRegisterModel> {
    const userInsertPayload = candidate.toInsertPayload();
    const insertResult = await this.repository.insert(userInsertPayload);

    if (insertResult.outcome === UserRegisterInsertOutcomeEnum.DUPLICATE) {
      throw new UserEmailTakenException();
    }

    const roles = await this.repository.findRoles(candidate.distinctRoleIds);

    candidate.assertRoles(roles);

    const userRoles = candidate.createUserRoles(insertResult.id);

    await this.repository.insertUserRoles(userRoles);

    const userRecord = await this.repository.findInserted(insertResult.id);

    return UserRegisterModel.reconstitute(userRecord);
  }
}
