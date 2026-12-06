import { Module } from '@nestjs/common';
import { PrismaModule } from '../database/prisma.module.js';
import { GameModule } from '../game/game.module.js';
import { MatchRecorderService } from './match-recorder.service.js';
import { StatsController } from './stats.controller.js';
import { StatsService } from './stats.service.js';

@Module({
  imports: [PrismaModule, GameModule],
  controllers: [StatsController],
  providers: [StatsService, MatchRecorderService],
})
export class StatsModule {}
