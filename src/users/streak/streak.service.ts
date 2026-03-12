import { Injectable } from '@nestjs/common';
import { RedisService } from 'src/redis/redis.service';

@Injectable()
export class StreakService {
  constructor(private redisService: RedisService) {}

  async updateAndGetStreak(userId: string) {
    if (!userId) return { currentStreak: 0, longestStreak: 0 };

    const client = this.redisService.getClient();
    const key = `streak:${userId}`;
    const data = await client.get(key);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];

    let streak = data
      ? JSON.parse(data)
      : { count: 0, lastDate: null, longest: 0 };

    // Forzar que longest exista
    streak.longest = streak.longest || 0;

    if (!streak.lastDate) {
      streak.count = 1;
    } else {
      const lastDate = new Date(streak.lastDate);
      lastDate.setHours(0, 0, 0, 0);

      const diffTime = today.getTime() - lastDate.getTime();
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        streak.count += 1;
      } else if (diffDays > 1) {
        streak.count = 1;
      }
      // Si es 0, no hace nada (ya entró hoy)
    }

    streak.lastDate = todayStr;

    if (streak.count > streak.longest) {
      streak.longest = streak.count;
    }

    await client.set(key, JSON.stringify(streak));

    console.log(`Racha actualizada para ${userId}:`, streak); // Log crucial

    return {
      currentStreak: streak.count,
      longestStreak: streak.longest,
    };
  }
}
