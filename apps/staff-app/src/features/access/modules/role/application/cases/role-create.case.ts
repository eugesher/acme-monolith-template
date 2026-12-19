import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { RoleCandidateModel, RoleCreateModel, RoleNameTakenException } from '../../domain';
import {
  ROLE_CREATE_REPOSITORY_PORT,
  ROLE_TRANSACTION_PORT,
  RoleCreateInsertOutcomeEnum,
  type IRoleCreateRepositoryPort,
  type IRoleTransactionPort,
} from '../../outbound';
import type { IRoleCreateCommand, IRoleView } from '../types';

@Injectable()
export class RoleCreateCase {
  constructor(
    @Inject(ROLE_CREATE_REPOSITORY_PORT)
    private readonly repository: IRoleCreateRepositoryPort,
    @Inject(ROLE_TRANSACTION_PORT)
    private readonly transaction: IRoleTransactionPort,
    @InjectPinoLogger(RoleCreateCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IRoleCreateCommand): Promise<IRoleView> {
    const { name, description, permissionCodes } = command;
    const roleCandidate = RoleCandidateModel.create({ name, description, permissionCodes });
    const createdRole = await this.transaction.run(() => this.create(roleCandidate));
    const roleLoggerPayload = createdRole.toLoggerPayload();

    this.logger.info(roleLoggerPayload, 'Role created');

    return createdRole.toSnapshot();
  }

  private async create(candidate: RoleCandidateModel): Promise<RoleCreateModel> {
    const roleInsertPayload = candidate.toInsertPayload();
    const insertResult = await this.repository.insert(roleInsertPayload);

    if (insertResult.outcome === RoleCreateInsertOutcomeEnum.DUPLICATE) {
      throw new RoleNameTakenException(roleInsertPayload.name);
    }

    const rolePermissions = candidate.createRolePermissions(insertResult.id);

    await this.repository.insertRolePermissions(rolePermissions);

    const roleRecord = await this.repository.findInserted(insertResult.id);

    return RoleCreateModel.reconstitute(roleRecord);
  }
}
