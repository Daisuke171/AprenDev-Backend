import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthGateway } from './auth.gateway';
import { AuthService } from './auth.service';
import { RedisService } from '../redis/redis.service';
import { HashService } from '../security/hash.service';
import { AuthController } from './auth.controller';
import { RedisModule } from 'src/redis/redis.module';

@Module({
  imports: [
    JwtModule.register({
      secret: 'SUPER_SECRET_KEY', // chore: crear un env
      signOptions: { expiresIn: '1h' },
    }),
    RedisModule,
  ],
  providers: [AuthGateway, AuthService, HashService],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
