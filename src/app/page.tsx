import { Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Home() {
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Wallet className="size-5" aria-hidden="true" />
          </div>
          <CardTitle>SpendWise</CardTitle>
          <CardDescription>
            Project scaffold is ready. Authentication and the dashboard arrive in the next
            phases.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button disabled>Dashboard coming soon</Button>
        </CardContent>
      </Card>
    </main>
  );
}
