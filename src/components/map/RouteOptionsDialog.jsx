import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Car, Bike, PersonStanding, Bike as Cycle, Truck } from "lucide-react";
import { useState, useEffect } from "react";

const MODES = [
  { id: "DRIVING",     label: "Car",        Icon: Car },
  { id: "TWO_WHEELER", label: "Motorcycle", Icon: Bike },
  { id: "WALKING",     label: "Walking",    Icon: PersonStanding },
  { id: "BICYCLING",   label: "Cycling",    Icon: Cycle },
];

export default function RouteOptionsDialog({
  open, onOpenChange, travelMode, avoid, onApply,
}) {
  const [mode, setMode] = useState(travelMode);
  const [avoidState, setAvoidState] = useState({
    tolls: avoid?.tolls ?? false,
    highways: avoid?.highways ?? false,
    ferries: avoid?.ferries ?? false,
  });

  useEffect(() => {
    if (open) {
      setMode(travelMode);
      setAvoidState({
        tolls: avoid?.tolls ?? false,
        highways: avoid?.highways ?? false,
        ferries: avoid?.ferries ?? false,
      });
    }
  }, [open, travelMode, avoid]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm" data-testid="route-options-dialog">
        <DialogHeader>
          <DialogTitle className="font-display tracking-tight">Route options</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <div>
            <Label className="text-xs uppercase tracking-widest text-neutral-500 mb-2 block">Travel mode</Label>
            <RadioGroup value={mode} onValueChange={setMode} className="grid grid-cols-2 gap-2">
              {MODES.map(({ id, label, Icon }) => (
                <label
                  key={id}
                  className={`flex items-center gap-2 border rounded-md p-3 cursor-pointer transition ${
                    mode === id ? "border-[#002FA7] bg-[#002FA7]/5" : "border-neutral-200 hover:bg-neutral-50"
                  }`}
                  data-testid={`route-mode-${id.toLowerCase()}`}
                >
                  <RadioGroupItem value={id} id={`mode-${id}`} className="sr-only" />
                  <Icon className={`w-4 h-4 ${mode === id ? "text-[#002FA7]" : "text-neutral-500"}`} />
                  <span className="text-sm">{label}</span>
                </label>
              ))}
            </RadioGroup>
          </div>

          <div>
            <Label className="text-xs uppercase tracking-widest text-neutral-500 mb-2 block">Avoid</Label>
            <div className="space-y-2">
              {[
                { key: "tolls",    label: "Tolls" },
                { key: "highways", label: "Highways" },
                { key: "ferries",  label: "Ferries" },
              ].map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between p-2 border border-neutral-100 rounded-md">
                  <span className="text-sm">{label}</span>
                  <Switch
                    checked={avoidState[key]}
                    onCheckedChange={(v) => setAvoidState((s) => ({ ...s, [key]: v }))}
                    data-testid={`route-avoid-${key}`}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="route-options-cancel">
            Cancel
          </Button>
          <Button
            className="bg-[#002FA7] hover:bg-[#001f6e] text-white"
            onClick={() => { onApply({ travelMode: mode, avoid: avoidState }); onOpenChange(false); }}
            data-testid="route-options-apply"
          >
            Apply
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
