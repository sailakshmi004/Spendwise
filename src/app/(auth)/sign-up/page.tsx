import type { Metadata } from "next";

import { SignUpForm } from "@/components/auth/sign-up-form";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  title: "Create account · SpendWise",
};

export default function SignUpPage() {
  return <SignUpForm googleEnabled={env.googleEnabled} />;
}
