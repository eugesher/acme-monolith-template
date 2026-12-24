import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { QueueNameParamDto } from '../queue-name.param.dto';

describe('QueueNameParamDto', () => {
  it.each([
    ['the ledger queue', 'ledger-append'],
    ['the stock queue', 'product-stock-post-subtract'],
  ])('accepts %s', (_case, queueName) => {
    const dto = plainToInstance(QueueNameParamDto, { queueName });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it.each([
    ['an unknown queue', { queueName: 'unknown' }, ['isIn']],
    ['a scheduled queue', { queueName: 'product-sold-out-archive' }, ['isIn']],
    ['a missing name', {}, ['isIn']],
  ])('rejects %s', (_case, params, constraints) => {
    const dto = plainToInstance(QueueNameParamDto, params);

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('queueName');
    expect(Object.keys(errors[0].constraints ?? {})).toEqual(constraints);
  });
});
