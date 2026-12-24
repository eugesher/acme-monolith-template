import type { IRoleReadRepositoryPort } from '../../outbound';
import type { IRoleGetManyView } from '../types';

export class RoleGetManyCase {
  constructor(private readonly readRepository: IRoleReadRepositoryPort) {}

  public async execute(): Promise<IRoleGetManyView> {
    const data = await this.readRepository.list();

    return { data };
  }
}
