import { AlertCircle, Inbox, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ReactNode } from "react";

export function LoadingState({ message = "Loading..." }: { message?: string }) {
  return (
    <Card className="p-10 border-gold/30 bg-cream/60 shadow-luxe flex flex-col items-center justify-center text-center gap-3">
      <Loader2 className="h-8 w-8 animate-spin text-gold" />
      <p className="text-sm text-mocha">{message}</p>
    </Card>
  );
}

export function ErrorState({
  message = "Something went wrong while loading this data.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="p-8 border-rose-200 bg-rose-50/70 shadow-luxe flex flex-col items-center justify-center text-center gap-3">
      <AlertCircle className="h-8 w-8 text-rose-600" />
      <p className="text-sm font-medium text-rose-800">{message}</p>
      {onRetry ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="rounded-full border-rose-300 text-rose-800 hover:bg-rose-100 gap-2"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </Button>
      ) : null}
    </Card>
  );
}

export function EmptyState({
  title = "Nothing here yet",
  description,
  icon,
  action,
}: {
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Card className="p-10 border-dashed border-2 border-gold/40 bg-gradient-cream flex flex-col items-center justify-center text-center gap-2 shadow-none">
      <div className="h-12 w-12 rounded-full bg-white flex items-center justify-center shadow-sm text-navy/60 mb-1">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="font-display text-lg text-navy">{title}</h3>
      {description ? <p className="text-sm text-mocha max-w-md">{description}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </Card>
  );
}
