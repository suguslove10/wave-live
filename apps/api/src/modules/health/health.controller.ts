import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { HealthService } from './health.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private healthService: HealthService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Basic health check' })
  async check() {
    return this.healthService.checkBasic();
  }

  @Public()
  @Get('ready')
  @ApiOperation({ summary: 'Readiness check (DB, Redis, MediaMTX)' })
  async ready() {
    return this.healthService.checkReadiness();
  }

  @Public()
  @Get('live')
  @ApiOperation({ summary: 'Liveness check' })
  async live() {
    return { status: 'live' };
  }
}
