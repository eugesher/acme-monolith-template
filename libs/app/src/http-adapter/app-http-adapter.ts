import { NodeAdapter } from '@nestjs/platform-node';
import { existsSync, readFileSync } from 'fs';
import { parseEnv } from 'util';

import { ConfigSchema, EnvHelper } from '@acme-libs/config';
import type { AppNameEnum } from '@acme-libs/kernel';

export class AppHttpAdapter {
  private static readonly TRUSTED_PROXIES = 'HTTP_TRUSTED_PROXIES';

  public static create(appName: AppNameEnum): NodeAdapter {
    const trustProxy = AppHttpAdapter.trustedProxies(appName);

    return new NodeAdapter(trustProxy === '' ? {} : { trustProxy });
  }

  private static trustedProxies(appName: AppNameEnum): string {
    const key = AppHttpAdapter.TRUSTED_PROXIES;
    const files = EnvHelper.appEnvFilePaths(appName).filter((file) => existsSync(file));
    const fileValues = files.map((file) => parseEnv(readFileSync(file, 'utf8'))[key]);
    const value = process.env[key] ?? fileValues.findLast((fileValue) => fileValue !== undefined);
    const { error } = ConfigSchema.TRUSTED_PROXIES.validate(value);

    return error === undefined && value !== undefined ? value : '';
  }
}
