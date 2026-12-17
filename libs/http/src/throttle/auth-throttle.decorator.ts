import { SetMetadata, type CustomDecorator } from '@nestjs/common';

import { ThrottleMetadataKeyEnum } from './throttle-metadata-key.enum';

export const AuthThrottle = (): CustomDecorator => SetMetadata(ThrottleMetadataKeyEnum.AUTH, true);
