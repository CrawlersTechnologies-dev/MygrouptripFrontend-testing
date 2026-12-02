import * as React from "react";
import { ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import { DayPicker, getDefaultClassNames } from "react-day-picker";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "label",
  buttonVariant = "outline",
  formatters,
  components,
  ...props
}) {
  const defaultClassNames = getDefaultClassNames();

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        "p-3 bg-background group/calendar w-fit",
        className
      )}
      captionLayout={captionLayout}
      formatters={{
        formatMonthDropdown: (date) =>
          date.toLocaleString("default", { month: "short" }),
        ...formatters,
      }}
      classNames={{
        root: cn("w-fit", defaultClassNames.root),
        months: cn(
          "relative flex flex-col gap-4",
          defaultClassNames.months
        ),
        month: cn("flex w-full flex-col gap-4", defaultClassNames.month),
        nav: cn(
          "absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1 z-10",
          defaultClassNames.nav
        ),
        button_previous: cn(
          buttonVariants({ variant: buttonVariant }),
          "h-7 w-7 bg-transparent p-0 opacity-60 hover:opacity-100 cursor-pointer flex items-center justify-center rounded-md border border-input",
          defaultClassNames.button_previous
        ),
        button_next: cn(
          buttonVariants({ variant: buttonVariant }),
          "h-7 w-7 bg-transparent p-0 opacity-60 hover:opacity-100 cursor-pointer flex items-center justify-center rounded-md border border-input",
          defaultClassNames.button_next
        ),
        month_caption: cn(
          "flex h-7 w-full items-center justify-center px-8",
          defaultClassNames.month_caption
        ),
        caption_label: cn(
          "text-sm font-semibold select-none",
          defaultClassNames.caption_label
        ),
        month_grid: cn("w-full border-collapse space-y-1", defaultClassNames.month_grid),
        weekdays: cn("flex w-full justify-between mt-2", defaultClassNames.weekdays),
        weekday: cn(
          "text-muted-foreground w-8 select-none rounded-md text-[0.8rem] font-medium text-center",
          defaultClassNames.weekday
        ),
        week: cn("mt-1.5 flex w-full justify-between", defaultClassNames.week),
        day: cn(
          "relative p-0 text-center text-sm focus-within:relative focus-within:z-20",
          defaultClassNames.day
        ),
        day_button: cn(
          buttonVariants({ variant: "ghost" }),
          "h-8 w-8 p-0 font-normal rounded-md transition-colors hover:bg-accent hover:text-accent-foreground flex items-center justify-center cursor-pointer",
          defaultClassNames.day_button
        ),
        range_start: cn(
          "rounded-l-md bg-accent [&_button]:bg-primary [&_button]:text-primary-foreground [&_button]:rounded-l-md",
          defaultClassNames.range_start
        ),
        range_middle: cn(
          "rounded-none bg-accent [&_button]:bg-accent [&_button]:text-accent-foreground [&_button]:rounded-none",
          defaultClassNames.range_middle
        ),
        range_end: cn(
          "rounded-r-md bg-accent [&_button]:bg-primary [&_button]:text-primary-foreground [&_button]:rounded-r-md",
          defaultClassNames.range_end
        ),
        selected: cn(
          "[&_button]:bg-primary [&_button]:text-primary-foreground [&_button]:hover:bg-primary [&_button]:hover:text-primary-foreground [&_button]:font-medium",
          defaultClassNames.selected
        ),
        today: cn(
          "[&_button]:bg-accent/70 [&_button]:text-accent-foreground [&_button]:font-semibold",
          defaultClassNames.today
        ),
        outside: cn(
          "text-muted-foreground opacity-40 aria-selected:text-muted-foreground",
          defaultClassNames.outside
        ),
        disabled: cn(
          "text-muted-foreground opacity-30 pointer-events-none",
          defaultClassNames.disabled
        ),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Chevron: ({ className: chevronClassName, orientation, ...chevronProps }) => {
          if (orientation === "left") {
            return (
              <ChevronLeft className={cn("h-4 w-4", chevronClassName)} {...chevronProps} />
            );
          }
          if (orientation === "right") {
            return (
              <ChevronRight className={cn("h-4 w-4", chevronClassName)} {...chevronProps} />
            );
          }
          return (
            <ChevronDown className={cn("h-4 w-4", chevronClassName)} {...chevronProps} />
          );
        },
        ...components,
      }}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";

export { Calendar };
