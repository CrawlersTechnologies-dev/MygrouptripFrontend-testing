import { useEffect, useState, useCallback, useRef } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Siren, MapPin, ShieldAlert, Heart, Truck as TruckIcon, AlertCircle, Phone, Navigation, CheckCircle2, Loader2, Hospital, Shield,
} from "lucide-react";
import { toast } from "sonner";

const TYPES = [
  { v: "accident",          label: "Accident",          icon: AlertCircle },
  { v: "medical",           label: "Medical",           icon: Heart },
  { v: "vehicle_breakdown", label: "Vehicle breakdown", icon: TruckIcon },
  { v: "unsafe_situation",  label: "Unsafe situation",  icon: ShieldAlert },
  { v: "general",           label: "General SOS",       icon: Siren },
];

const TYPE_META = Object.fromEntries(TYPES.map((t) => [t.v, t]));

export default function SOSTab({ trip, currentUserId }) {
  const tripId = trip?.db_trip_id || trip?.trip_id;
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("medical");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get(`/trips/${tripId}/sos`);
      setList(data || []);
    } catch {}
  }, [tripId]);

  useEffect(() => { if (tripId) refresh(); }, [tripId, refresh]);

  const trigger = async () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not available on this device");
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await api.post(`/trips/${tripId}/sos`, {
            emergency_type: type,
            lat: pos.coords.latitude, lng: pos.coords.longitude,
            note: note.trim(),
          });
          toast.success("SOS sent — alerting all trip members");
          setOpen(false); setNote("");
          await refresh();
        } catch (e) {
          toast.error(formatApiError(e?.response?.data?.detail) || e.message);
        } finally { setBusy(false); }
      },
      (err) => {
        toast.error(`Location error: ${err.message}`);
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const resolve = async (sos_id) => {
    try {
      await api.post(`/trips/${tripId}/sos/${sos_id}/resolve`);
      toast.success("SOS resolved");
      await refresh();
    } catch (e) { toast.error(formatApiError(e?.response?.data?.detail) || e.message); }
  };

  const active = list.find((s) => s.status === "active");

  return (
    <div className="space-y-3" data-testid="sos-tab">
      {/* SOS button */}
      <Card className="p-4 bg-card border-border">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-[#FF3B30]/15 flex items-center justify-center">
            <Siren className="w-6 h-6 text-[#FF3B30]" />
          </div>
          <div className="flex-1">
            <div className="font-display font-bold tracking-tight">Emergency / SOS</div>
            <div className="text-xs text-muted-foreground">Send a real-time alert with your live location to everyone in the trip.</div>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#FF3B30] hover:bg-[#cc2f24] text-white" data-testid="sos-trigger-btn">
                <Siren className="w-4 h-4 mr-2" /> SOS
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border">
              <DialogHeader>
                <DialogTitle className="font-display">Send SOS</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger data-testid="sos-type-select"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TYPES.map((t) => (
                      <SelectItem key={t.v} value={t.v}><t.icon className="w-3.5 h-3.5 inline mr-1.5" />{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Textarea placeholder="Optional note for the group" value={note} onChange={(e) => setNote(e.target.value)}
                  data-testid="sos-note-input" />
                <Button onClick={trigger} disabled={busy} className="w-full bg-[#FF3B30] hover:bg-[#cc2f24] text-white h-12" data-testid="sos-confirm-btn">
                  {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Siren className="w-4 h-4 mr-2" />}
                  Send SOS
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </Card>

      {active && <ActiveSOSCard sos={active} tripId={tripId} onResolve={resolve} canResolve />}

      {/* History */}
      <Card className="p-3 bg-card border-border">
        <div className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground px-1 pb-2">SOS history</div>
        {list.length === 0 ? (
          <div className="text-xs text-muted-foreground px-1 py-3">No SOS events yet — stay safe.</div>
        ) : (
          <div className="space-y-2">
            {list.map((s) => {
              const T = TYPE_META[s.emergency_type] || TYPE_META.general;
              return (
                <div key={s.sos_id} className="flex items-center gap-3 p-2 rounded-md bg-muted/60" data-testid={`sos-history-${s.sos_id}`}>
                  <T.icon className={`w-4 h-4 ${s.status === "active" ? "text-[#FF3B30]" : "text-neutral-500"}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate">
                      {T.label} · {s.user_name}
                      {s.note && <span className="text-muted-foreground"> — {s.note}</span>}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{new Date(s.created_at).toLocaleString()}</div>
                  </div>
                  <Badge className={s.status === "active" ? "bg-[#FF3B30] text-white" : "bg-neutral-300 text-neutral-700"}>{s.status}</Badge>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function ActiveSOSCard({ sos, tripId, onResolve, canResolve }) {
  const T = TYPE_META[sos.emergency_type] || TYPE_META.general;
  const [places, setPlaces] = useState({});
  const [loading, setLoading] = useState(false);

 const fetchedSosRef = useRef(null);

useEffect(() => {
  if (!tripId || !sos?.sos_id || !sos?.lat || !sos?.lng) return;

  if (fetchedSosRef.current === sos.sos_id) return;
  fetchedSosRef.current = sos.sos_id;

  let cancelled = false;

  const fetchPlaces = async () => {
    setLoading(true);
    try {
      const { data } = await api.post(`/trips/${tripId}/sos/places`, {
        emergency_type: sos.emergency_type,
        lat: sos.lat,
        lng: sos.lng,
        radius_m: 5000,
      });

      console.log("SOS places response:", data,cancelled);

      if (cancelled) return;

      const hasHospital = Array.isArray(data?.hospital) && data.hospital.length > 0;
      const hasPolice = Array.isArray(data?.police) && data.police.length > 0;

      if (hasHospital || hasPolice) {
        setPlaces(data);
        setLoading(false);
      } else {
        console.warn("Empty places response, keeping old places");
      }
    } catch (err) {
      console.error("SOS places fetch failed:", err);
    } finally {
      if (!cancelled) setLoading(false);
    }
  };

  fetchPlaces();

  return () => {
    cancelled = true;
  };
}, [tripId, sos?.sos_id]);

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${sos.lat},${sos.lng}`;
  const shareUrl = `https://www.google.com/maps/?q=${sos.lat},${sos.lng}`;

  return (
    <Card className="p-4 bg-[#FF3B30]/10 dark:bg-red-900/20 border-2 border-[#FF3B30]" data-testid="sos-active-banner">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-[#FF3B30] flex items-center justify-center animate-pulse">
          <T.icon className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-display font-bold tracking-tight text-[#FF3B30]">{T.label.toUpperCase()} — {sos.user_name}</div>
          {sos.note && <div className="text-sm text-foreground mt-0.5">{sos.note}</div>}
          <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
            <MapPin className="w-3 h-3" /> {sos.lat.toFixed(5)}, {sos.lng.toFixed(5)}
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            <a href={directionsUrl} target="_blank" rel="noreferrer">
              <Button size="sm" className="bg-[#002FA7] hover:bg-[#001f6e] text-white" data-testid="sos-directions-btn">
                <Navigation className="w-3.5 h-3.5 mr-1.5" /> Directions
              </Button>
            </a>
            <Button size="sm" variant="outline" onClick={() => {
              navigator.clipboard?.writeText(shareUrl); toast.success("Location link copied");
            }} data-testid="sos-share-btn">
              <MapPin className="w-3.5 h-3.5 mr-1.5" /> Share location
            </Button>
            {canResolve && (
              <Button size="sm" variant="outline" onClick={() => onResolve(sos.sos_id)} data-testid="sos-resolve-btn"
                className="border-[#34C759] text-[#34C759] hover:bg-[#34C759] hover:text-white">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Mark resolved
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4">
        <div className="text-xs font-bold uppercase tracking-wider text-foreground">Nearby help</div>
        {loading ? (
          <div className="py-3 flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Searching nearby…</div>
        ) : (
          <div className="space-y-3 mt-2">
            {Object.entries(places).map(([type, items]) => (
              <PlaceList key={type} type={type} items={items} />
            ))}
            {Object.keys(places).length === 0 && (
              <div className="text-xs text-muted-foreground">No nearby places found.</div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

function PlaceList({ type, items }) {
  const Icon = type === "hospital" ? Hospital : Shield;
  return (
    <div>
      <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground capitalize mb-1">
        <Icon className="w-3.5 h-3.5" /> {type === "police" ? "Police stations" : `${type}s`}
      </div>
      {(items || []).slice(0, 5).map((p, i) => (
        <div key={p.place_id || `${p.name}-${i}`} className="flex items-center gap-2 py-1 border-t border-[#FF3B30]/20 first:border-t-0">
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold truncate">{p.name || `${type} #${i + 1}`}</div>
            {p.address && <div className="text-[11px] text-muted-foreground truncate">{p.address}</div>}
          </div>
          <Badge className="bg-muted text-muted-foreground text-[10px]">
            {p.distance_m != null ? `${p.distance_m} m` : ""}
          </Badge>
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`} target="_blank" rel="noreferrer">
            <Button size="icon" variant="ghost" title="Directions" className="h-7 w-7"><Navigation className="w-3.5 h-3.5" /></Button>
          </a>
          {p.phone && (
            <a href={`tel:${p.phone}`}>
              <Button size="icon" variant="ghost" title="Call" className="h-7 w-7"><Phone className="w-3.5 h-3.5" /></Button>
            </a>
          )}
        </div>
      ))}
    </div>
  );
}
