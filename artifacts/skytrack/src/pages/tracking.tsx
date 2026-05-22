import { useState } from "react";
import { useListActiveShipments, useGetShipment } from "@workspace/api-client-react";
import { Search, MapPin, Clock, ShieldAlert, Crosshair, Package } from "lucide-react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { FlightMap } from "@/components/flight-map";
import { CARGO_TAGS, getSecurityStatusLabel } from "@/lib/constants";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

const ADMIN_CODE = "ADM-1388";

export default function TrackingPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTrackingId, setActiveTrackingId] = useState<string | null>(null);
  const [, navigate] = useLocation();

  const { data: activeShipments, isLoading: isLoadingSearch } = useListActiveShipments();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    if (trimmed.toUpperCase() === ADMIN_CODE) {
      navigate("/admin");
      return;
    }
    setActiveTrackingId(trimmed.toUpperCase());
  };

  // Find shipment by trackingId (string match)
  const matchedShipment = activeShipments?.find(s => s.trackingId === activeTrackingId);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Hero Search */}
      <div className="text-center py-12 space-y-6">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight gold-glow-text">
          SECURE CARGO TRACKING
        </h1>
        <p className="text-muted-foreground font-mono max-w-xl mx-auto uppercase text-sm tracking-wider">
          Authorized personnel only. All access attempts are logged and monitored.
        </p>
        
        <form onSubmit={handleSearch} className="max-w-2xl mx-auto relative flex items-center">
          <Search className="absolute left-4 w-5 h-5 text-muted-foreground" />
          <Input 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ENTER TRACKING ID (e.g. TRK-XYZ)" 
            className="w-full pl-12 pr-32 h-14 bg-card/50 border-primary/30 text-lg font-mono tracking-widest uppercase placeholder:text-muted-foreground/50 focus-visible:ring-primary focus-visible:border-primary transition-all gold-glow"
            data-testid="input-tracking-search"
          />
          <Button 
            type="submit" 
            className="absolute right-2 top-2 bottom-2 font-mono font-bold tracking-wider"
            data-testid="button-track-submit"
          >
            LOCATE
          </Button>
        </form>
      </div>

      {activeTrackingId && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          {!matchedShipment && isLoadingSearch ? (
             <div className="space-y-4">
                <Skeleton className="w-full h-[400px] rounded" />
                <Skeleton className="w-full h-32 rounded" />
             </div>
          ) : !matchedShipment ? (
             <Card className="border-destructive/50 bg-destructive/5 text-center py-16">
                <ShieldAlert className="w-12 h-12 text-destructive mx-auto mb-4" />
                <h2 className="text-xl font-bold text-destructive font-mono tracking-widest mb-2">SHIPMENT NOT FOUND</h2>
                <p className="text-muted-foreground text-sm font-mono uppercase">
                  Verify the tracking ID. This incident has been logged.
                </p>
             </Card>
          ) : (
            <ShipmentLiveDetail shipmentId={matchedShipment.trackingId} />
          )}
        </div>
      )}
    </div>
  );
}

function ShipmentLiveDetail({ shipmentId }: { shipmentId: string }) {
  // Use a 10s refetch interval for live updates
  const { data: shipment, isLoading } = useGetShipment(shipmentId, {
    query: { refetchInterval: 10000, enabled: !!shipmentId }
  });

  if (isLoading || !shipment) {
    return (
      <div className="space-y-4">
        <Skeleton className="w-full h-[400px] rounded" />
        <Skeleton className="w-full h-32 rounded" />
      </div>
    );
  }

  const isDelivered = shipment.progressPercent >= 100;

  return (
    <div className="space-y-6">
      {/* Top Bar Status */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-card border border-border p-4 rounded-lg">
        <div>
          <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-1">
            Tracking Identity
          </div>
          <div className="text-2xl font-bold font-mono text-primary flex items-center gap-3">
            {shipment.trackingId}
            {!isDelivered && (
              <span className="flex items-center gap-2 text-xs border border-primary/50 text-primary px-2 py-1 rounded bg-primary/10">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                LIVE
              </span>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-3 flex-wrap">
          <div className="px-3 py-1.5 border border-primary/50 rounded bg-primary/5 text-primary text-xs font-mono tracking-widest font-bold gold-glow">
            {CARGO_TAGS[shipment.cargoType]}
          </div>
        </div>
      </div>

      {/* Map visualization */}
      <FlightMap 
        originCode={shipment.originAirport} 
        destinationCode={shipment.destinationAirport} 
        progressPercent={shipment.progressPercent} 
      />

      {/* Grid Data */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-card border-border">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-3 text-muted-foreground mb-4">
              <Crosshair className="w-5 h-5 text-primary" />
              <h3 className="font-mono text-sm uppercase tracking-widest">Routing Data</h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <div className="text-xs font-mono text-muted-foreground mb-1 uppercase">Origin</div>
                <div className="text-lg font-bold">{shipment.originAirport}</div>
              </div>
              <div className="border-l-2 border-dashed border-border ml-2 pl-4 py-2">
                <div className="text-xs font-mono text-primary mb-1 uppercase">Current Status</div>
                <div className="text-sm font-medium">{shipment.securityStatus}</div>
              </div>
              <div>
                <div className="text-xs font-mono text-muted-foreground mb-1 uppercase">Destination</div>
                <div className="text-lg font-bold">{shipment.destinationAirport}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-3 text-muted-foreground mb-4">
              <Clock className="w-5 h-5 text-primary" />
              <h3 className="font-mono text-sm uppercase tracking-widest">Time Telemetry</h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <div className="text-xs font-mono text-muted-foreground mb-1 uppercase">Departure</div>
                <div className="text-sm font-mono">{format(new Date(shipment.departureTime), "yyyy-MM-dd HH:mm:ss 'Z'")}</div>
              </div>
              <div>
                <div className="text-xs font-mono text-muted-foreground mb-1 uppercase">Est. Arrival</div>
                <div className="text-sm font-mono text-primary">{format(new Date(shipment.estimatedArrival), "yyyy-MM-dd HH:mm:ss 'Z'")}</div>
              </div>
              <div>
                <div className="text-xs font-mono text-muted-foreground mb-1 uppercase">Flight Duration</div>
                <div className="text-sm font-mono">{shipment.estimatedDurationMinutes} Minutes</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-3 text-muted-foreground mb-4">
              <Package className="w-5 h-5 text-primary" />
              <h3 className="font-mono text-sm uppercase tracking-widest">Cargo Detail</h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <div className="text-xs font-mono text-muted-foreground mb-1 uppercase">Manifest Value</div>
                <div className="text-sm font-mono">{shipment.shipmentValue || "CLASSIFIED"}</div>
              </div>
              <div>
                <div className="text-xs font-mono text-muted-foreground mb-1 uppercase">Security Protocol</div>
                <div className="text-sm font-mono">Vault-Grade Transit</div>
              </div>
              {shipment.notes && (
                <div>
                  <div className="text-xs font-mono text-muted-foreground mb-1 uppercase">Clearance Notes</div>
                  <div className="text-sm font-mono text-muted-foreground">{shipment.notes}</div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

    </div>
  );
}
