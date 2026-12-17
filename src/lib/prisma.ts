import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma || new PrismaClient({
  log: ['error', 'warn'], // Query logging disabled per FIND-008
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

// Helper for RLS-aware queries
// Note: Prisma doesn't natively support SET ROLE
// For RLS, we rely on Supabase's built-in RLS with auth.uid()
// Use Supabase client for user-scoped queries, Prisma for admin/service operations
export function getPrismaForUser(userId: string) {
  return prisma
}