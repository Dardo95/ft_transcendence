/** Root NestJS module wiring all feature modules together. */
import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module.js';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ChatModule } from './chat/chat.module.js';
import { GameModule } from './game/game.module.js';
import { StatsModule } from './stats/stats.module.js';

@Module({
  imports: [
    HealthModule,
    UsersModule,
    AuthModule,
    ChatModule,
    GameModule,
    StatsModule,
  ],
})
export class AppModule {}
