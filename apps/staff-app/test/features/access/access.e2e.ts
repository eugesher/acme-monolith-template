import { PermissionE2E } from './modules/permission/permission.e2e';
import { RoleE2E } from './modules/role/role.e2e';
import { UserE2E } from './modules/user/user.e2e';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class AccessE2E {
  private constructor(
    private readonly permissionE2E: PermissionE2E,
    private readonly roleE2E: RoleE2E,
    private readonly userE2E: UserE2E,
  ) {}

  public static of(ctx: AppE2EContext): AccessE2E {
    return new AccessE2E(PermissionE2E.of(ctx), RoleE2E.of(ctx), UserE2E.of(ctx));
  }

  public execute(): void {
    describe('Permission', () => {
      this.permissionE2E.getMany();
    });

    describe('Role', () => {
      this.roleE2E.getMany();
      this.roleE2E.getOne();
      this.roleE2E.getPermissions();
      this.roleE2E.create();
      this.roleE2E.reassignPermissions();
    });

    describe('User', () => {
      this.userE2E.getMany();
      this.userE2E.getOne();
      this.userE2E.getRoles();
      this.userE2E.register();
      this.userE2E.reassignRoles();
      this.userE2E.disable();
      this.userE2E.enable();
    });
  }
}
