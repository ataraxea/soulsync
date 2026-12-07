import { Prisma } from '../../generated/prisma/client.js';

export async function retryUniqueConflict<T>(
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return operation();
    }

    throw error;
  }
}