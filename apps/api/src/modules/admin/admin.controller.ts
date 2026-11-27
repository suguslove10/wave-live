import { Controller, Get, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole, AccountStatus, BroadcastStatus, ReportStatus } from '@prisma/client';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@ApiBearerAuth()
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Admin overview metrics' })
  async getDashboard() {
    return this.adminService.getDashboardOverview();
  }

  @Get('users')
  @ApiOperation({ summary: 'List and search platform users' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'role', enum: UserRole, required: false })
  @ApiQuery({ name: 'search', required: false })
  async getUsers(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('role') role?: UserRole,
    @Query('search') search?: string,
  ) {
    return this.adminService.getUsers(parseInt(page, 10), parseInt(limit, 10), role, search);
  }

  @Patch('users/:id/status')
  @ApiOperation({ summary: 'Enable or disable a user account' })
  async updateUserStatus(
    @Param('id') id: string,
    @Body('status') status: AccountStatus,
  ) {
    return this.adminService.updateUserStatus(id, status);
  }

  @Patch('users/:id/role')
  @ApiOperation({ summary: 'Change user role' })
  async updateUserRole(
    @Param('id') id: string,
    @Body('role') role: UserRole,
  ) {
    return this.adminService.updateUserRole(id, role);
  }

  @Get('broadcasts')
  @ApiOperation({ summary: 'List all platform broadcasts' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', enum: BroadcastStatus, required: false })
  async getBroadcasts(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('status') status?: BroadcastStatus,
  ) {
    return this.adminService.getBroadcasts(parseInt(page, 10), parseInt(limit, 10), status);
  }

  @Get('reports')
  @ApiOperation({ summary: 'List moderation reports' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getReports(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.adminService.getReports(parseInt(page, 10), parseInt(limit, 10));
  }

  @Patch('reports/:id')
  @ApiOperation({ summary: 'Resolve or dismiss a moderation report' })
  async resolveReport(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
    @Body('status') status: ReportStatus,
  ) {
    return this.adminService.resolveReport(id, adminId, status);
  }
}
