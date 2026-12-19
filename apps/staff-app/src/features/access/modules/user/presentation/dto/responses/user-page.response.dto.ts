import { PageResponseType } from '@acme-libs/http';

import { UserResponseDto } from './user.response.dto';

export class UserPageResponseDto extends PageResponseType(UserResponseDto) {}
