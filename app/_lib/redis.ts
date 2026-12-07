import { createClient } from 'redis'

const globalForRedis = globalThis as unknown as {
  redis: ReturnType<typeof createClient> | undefined
}

export function getRedis() {
  if (!globalForRedis.redis) {
    globalForRedis.redis = createClient({ url: process.env.REDIS_URL })
    globalForRedis.redis.on('error', err => console.error('Redis error:', err))
    globalForRedis.redis.connect().catch(err => console.error('Redis connect error:', err))
  }
  return globalForRedis.redis
}
