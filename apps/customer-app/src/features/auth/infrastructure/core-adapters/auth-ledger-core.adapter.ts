import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { ActorTypeEnum } from '@acme-core/domain/actor';
import { LedgerActionEnum, LedgerSubjectTypeEnum } from '@acme-core/domain/ledger';
import { LEDGER_CORE_PORT, type ILedgerCorePort } from '@acme-core/contracts/ledger';

import {
  AUTH_LEDGER_PORT,
  type IAuthLedgerAppendRegisteredCommand,
  type IAuthLedgerPort,
} from '../../outbound';

@Injectable()
export class AuthLedgerCoreAdapter implements IAuthLedgerPort {
  public static readonly PROVIDER: ClassProvider<IAuthLedgerPort> = {
    provide: AUTH_LEDGER_PORT,
    useClass: AuthLedgerCoreAdapter,
  };

  constructor(
    @Inject(LEDGER_CORE_PORT)
    private readonly ledger: ILedgerCorePort,
  ) {}

  public async appendRegistered(command: IAuthLedgerAppendRegisteredCommand): Promise<void> {
    const { id, createdAt } = command.customer;

    await this.ledger.enqueue({
      operationKey: `customer-registered:${id}`,
      subjectType: LedgerSubjectTypeEnum.CUSTOMER,
      subjectId: id,
      action: LedgerActionEnum.CUSTOMER_REGISTERED,
      actorType: ActorTypeEnum.CUSTOMER,
      actorId: id,
      payload: {},
      occurredAt: createdAt,
    });
  }
}
