import React from "react";
import { HelpCircle } from "lucide-react";
import { DestinationFAQ } from "@/types/marketplace";

interface DestinationFAQSectionProps {
  destinationName: string;
  faqs?: DestinationFAQ[];
}

export const DestinationFAQSection: React.FC<DestinationFAQSectionProps> = ({
  destinationName,
  faqs = [],
}) => {
  if (!faqs || faqs.length === 0) return null;

  return (
    <div className="p-8 sm:p-10 rounded-3xl border border-border bg-card space-y-6">
      <h2 className="text-xl font-bold font-display text-foreground flex items-center gap-2">
        <HelpCircle className="w-5 h-5 text-primary" />
        <span>Frequently Asked Questions about {destinationName} Group Trips</span>
      </h2>
      <div className="space-y-4">
        {faqs.map((faq, i) => (
          <div
            key={i}
            className="space-y-1.5 p-5 rounded-2xl border border-border/80 bg-muted/40 hover:bg-muted/70 transition-colors"
          >
            <h3 className="text-sm font-bold text-foreground">{faq.q}</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">{faq.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
