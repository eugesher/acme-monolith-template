import type { IncomingMessage } from 'http';

import { E2EArrayBodyRecorder } from '../e2e-array-body.recorder';

describe('E2EArrayBodyRecorder', () => {
  const answer = (body: string, contentType: string): jest.Mock => {
    const send = jest.fn();
    const request = { method: 'GET', url: '/api/items' } as IncomingMessage;
    const response = {
      statusCode: 200,
      send,
      getHeader: () => contentType,
    };
    const next = jest.fn();

    E2EArrayBodyRecorder.record(request, response as never, next);
    (response.send as (body: string) => unknown)(body);

    expect(next).toHaveBeenCalledTimes(1);

    return send;
  };

  afterEach(() => {
    E2EArrayBodyRecorder.extract();
  });

  it('records a JSON answer whose body is an array and still sends it', () => {
    const send = answer('[{"id":"1"}]', 'application/json; charset=utf-8');

    expect(send).toHaveBeenCalledWith('[{"id":"1"}]');
    expect(E2EArrayBodyRecorder.extract()).toEqual(['GET /api/items 200']);
  });

  it.each([
    ['an object', '{"data":[]}', 'application/json; charset=utf-8'],
    ['a page of HTML', '[if IE]', 'text/html; charset=utf-8'],
  ])('does not record %s', (_case, body, contentType) => {
    answer(body, contentType);

    expect(E2EArrayBodyRecorder.extract()).toEqual([]);
  });

  it('forgets the recorded answers once they are extracted', () => {
    answer('[]', 'application/json');

    E2EArrayBodyRecorder.extract();

    expect(E2EArrayBodyRecorder.extract()).toEqual([]);
  });
});
