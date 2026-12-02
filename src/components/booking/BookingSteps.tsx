import { Check } from "lucide-react";

const STEPS = ["Traveler details", "Payment", "Confirmation"];

export default function BookingSteps({ currentStep, paymentIncomplete = false }: { currentStep: 1 | 2 | 3; paymentIncomplete?: boolean }) {
  return (
    <ol className="grid grid-cols-3 gap-mgt-03 sm:gap-mgt-04 p-mgt-04 rounded-mgt-panel border border-border bg-card" aria-label="Booking steps">
      {STEPS.map((label, index) => {
        const step = index + 1;
        const state = step < currentStep ? "done" : step === currentStep ? "current" : "upcoming";
        const needsRetry = step === 2 && currentStep === 2 && paymentIncomplete;
        return (
          <li key={label}
            className="flex flex-col sm:flex-row items-center gap-mgt-02 sm:gap-mgt-03 min-w-0"
            aria-label={`Step ${step}: ${label}${needsRetry ? ". Not completed" : ""}`}
            aria-current={state === "current" ? "step" : undefined}>
            <span aria-hidden="true" className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${needsRetry ? "bg-destructive/10 text-destructive" : state === "upcoming" ? "bg-secondary text-muted-foreground" : "bg-primary text-primary-foreground"}`}>
              {state === "done" ? <Check className="w-3.5 h-3.5" /> : step}
            </span>
            <div className="min-w-0 text-center sm:text-left">
              <span className={`block text-xs sm:text-sm font-semibold ${state === "upcoming" ? "text-muted-foreground" : "text-foreground"}`}>
                {label}
              </span>
              {needsRetry && <span className="block mt-0.5 text-[10px] sm:text-xs font-medium text-destructive">Not completed</span>}
            </div>
            {step < STEPS.length && <span className="hidden lg:block h-px flex-1 bg-border min-w-4" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}
