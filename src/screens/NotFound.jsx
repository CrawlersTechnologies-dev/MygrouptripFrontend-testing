import React from "react";
import { Link } from "react-router-dom";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Compass, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#F3F6FB] to-white p-6 text-center font-sans text-slate-900">
      <SEOHead
        title="404 Page Not Found"
        description="The page you are looking for does not exist on MyGroupTrip."
        noindex={true}
      />
      <div className="mb-6 grid h-16 w-16 place-items-center rounded-2xl bg-orange-50">
        <Compass className="w-8 h-8 text-primary animate-pulse" />
      </div>
      <h1 className="mb-3 text-[36px] font-extrabold tracking-[-0.03em] sm:text-[48px]">Page not found</h1>
      <p className="text-muted-foreground text-base max-w-md mb-8">
        The trip or page you're looking for might have been moved, deleted, or doesn't exist.
      </p>
      <div className="flex flex-wrap gap-4 justify-center">
        <Button asChild size="lg" className="rounded-full gap-2">
          <Link to="/">
            <ArrowLeft className="w-4 h-4" /> Return to Homepage
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="rounded-full">
          <Link to="/trips">Explore Group Trips</Link>
        </Button>
      </div>
    </div>
  );
}
