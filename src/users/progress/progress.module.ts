// src/progress/progress.module.ts
import { Module } from '@nestjs/common';
import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';
import { AuthService } from 'src/auth/auth.service'; // Asegúrate de que la ruta sea correcta
import { AuthModule } from 'src/auth/auth.module';     // Necesitamos importar el AuthModule
import { RedisModule } from 'src/redis/redis.module';   // Y el RedisModule
import { StreakService } from '../streak/streak.service';

@Module({
  imports: [AuthModule, RedisModule], // Importamos los módulos que tus servicios necesitan
  controllers: [ProgressController],
  providers: [ProgressService, StreakService],
})
export class ProgressModule {}