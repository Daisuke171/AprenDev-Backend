import { Injectable, OnModuleInit } from '@nestjs/common';
import { createClient } from 'redis';

type RedisClient = ReturnType<typeof createClient>;

@Injectable()
export class RedisService implements OnModuleInit {
  private client: RedisClient;

   constructor() {
    // Use REDIS_URL if present, otherwise default based on environment
    // When running locally (pnpm dev): use localhost without password
    // When running in Docker: use redis service name
    const url = process.env.REDIS_URL || 'redis://localhost:6379';

    this.client = createClient({
      url,
      socket: {
        // simple reconnect strategy: wait n * 50ms up to ~2.5s
        reconnectStrategy: (retries: number) => Math.min(retries * 50, 2500),
      },
    });
  } 

  async onModuleInit() {
    // Log Redis errors but avoid crashing the whole app if Redis is down
    this.client.on('error', (err) => console.error('Redis error', err));

   try {
     await this.client.connect();
       console.log('Redis conectado');
     //PRUEBA TEST
      const valor = await this.client.get('prueba');
       console.log('--- TEST DE CONEXIÓN ---');
      console.log('¿NestJS ve la llave ?:', valor);
       console.log('------------------------');
    } catch (err) {
      // If initial connect fails, log a warning and allow the app to continue.
      // The client's reconnectStrategy will attempt retries after this.
      console.warn(
        'Redis connection failed on startup — continuing without Redis for now. Error:',
        err?.message ?? err,
      );
    }
  }

  getClient(): RedisClient {
     return this.client;
   }
}
