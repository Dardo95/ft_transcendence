/** HTTP endpoints for per-user stats, match history, and global leaderboard stats. */
import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { MatchHistoryQueryDto } from './dto/match-history-query.dto.js';
import { StatsService } from './stats.service.js';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class StatsController {
  constructor(private readonly stats: StatsService) {}

  /** Returns aggregated match statistics for the authenticated user. */
  @Get('me/stats')
  me(@CurrentUser('sub') userId: number) {
    return this.stats.getByUserId(userId);
  }

  /** Returns paginated match history for the authenticated user. */
  @Get('me/matches')
  myMatches(
    @CurrentUser('sub') userId: number,
    @Query() query: MatchHistoryQueryDto
  ) {
    return this.stats.getMatches(userId, query);
  }

  /** Returns aggregated match statistics for a user by username. */
  @Get(':username/stats')
  byUsername(@Param('username') username: string) {
    return this.stats.getByUsername(username);
  }
}

@Controller('stats')
@UseGuards(JwtAuthGuard)
export class GlobalStatsController {
  constructor(private readonly stats: StatsService) {}

  /** Returns global totals, top map, and the ranked player leaderboard. */
  @Get('global')
  global() {
    return this.stats.getGlobalStats();
  }
}
