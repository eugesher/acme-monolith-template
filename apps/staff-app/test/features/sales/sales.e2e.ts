import { OrderE2E } from './modules/order/order.e2e';
import type { AppE2EContext } from '../../context/app-e2e.context';

export class SalesE2E {
  private constructor(private readonly orderE2E: OrderE2E) {}

  public static of(ctx: AppE2EContext): SalesE2E {
    return new SalesE2E(OrderE2E.of(ctx));
  }

  public execute(): void {
    describe('Order', () => {
      this.orderE2E.getMany();
      this.orderE2E.getOne();
      this.orderE2E.getTags();
      this.orderE2E.replaceTags();
    });
  }
}
