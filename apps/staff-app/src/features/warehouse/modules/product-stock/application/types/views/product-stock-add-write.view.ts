import type { IProductStockAddLedgerPayload } from '../../../domain';
import type { IProductStockView } from './product-stock.view';

export interface IProductStockAddWriteView {
  stockOnHand: IProductStockView;
  productStockId: string;
  productStockLedgerPayload: IProductStockAddLedgerPayload;
}
