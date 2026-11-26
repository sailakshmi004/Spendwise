import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function MonthPicker({ month }: { month: string }) {
  return (
    <form method="get" action="/dashboard" className="flex items-end gap-2">
      <div className="space-y-1">
        <Label htmlFor="dashboard-month" className="text-xs">
          Month
        </Label>
        <Input
          id="dashboard-month"
          type="month"
          name="month"
          defaultValue={month}
          className="h-8 w-40"
        />
      </div>
      <Button type="submit" variant="secondary" size="sm">
        Apply
      </Button>
    </form>
  );
}
