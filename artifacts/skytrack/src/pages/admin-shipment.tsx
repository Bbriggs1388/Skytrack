import { useGetShipment, useUpdateShipmentStatus, useListAuditLogs, getGetShipmentQueryKey } from "@workspace/api-client-react";
import { useParams } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Shield, ServerCrash, Clock, User, Fingerprint } from "lucide-react";
import { useState } from "react";

export default function AdminShipmentDetail() {
  const params = useParams();
  const id = params.id as string;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: shipment, isLoading: isShipmentLoading } = useGetShipment(id, {
    query: { enabled: !!id }
  });

  const { data: auditLogs, isLoading: isAuditLoading } = useListAuditLogs();

  const updateStatus = useUpdateShipmentStatus();
  const [overrideText, setOverrideText] = useState("");

  const handleOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideText.trim()) return;

    updateStatus.mutate({ id, data: { statusOverride: overrideText } }, {
      onSuccess: () => {
        toast({ title: "Status Overridden", description: "Security clearance override logged." });
        setOverrideText("");
        queryClient.invalidateQueries({ queryKey: getGetShipmentQueryKey(id) });
      },
      onError: () => {
        toast({ title: "Override Failed", description: "System rejected manual override.", variant: "destructive" });
      }
    });
  };

  const handleClearOverride = () => {
    updateStatus.mutate({ id, data: { statusOverride: null } }, {
      onSuccess: () => {
        toast({ title: "Override Cleared", description: "Reverting to automated telemetry." });
        queryClient.invalidateQueries({ queryKey: getGetShipmentQueryKey(id) });
      }
    });
  };

  if (isShipmentLoading || !shipment) {
    return (
      <div className="space-y-4 max-w-5xl mx-auto">
        <Skeleton className="w-full h-12 rounded" />
        <Skeleton className="w-full h-[400px] rounded" />
      </div>
    );
  }

  // Filter logs for this specific shipment
  const relevantLogs = auditLogs?.filter(log => log.entityType === 'shipment' && log.entityId === id) || [];

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/50 pb-4">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-2xl font-bold font-mono text-primary flex items-center gap-2 sm:gap-3 uppercase truncate">
            <Shield className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
            <span className="truncate">{shipment.trackingId}</span>
          </h1>
          <p className="text-muted-foreground font-mono text-xs sm:text-sm mt-1">RECORD: {id}</p>
        </div>
        <div className="sm:text-right shrink-0">
          <div className="text-xs font-mono text-muted-foreground uppercase mb-1">Live Telemetry</div>
          <div className="text-xl font-mono font-bold">{shipment.progressPercent}% COMPLETE</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col: Actions & Status */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="bg-card border-border">
            <CardContent className="p-4 sm:p-6 space-y-6">
              <div>
                <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-4">Current Vector</h3>
                <div className="space-y-3 font-mono text-sm">
                  <div className="flex justify-between border-b border-border/50 pb-2">
                    <span className="text-muted-foreground">Origin</span>
                    <span className="font-bold text-foreground">{shipment.originAirport}</span>
                  </div>
                  <div className="flex justify-between border-b border-border/50 pb-2">
                    <span className="text-muted-foreground">Destination</span>
                    <span className="font-bold text-foreground">{shipment.destinationAirport}</span>
                  </div>
                  <div className="flex justify-between pb-2">
                    <span className="text-muted-foreground">Cargo</span>
                    <span className="font-bold text-primary uppercase">{shipment.cargoType}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-border/50">
                <h3 className="font-mono text-xs uppercase tracking-widest text-destructive flex items-center gap-2 mb-4">
                  <ServerCrash className="w-4 h-4" /> System Override
                </h3>
                
                {shipment.statusOverride ? (
                  <div className="bg-destructive/10 border border-destructive/30 p-4 rounded text-sm font-mono space-y-3">
                    <p className="text-destructive font-bold">MANUAL OVERRIDE ACTIVE</p>
                    <p className="text-muted-foreground">"{shipment.statusOverride}"</p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full border-destructive text-destructive hover:bg-destructive hover:text-white"
                      onClick={handleClearOverride}
                      disabled={updateStatus.isPending}
                    >
                      CLEAR OVERRIDE
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleOverride} className="space-y-3">
                    <Input 
                      value={overrideText}
                      onChange={(e) => setOverrideText(e.target.value)}
                      placeholder="ENTER OVERRIDE REASON"
                      className="font-mono text-sm bg-background border-border"
                    />
                    <Button type="submit" disabled={updateStatus.isPending || !overrideText.trim()} className="w-full font-mono font-bold bg-secondary text-secondary-foreground hover:bg-secondary/80">
                      ENFORCE OVERRIDE
                    </Button>
                  </form>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Audit Trail */}
        <div className="lg:col-span-2">
          <Card className="bg-card border-border h-full">
            <CardContent className="p-0">
              <div className="p-4 border-b border-border/50 flex items-center gap-2 text-primary bg-primary/5">
                <Fingerprint className="w-5 h-5" />
                <h3 className="font-mono text-sm uppercase tracking-widest font-bold">Encrypted Audit Trail</h3>
              </div>
              
              <div className="p-4 space-y-1">
                {relevantLogs.length === 0 ? (
                  <p className="text-muted-foreground font-mono text-sm p-4 text-center">No audit records found.</p>
                ) : (
                  relevantLogs.map((log) => (
                    <div key={log.id} className="flex gap-4 p-3 hover:bg-white/5 rounded transition-colors border-l-2 border-border hover:border-primary">
                      <div className="w-16 shrink-0 pt-0.5">
                        <Clock className="w-4 h-4 text-muted-foreground mb-1" />
                        <div className="text-[10px] font-mono text-muted-foreground">
                          {format(new Date(log.createdAt), "HH:mm")}
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-sm font-bold uppercase text-foreground">
                          {log.action}
                        </div>
                        {log.details && (
                          <div className="font-mono text-xs text-muted-foreground mt-1 bg-background/50 p-2 rounded border border-border/50">
                            {log.details}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}
