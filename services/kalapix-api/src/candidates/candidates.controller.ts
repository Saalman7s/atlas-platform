import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CandidatesQueryDto } from './dto/candidates-query.dto';
import { CandidatesFacetsQueryDto } from './dto/candidates-facets-query.dto';
import { ApproveCandidatesDto } from './dto/approve-candidates.dto';
import { BarcodeDto } from './dto/barcode.dto';
import { RevokeCandidateDto } from './dto/revoke-candidate.dto';
import { CandidatesService } from './candidates.service';

@Controller('api/v1/candidates')
export class CandidatesController {
  constructor(private readonly candidatesService: CandidatesService) {}

  @Get('facets')
  async facets(@Query() query: CandidatesFacetsQueryDto) {
    return this.candidatesService.getFacets('pending', query);
  }

  @Get('approved')
  async listApproved(@Query() query: CandidatesQueryDto) {
    return this.candidatesService.listApproved(query);
  }

  @Get('approved/facets')
  async approvedFacets(@Query() query: CandidatesFacetsQueryDto) {
    return this.candidatesService.getFacets('approved', query);
  }

  @Get()
  async listPending(@Query() query: CandidatesQueryDto) {
    return this.candidatesService.listPending(query);
  }

  @Post('approve')
  async approve(@Body() dto: ApproveCandidatesDto) {
    return this.candidatesService.approve(dto.barcode, dto.candidateIds);
  }

  @Post('reject')
  async reject(@Body() dto: BarcodeDto) {
    return this.candidatesService.rejectAll(dto.barcode);
  }

  @Post('revoke')
  async revoke(@Body() dto: RevokeCandidateDto) {
    return this.candidatesService.revoke(dto.candidateId);
  }

  @Post('clear-rejected')
  async clearRejected(@Body() dto: BarcodeDto) {
    return this.candidatesService.clearRejected(dto.barcode);
  }

  @Post('repair-wecobox')
  async repairWecobox() {
    return this.candidatesService.repairWecobox();
  }
}
