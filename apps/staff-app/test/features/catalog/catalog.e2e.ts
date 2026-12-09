import { ProductE2E } from './modules/product/product.e2e';
import type { AppE2EContext } from '../../context/app-e2e.context';

export class CatalogE2E {
  private constructor(private readonly productE2E: ProductE2E) {}

  public static of(ctx: AppE2EContext): CatalogE2E {
    return new CatalogE2E(ProductE2E.of(ctx));
  }

  public execute(): void {
    describe('Product', () => {
      this.productE2E.getMany();
      this.productE2E.getOne();
      this.productE2E.create();
      this.productE2E.update();
      this.productE2E.archive();
      this.productE2E.publish();
      this.productE2E.getTags();
      this.productE2E.replaceTags();
    });
  }
}
