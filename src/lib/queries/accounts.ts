import "server-only";

import { prisma } from "@/lib/prisma";

export type ConnectedAccount = {
  id: string;
  providerId: string;
  createdAt: Date;
};

/** Better Auth stores one row per sign-in method (credential, google, ...). */
export async function getConnectedAccounts(
  userId: string,
): Promise<ConnectedAccount[]> {
  return prisma.account.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: { id: true, providerId: true, createdAt: true },
  });
}
