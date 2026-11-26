import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function MonthPicker({
  month,
  action,
  id,
}: {
  month: string;
  action: string;
  id: string;
}) {
  return (
    <form method="get" action={action} className="flex items-end gap-2">
      <div className="space-y-1">
        <Label htmlFor={id} className="text-xs">
          Month
        </Label>
        <Input
          id={id}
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
