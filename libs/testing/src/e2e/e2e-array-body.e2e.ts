import { E2EArrayBodyRecorder } from './e2e-array-body.recorder';

afterEach(() => {
  expect(E2EArrayBodyRecorder.extract()).toEqual([]);
});
