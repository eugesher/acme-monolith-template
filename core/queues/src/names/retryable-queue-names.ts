import { QueueNameEnum } from './queue-name.enum';

export const RETRYABLE_QUEUE_NAMES: readonly QueueNameEnum[] = [
  QueueNameEnum.LEDGER_APPEND,
  QueueNameEnum.PRODUCT_STOCK_POST_SUBTRACT,
];
