import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiExtension } from '@nestjs/swagger';

import { AuthMetadataKeyEnum, AuthOpenApiExtensionEnum } from '@acme-libs/kernel';

export const RequiresPermission = <TPermissionCode extends string = never>(
  permission: NoInfer<TPermissionCode>,
): MethodDecorator & ClassDecorator =>
  applyDecorators(
    SetMetadata(AuthMetadataKeyEnum.PERMISSION, permission),
    ApiExtension(AuthOpenApiExtensionEnum.PERMISSION, permission),
  );
