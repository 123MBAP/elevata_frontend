import * as React from "react";
import { cn } from "../../../lib/utils";

type DivProps = React.HTMLAttributes<HTMLDivElement>;

const Card = React.forwardRef<HTMLDivElement, DivProps>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("rounded-xl border border-line bg-white text-body shadow-card", className)} {...props} />
));
Card.displayName = "Card";

interface CardHeaderProps extends Omit<DivProps, "title"> {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Buttons / links on the right of the header. */
  actions?: React.ReactNode;
}

const CardHeader = ({ title, description, actions, className, ...props }: CardHeaderProps) => (
  <div className={cn("flex items-start justify-between gap-4 border-b border-line px-5 py-4", className)} {...props}>
    <div className="min-w-0">
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description && <p className="mt-0.5 text-sm text-body">{description}</p>}
    </div>
    {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
  </div>
);

const CardContent = React.forwardRef<HTMLDivElement, DivProps>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-5", className)} {...props} />
));
CardContent.displayName = "CardContent";

const CardFooter = ({ className, ...props }: DivProps) => (
  <div className={cn("flex items-center justify-end gap-2 border-t border-line px-5 py-4", className)} {...props} />
);

export { Card, CardHeader, CardContent, CardFooter };
