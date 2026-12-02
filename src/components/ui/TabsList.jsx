import { MessageCircle, Users, ArrowLeftRight, Flag, Timer, Truck, Siren, Wallet, Vote, ListChecks, Radio } from "lucide-react";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

const TAB_CONFIG = [
  { value: "chat",     label: "Chat",     icon: MessageCircle  },
  { value: "voice",    label: "Voice",    icon: Radio          },
  { value: "members",  label: "Members",  icon: Users          },
  { value: "convoy",   label: "Convoy",   icon: Truck          },
  { value: "expenses", label: "Wallet",   icon: Wallet         },
  { value: "polls",    label: "Polls",    icon: Vote           },
  { value: "checklist",label: "Checklist",icon: ListChecks     },
  { value: "sos",      label: "SOS",      icon: Siren          },
  { value: "distance", label: "Gaps",     icon: ArrowLeftRight },
  { value: "regroup",  label: "Regroup",  icon: Flag           },
  { value: "timeline", label: "Timeline", icon: Timer          },
];

export default function TripTabsList({className}) {
  return (
    <TabsList className={` w-full gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 md:rounded-xl overflow-x-auto scrollbar-hide scroll-smooth whitespace-nowrap ${className || ''}`}>
      {TAB_CONFIG.map(({ value, label, icon: Icon }) => (
        <TabsTrigger
          key={value}
          value={value}
          data-testid={`tab-${value}`}
          className="flex flex-col items-center gap-1 p-[3px_2px] text-[11px] rounded-lg dark:data-[state=active]:bg-neutral-900 dark:data-[state=active]:text-white min-w-[60px]"
        >
          <Icon className="w-4 h-4" />
          {label}
        </TabsTrigger>
      ))}
    </TabsList>
  );
}
