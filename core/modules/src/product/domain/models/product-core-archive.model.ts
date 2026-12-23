import { VersionedEntity } from '@acme-libs/domain';
import { ProductStatusEnum } from '@acme-core/domain/product';

import type {
  IProductCoreArchiveLedgerPayload,
  IProductCoreArchiveLedgerPayloadBuild,
  IProductCoreArchiveReconstitute,
  IProductCoreArchiveUpdatePayload,
} from '../types';

export class ProductCoreArchiveModel extends VersionedEntity {
  public get isArchived(): boolean {
    return this._status === ProductStatusEnum.ARCHIVED;
  }

  public get status(): ProductStatusEnum {
    return this._status;
  }

  private constructor(
    id: string,
    private readonly sku: string,
    private _status: ProductStatusEnum,
    version: number,
    private readonly updatedAt: Date,
  ) {
    super(id, version);
  }

  public static reconstitute(record: IProductCoreArchiveReconstitute): ProductCoreArchiveModel {
    const { id, sku, status, version, updatedAt } = record;

    return new ProductCoreArchiveModel(id, sku, status, version, updatedAt);
  }

  public archive(): void {
    if (this.isArchived) {
      return;
    }

    this._status = ProductStatusEnum.ARCHIVED;
    this.bumpVersion();
  }

  public toUpdatePayload(versionAsRead: number): IProductCoreArchiveUpdatePayload {
    return { id: this.id, versionAsRead, status: this.status, version: this.version };
  }

  public toLedgerPayload(
    params: IProductCoreArchiveLedgerPayloadBuild,
  ): IProductCoreArchiveLedgerPayload {
    const { previousStatus, actorType, actorId } = params;

    return {
      subjectId: this.id,
      actorType,
      actorId,
      version: this.version,
      occurredAt: this.updatedAt.toISOString(),
      payload: { sku: this.sku, previousStatus },
    };
  }
}
