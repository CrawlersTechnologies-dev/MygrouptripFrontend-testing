import { Suspense } from "react";
import { Loader2, ChevronLeft } from "lucide-react";
import { getFeatureById, FEATURES, calculateTripFeatures } from "@/config/tripFeatures";
import useFeatureVisibility from "@/hooks/useFeatureVisibility";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Renders whichever feature is active. Feature components are lazily
 * imported so their code loads on demand. Fills 100% width and height
 * seamlessly on both mobile and desktop.
 */
export default function TripFeaturePanel({
  activeFeatureId,
  onSelectFeature, // (id | null)
  featureProps,
}) {
  const feature = getFeatureById(activeFeatureId);

  const body = (
    <Suspense fallback={<PanelLoader />}>
      {feature ? <feature.component {...featureProps} /> : <FeatureList onSelectFeature={onSelectFeature} featureProps={featureProps} />}
    </Suspense>
  );
// console.log(body,"body")
  return (
    <div
      className="flex flex-col flex-1 min-w-0 bg-card self-stretch overflow-hidden h-full max-h-full w-full p-2 md:p-6"
      data-testid="trip-feature-panel"
    >
      <div className="flex-1 min-h-0 h-full w-full overflow-y-auto scroll-thin">{body}</div>
    </div>
  );
}

function FeatureList({ onSelectFeature, featureProps }) {
  const { user } = useAuth();
  const { visibleFeatures } = useFeatureVisibility();

  const availableFeatures = calculateTripFeatures({
    trip: featureProps?.trip,
    user,
    visibleFeatures,
  });

  if (availableFeatures.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-10">
        All features are hidden or disabled for this trip — turn some back on in Trip Settings.
      </p>
    );
  }

  return (
    <div className="p-4 md:p-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {availableFeatures.map((f) => (
        <button
          key={f.id}
          type="button"
          onClick={() => onSelectFeature(f.id)}
          className="p-4 rounded-xl border border-border bg-card hover:bg-muted transition-colors text-left flex flex-col gap-2 group min-h-[88px]"
          data-testid={`feature-tile-${f.id}`}
        >
          <f.icon className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
          <div>
            <div className="font-semibold text-sm">{f.name}</div>
            <div className="text-xs text-muted-foreground">{f.description}</div>
          </div>
        </button>
      ))}
    </div>
  );
}

function PanelLoader() {
  return (
    <div className="min-h-[200px] h-full flex items-center justify-center p-8 text-muted-foreground">
      <Loader2 className="w-6 h-6 animate-spin text-primary mr-2" />
      <span className="text-sm font-medium">Loading feature…</span>
    </div>
  );
}