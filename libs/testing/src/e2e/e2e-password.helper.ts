export class E2EPasswordHelper {
  public static hashOf(passes: number): string {
    const salt = Buffer.alloc(16, 1).toString('base64').replace(/=+$/, '');
    const digest = Buffer.alloc(32, 1).toString('base64').replace(/=+$/, '');

    return `$argon2id$v=19$m=19456,t=${passes},p=1$${salt}$${digest}`;
  }
}
