import type { Metadata } from "next";

import { SignInForm } from "@/components/auth/sign-in-form";
import { env } from "@/lib/env";
import { googleSignInErrorMessage } from "@/lib/auth-messages";

export const metadata: Metadata = {
  title: "Sign in · SpendWise",
};

type SearchParams = Promise<{ error?: string | string[] }>;

export default async function SignInPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const errorCode = Array.isArray(params.error) ? params.error[0] : params.error;

  return (
    <SignInForm
      googleEnabled={env.googleEnabled}
      initialError={googleSignInErrorMessage(errorCode)}
    />
  );
}
