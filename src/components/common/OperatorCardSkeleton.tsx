import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

export const OperatorCardSkeleton: React.FC = () => {
  return (
    <Card className="p-6 rounded-3xl border border-border bg-card shadow-xs flex flex-col justify-between space-y-5 animate-pulse">
      <div className="space-y-4">
        {/* Logo & Header */}
        <div className="flex items-start gap-4">
          <Skeleton className="w-16 h-16 rounded-2xl shrink-0" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-4/5 rounded-lg" />
            <Skeleton className="h-3.5 w-3/5 rounded-md" />
            <Skeleton className="h-4 w-24 rounded-full" />
          </div>
        </div>

        {/* Bio */}
        <div className="space-y-1.5 pt-1">
          <Skeleton className="h-3.5 w-full rounded" />
          <Skeleton className="h-3.5 w-4/5 rounded" />
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
          <div className="p-2.5 rounded-xl bg-muted/40 space-y-1">
            <Skeleton className="h-3 w-16 rounded" />
            <Skeleton className="h-4 w-12 rounded" />
          </div>
          <div className="p-2.5 rounded-xl bg-muted/40 space-y-1">
            <Skeleton className="h-3 w-16 rounded" />
            <Skeleton className="h-4 w-12 rounded" />
          </div>
        </div>
      </div>

      {/* Button */}
      <Skeleton className="h-10 w-full rounded-2xl" />
    </Card>
  );
};

export default OperatorCardSkeleton;
