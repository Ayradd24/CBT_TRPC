import Redis from "ioredis";

type MemoryEntry = {
  value: string;
  expiresAt: number | null;
};

const globalForRedis = globalThis as unknown as {
  __redisClient?: Redis | null;
  __redisAttempted?: boolean;
  __redisAvailable?: boolean;
  __memoryCache?: Map<string, MemoryEntry>;
};

const memoryCache = (globalForRedis.__memoryCache ??= new Map<string, MemoryEntry>());

function getMemoryValue(key: string): string | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt !== null && Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value;
}

function setMemoryValue(key: string, value: string, ttlSeconds?: number): void {
  memoryCache.set(key, {
    value,
    expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null,
  });
}

function getRedisClient(): Redis | null {
  if (globalForRedis.__redisClient !== undefined) {
    return globalForRedis.__redisClient;
  }
  const url = process.env.REDIS_URL;
  if (!url) {
    globalForRedis.__redisClient = null;
    globalForRedis.__redisAvailable = false;
    return null;
  }

  try {
    const client = new Redis(url, {
      maxRetriesPerRequest: 1,
      enableReadyCheck: true,
      lazyConnect: true,
      retryStrategy: (times) => (times > 2 ? null : Math.min(times * 200, 1000)),
    });

    client.on("ready", () => {
      globalForRedis.__redisAvailable = true;
    });
    client.on("error", () => {
      globalForRedis.__redisAvailable = false;
    });
    client.on("close", () => {
      globalForRedis.__redisAvailable = false;
    });

    globalForRedis.__redisClient = client;
    return client;
  } catch {
    globalForRedis.__redisClient = null;
    globalForRedis.__redisAvailable = false;
    return null;
  }
}

async function ensureRedisReady(): Promise<Redis | null> {
  const client = getRedisClient();
  if (!client) return null;
  if (client.status === "ready") return client;
  if (globalForRedis.__redisAttempted && !globalForRedis.__redisAvailable) {
    return null;
  }
  globalForRedis.__redisAttempted = true;
  try {
    await client.connect();
    globalForRedis.__redisAvailable = (client.status as string) === "ready";
    return globalForRedis.__redisAvailable ? client : null;
  } catch {
    globalForRedis.__redisAvailable = false;
    return null;
  }
}

export async function cacheGetJson<T>(key: string): Promise<T | null> {
  const client = await ensureRedisReady();
  if (client) {
    try {
      const raw = await client.get(key);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      // Fallback to in-memory cache
    }
  }
  const raw = getMemoryValue(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function cacheSetJson(
  key: string,
  value: unknown,
  ttlSeconds = 300
): Promise<void> {
  const serialized = JSON.stringify(value);
  setMemoryValue(key, serialized, ttlSeconds);

  const client = await ensureRedisReady();
  if (client) {
    try {
      await client.set(key, serialized, "EX", ttlSeconds);
    } catch {
      // Ignore Redis transient errors during dev fallback
    }
  }
}

export async function cacheDelete(key: string): Promise<void> {
  memoryCache.delete(key);
  const client = await ensureRedisReady();
  if (client) {
    try {
      await client.del(key);
    } catch {
      // Ignore
    }
  }
}

export async function recordAttemptHeartbeat(
  assignmentId: number,
  userId: number,
  answeredCount: number
): Promise<void> {
  const payload = JSON.stringify({
    answeredCount,
    lastSeenAt: Date.now(),
  });
  const key = `exam:session:${assignmentId}:heartbeat:${userId}`;
  setMemoryValue(key, payload, 120);
  const client = await ensureRedisReady();
  if (client) {
    try {
      await client.hset(`exam:session:${assignmentId}:heartbeats`, String(userId), payload);
      await client.expire(`exam:session:${assignmentId}:heartbeats`, 7200);
    } catch {
      // Ignore
    }
  }
}
