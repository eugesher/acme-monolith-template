import { PageResponseType } from '@acme-libs/http';

import { ProductShortResponseDto } from './product-short.response.dto';

export class CatalogProductPageResponseDto extends PageResponseType(ProductShortResponseDto) {}
