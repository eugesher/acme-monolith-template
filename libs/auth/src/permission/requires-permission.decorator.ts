import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiExtension } from '@nestjs/swagger';

import {
  AuthMetadataKeyEnum,
  AuthOpenApiExtensionEnum,
  type PermissionCodeEnum,
} from '@acme-libs/kernel';

export const RequiresPermission = (
  permission: PermissionCodeEnum,
): MethodDecorator & ClassDecorator =>
  applyDecorators(
    SetMetadata(AuthMetadataKeyEnum.PERMISSION, permission),
    ApiExtension(AuthOpenApiExtensionEnum.PERMISSION, permission),
  );
