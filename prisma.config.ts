import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Prisma ORM v7+: la conexión se configura aquí, no en schema.prisma.
// Para migraciones se usa la conexión DIRECTA de Supabase (puerto 5432).
// En tiempo de ejecución, PrismaClient usa la conexión con pooler (DATABASE_URL)
// mediante un driver adapter (@prisma/adapter-pg).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DIRECT_URL"),
  },
});