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

/** Whether the account already has a password (credential) row. */
export async function getPasswordStatus(
  userId: string,
): Promise<{ hasPassword: boolean }> {
  const credential = await prisma.account.findFirst({
    where: { userId, providerId: "credential" },
    select: { password: true },
  });

  return { hasPassword: Boolean(credential?.password) };
}
