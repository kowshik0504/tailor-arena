import { Badge } from "@/components/ui/badge";
import { getBookingStatusLabel, getBookingStatusTint } from "@/lib/format";

export function StatusBadge({
  status,
  label,
  className = "",
}: {
  status?: string | null;
  label?: string;
  className?: string;
}) {
  return (
    <Badge className={`rounded-full border ${getBookingStatusTint(status)} ${className}`}>
      {label ?? getBookingStatusLabel(status)}
    </Badge>
  );
}
