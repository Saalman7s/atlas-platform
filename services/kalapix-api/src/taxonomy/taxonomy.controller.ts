import { Controller, Post } from '@nestjs/common';
import { TaxonomyService } from './taxonomy.service';

@Controller('api/v1/taxonomy')
export class TaxonomyController {
  constructor(private readonly taxonomyService: TaxonomyService) {}

  @Post('import-wecobox')
  async importWecobox() {
    return this.taxonomyService.enqueueImportWecoboxTaxonomy();
  }
}
