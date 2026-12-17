import { ApiOverloadResponse } from '../api-overload-response.decorator';
import { ErrorResponseDto } from '../error.response.dto';

describe('ApiOverloadResponse', () => {
  it('documents 503 with the error body', () => {
    class ItemController {
      @ApiOverloadResponse()
      public hash(this: void): string {
        return 'hashed';
      }
    }

    const responses: unknown = Reflect.getMetadata(
      'swagger/apiResponse',
      ItemController.prototype.hash,
    );

    expect(responses).toEqual({
      503: { type: ErrorResponseDto, isArray: false, description: 'SERVICE_UNAVAILABLE' },
    });
  });
});
