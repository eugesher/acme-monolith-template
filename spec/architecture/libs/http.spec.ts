import '../../support/lint';

describe('the http lib', () => {
  it('the http lib MAY import @nestjs/swagger for the page query of a list', async () => {
    await expect({
      file: 'libs/http/src/pagination/__fixture__.ts',
      code: 'import { ApiPropertyOptional } from "@nestjs/swagger";',
    }).toPassArchitectureLint();
  });
});
