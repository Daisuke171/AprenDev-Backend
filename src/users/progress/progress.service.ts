import { Injectable } from '@nestjs/common';
import { RedisService } from 'src/redis/redis.service';

@Injectable()
export class ProgressService {
  constructor(private readonly redisService: RedisService) {}

  // Usamos el username para la llave de Redis
  private getProgressKey(username: string): string {
    return `user:${username}:completed_lessons`;
  }

  async completeLesson(username: string, lessonId: string): Promise<void> {
    const key = this.getProgressKey(username);
    await this.redisService.getClient().sAdd(key, lessonId);
  }

  async getAllCompletedLessons(username: string): Promise<string[]> {
    const key = this.getProgressKey(username);
    const result = await this.redisService.getClient().sMembers(key);
    return (result || []) as string[];
  }
  
  
}