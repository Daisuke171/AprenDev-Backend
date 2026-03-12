import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { SecurityModule } from './security/security.module';
import { RedisService } from './redis/redis.service';
import { CodingWarWsService } from './modules/games/coding-war-ws/coding-war-ws.service';
import { CodingWarWsModule } from './modules/games/coding-war-ws/coding-war-ws.module';
import { RedisModule } from './redis/redis.module';
import { UsersModule } from './users/users.module';
import { ProgressModule } from 'src/users/progress/progress.module';

@Module({
  imports: [
    ProgressModule,
    AuthModule,
    SecurityModule,
    CodingWarWsModule,
    RedisModule,
    UsersModule,
  ],
  controllers: [AppController],
  providers: [AppService, CodingWarWsService],
})
export class AppModule {}
