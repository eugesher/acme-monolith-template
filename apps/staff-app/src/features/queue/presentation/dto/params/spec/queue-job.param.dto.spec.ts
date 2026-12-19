import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { QueueJobParamDto } from '../queue-job.param.dto';

describe('QueueJobParamDto', () => {
  it.each([
    ['the name of a queue and the id of a job', { queueName: 'ledger-append', jobId: '42' }],
    [
      'the stock queue and an id of 128 characters',
      { queueName: 'product-stock-post-subtract', jobId: '4'.repeat(128) },
    ],
  ])('accepts %s', (_case, params) => {
    const dto = plainToInstance(QueueJobParamDto, params);

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it.each([
    ['an unknown queue', { queueName: 'unknown', jobId: '42' }, 'queueName', ['isEnum']],
    [
      'an id of 129 characters',
      { queueName: 'ledger-append', jobId: '4'.repeat(129) },
      'jobId',
      ['maxLength'],
    ],
    ['a missing id', { queueName: 'ledger-append' }, 'jobId', ['maxLength', 'isString']],
  ])('rejects %s', (_case, params, property, constraints) => {
    const dto = plainToInstance(QueueJobParamDto, params);

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe(property);
    expect(Object.keys(errors[0].constraints ?? {})).toEqual(constraints);
  });
});
