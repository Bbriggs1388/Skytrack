import { useGetShipmentStats, useListShipments, useCreateShipment, useListClearanceRequests, useUpdateClearanceRequest, getListClearanceRequestsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Link } from "wouter";
import { Plane, AlertTriangle, ShieldCheck, Box, FileText, ChevronRight, MessageSquare, DollarSign, ToggleLeft, ToggleRight, Send } from "lucide-react";
import { getListShipmentsQueryKey, getListActiveShipmentsQueryKey, getGetShipmentStatsQueryKey } from "@workspace/api-client-react";
import { useState } from "react";
import type { ClearanceRequest } from "@workspace/api-client-react";

const createShipmentSchema = z.object({
  trackingId: z.string().min(3),
  originAirport: z.string().length(3),
  destinationAirport: z.string().length(3),
  cargoType: z.enum(["gold", "documents", "cash", "mixed"]),
  shipmentValue: z.string().optional(),
  departureTime: z.string().min(1),
  estimatedDurationMinutes: z.coerce.number().min(1),
  notes: z.string().optional()
});

export default function AdminDashboard() {
  const { data: stats } = useGetShipmentStats();
  const { data: shipments } = useListShipments();
  const { data: clearances } = useListClearanceRequests();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createShipment = useCreateShipment();

  const form = useForm<z.infer<typeof createShipmentSchema>>({
    resolver: zodResolver(createShipmentSchema),
    defaultValues: {
      trackingId: "",
      originAirport: "",
      destinationAirport: "",
      cargoType: "gold",
      shipmentValue: "",
      departureTime: "",
      estimatedDurationMinutes: 120,
      notes: ""
    }
  });

  function onSubmit(data: z.infer<typeof createShipmentSchema>) {
    createShipment.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "Shipment Created", description: `Tracking ID: ${data.trackingId}` });
        form.reset();
        queryClient.invalidateQueries({ queryKey: getListShipmentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListActiveShipmentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetShipmentStatsQueryKey() });
      },
      onError: (err) => {
        toast({ title: "Creation Failed", description: "Failed to securely log shipment.", variant: "destructive" });
      }
    });
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold font-mono tracking-widest text-primary uppercase">Operations Center</h1>
        <p className="text-muted-foreground font-mono text-sm">System Status: NOMINAL</p>
      </div>

      {/* Stats Row */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard title="Total Monitored" value={stats.total} icon={Box} />
          <StatCard title="Active In-Transit" value={stats.active} icon={Plane} highlight />
          <StatCard title="Safely Delivered" value={stats.delivered} icon={ShieldCheck} />
          <StatCard title="High Value Alerts" value={stats.byCargoType?.gold || 0} icon={AlertTriangle} />
        </div>
      )}

      <Tabs defaultValue="shipments" className="w-full">
        <TabsList className="bg-card border border-border w-full justify-start h-auto p-1 rounded flex flex-wrap gap-1">
          <TabsTrigger value="shipments" className="font-mono text-xs uppercase px-3 sm:px-6 py-2.5 sm:py-3 data-[state=active]:bg-primary/20 data-[state=active]:text-primary flex-1 sm:flex-none">All Shipments</TabsTrigger>
          <TabsTrigger value="create" className="font-mono text-xs uppercase px-3 sm:px-6 py-2.5 sm:py-3 data-[state=active]:bg-primary/20 data-[state=active]:text-primary flex-1 sm:flex-none">Log Shipment</TabsTrigger>
          <TabsTrigger value="clearance" className="font-mono text-xs uppercase px-3 sm:px-6 py-2.5 sm:py-3 data-[state=active]:bg-primary/20 data-[state=active]:text-primary flex-1 sm:flex-none">Clearance</TabsTrigger>
        </TabsList>

        <TabsContent value="shipments" className="mt-6">
          {/* Mobile: card list */}
          <div className="sm:hidden space-y-3">
            {shipments?.map((s) => (
              <Card key={s.id} className="bg-card border-border">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono font-bold text-primary text-sm leading-tight">{s.trackingId}</span>
                    <span className={`shrink-0 text-xs font-mono font-bold uppercase px-2 py-0.5 rounded border ${s.cargoType === 'gold' ? 'border-primary/40 text-primary bg-primary/10' : 'border-border text-muted-foreground'}`}>
                      {s.cargoType}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-sm">
                    <span className="text-foreground font-bold">{s.originAirport} → {s.destinationAirport}</span>
                    <span className="text-muted-foreground text-xs">{format(new Date(s.departureTime), "MM/dd HH:mm")}</span>
                  </div>
                  <Link href={`/admin/shipment/${s.trackingId}`} className="flex items-center gap-1 text-primary font-mono text-xs font-bold uppercase tracking-widest hover:text-white transition-colors">
                    INSPECT <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </CardContent>
              </Card>
            ))}
            {(!shipments || shipments.length === 0) && (
              <Card className="bg-card border-border">
                <CardContent className="py-8 text-center text-muted-foreground font-mono text-sm">No active logs in vault.</CardContent>
              </Card>
            )}
          </div>
          {/* Desktop: table */}
          <Card className="bg-card border-border hidden sm:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground uppercase font-mono bg-background/50 border-b border-border">
                  <tr>
                    <th className="px-6 py-4">Tracking ID</th>
                    <th className="px-6 py-4">Route</th>
                    <th className="px-6 py-4">Cargo Type</th>
                    <th className="px-6 py-4">Departure</th>
                    <th className="px-6 py-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {shipments?.map((s) => (
                    <tr key={s.id} className="border-b border-border hover:bg-white/5 transition-colors font-mono text-sm">
                      <td className="px-6 py-4 font-bold text-primary">{s.trackingId}</td>
                      <td className="px-6 py-4">{s.originAirport} → {s.destinationAirport}</td>
                      <td className="px-6 py-4 uppercase">{s.cargoType}</td>
                      <td className="px-6 py-4 text-muted-foreground">{format(new Date(s.departureTime), "MM/dd HH:mm")}</td>
                      <td className="px-6 py-4">
                        <Link href={`/admin/shipment/${s.trackingId}`} className="text-primary hover:text-white flex items-center gap-1 uppercase text-xs tracking-widest font-bold">
                          Inspect <ChevronRight className="w-4 h-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {(!shipments || shipments.length === 0) && (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground font-mono">No active logs in vault.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="create" className="mt-6">
          <Card className="bg-card border-border p-4 sm:p-6 max-w-2xl">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField control={form.control} name="trackingId" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs uppercase">Tracking ID</FormLabel>
                      <FormControl>
                        <Input {...field} className="font-mono bg-background border-border focus-visible:ring-primary" placeholder="TRK-000" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="cargoType" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs uppercase">Cargo Protocol</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="font-mono bg-background border-border focus-visible:ring-primary">
                            <SelectValue placeholder="Select Type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-card border-border">
                          <SelectItem value="gold" className="font-mono">GOLD BULLION</SelectItem>
                          <SelectItem value="documents" className="font-mono">SEALED LEGAL</SelectItem>
                          <SelectItem value="cash" className="font-mono">DECLARED CASH</SelectItem>
                          <SelectItem value="mixed" className="font-mono">MIXED HIGH-VALUE</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="originAirport" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs uppercase">Origin (3-Letter)</FormLabel>
                      <FormControl>
                        <Input {...field} className="font-mono uppercase bg-background border-border focus-visible:ring-primary" maxLength={3} placeholder="JFK" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="destinationAirport" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs uppercase">Destination (3-Letter)</FormLabel>
                      <FormControl>
                        <Input {...field} className="font-mono uppercase bg-background border-border focus-visible:ring-primary" maxLength={3} placeholder="LHR" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="departureTime" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs uppercase">Departure UTC</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} className="font-mono bg-background border-border focus-visible:ring-primary" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="estimatedDurationMinutes" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs uppercase">Est. Duration (Min)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} className="font-mono bg-background border-border focus-visible:ring-primary" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <FormField control={form.control} name="shipmentValue" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono text-xs uppercase">Declared Value (Optional)</FormLabel>
                    <FormControl>
                      <Input {...field} className="font-mono bg-background border-border focus-visible:ring-primary" placeholder="$10,000,000 USD" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="notes" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono text-xs uppercase">Security Notes</FormLabel>
                    <FormControl>
                      <Textarea {...field} className="font-mono bg-background border-border focus-visible:ring-primary h-24" placeholder="Additional clearance instructions..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <Button type="submit" disabled={createShipment.isPending} className="w-full font-mono tracking-widest font-bold">
                  {createShipment.isPending ? "INITIALIZING SECURE LOG..." : "INITIALIZE SHIPMENT"}
                </Button>
              </form>
            </Form>
          </Card>
        </TabsContent>

        <TabsContent value="clearance" className="mt-6">
          <div className="space-y-4">
            {(!clearances || clearances.length === 0) ? (
              <Card className="bg-card border-border">
                <CardContent className="py-12 text-center text-muted-foreground font-mono text-sm">
                  No pending clearance requests.
                </CardContent>
              </Card>
            ) : (
              clearances.map((c) => (
                <ClearanceDeskItem key={c.id} request={c} />
              ))
            )}
          </div>
        </TabsContent>

      </Tabs>
    </div>
  );
}

function ClearanceDeskItem({ request }: { request: ClearanceRequest }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const updateClearance = useUpdateClearanceRequest();
  const [replyText, setReplyText] = useState(request.adminReply ?? "");

  const priorityColor =
    request.priority === "urgent" ? "text-destructive border-destructive/40 bg-destructive/5"
    : request.priority === "high_value" ? "text-primary border-primary/40 bg-primary/5"
    : "text-muted-foreground border-border bg-card";

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    updateClearance.mutate({ id: request.id, data: { adminReply: replyText.trim() } }, {
      onSuccess: () => {
        toast({ title: "Reply Sent", description: "Customs clearance response logged." });
        queryClient.invalidateQueries({ queryKey: getListClearanceRequestsQueryKey() });
      },
      onError: () => toast({ title: "Failed", description: "Could not send reply.", variant: "destructive" }),
    });
  };

  const handleFeeToggle = () => {
    updateClearance.mutate({ id: request.id, data: { feeEnabled: !request.feeEnabled } }, {
      onSuccess: () => {
        toast({
          title: request.feeEnabled ? "Clearance Fee Deactivated" : "Clearance Fee Activated",
          description: request.feeEnabled ? "Fee requirement removed from shipment." : "1.1% clearance fee now required on arrival.",
        });
        queryClient.invalidateQueries({ queryKey: getListClearanceRequestsQueryKey() });
      },
      onError: () => toast({ title: "Failed", description: "Could not toggle fee.", variant: "destructive" }),
    });
  };

  return (
    <Card className={`border ${request.feeEnabled ? "border-primary/50 bg-primary/5" : "border-border bg-card"}`}>
      <CardContent className="p-6 space-y-5">
        {/* Header row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-4 flex-wrap">
            <span className={`px-3 py-1 rounded border font-mono text-xs font-bold uppercase tracking-widest ${priorityColor}`}>
              {request.priority.replace("_", " ")}
            </span>
            <span className="font-mono font-bold text-sm text-primary">{request.trackingId}</span>
            <span className="font-mono text-xs text-muted-foreground">{format(new Date(request.createdAt), "MM/dd/yyyy HH:mm")}</span>
          </div>
          {request.feeEnabled && (
            <span className="flex items-center gap-1.5 text-xs font-mono font-bold text-primary border border-primary/40 bg-primary/10 px-3 py-1 rounded animate-pulse">
              <DollarSign className="w-3.5 h-3.5" /> CLEARANCE FEE ACTIVE
            </span>
          )}
        </div>

        {/* Requester message */}
        <div className="bg-background/60 border border-border rounded p-4">
          <div className="text-xs font-mono text-muted-foreground uppercase mb-2 flex items-center gap-2">
            <MessageSquare className="w-3.5 h-3.5" /> Incoming Request
          </div>
          <p className="font-mono text-sm text-foreground">{request.message}</p>
        </div>

        {/* Admin reply section */}
        {request.adminReply ? (
          <div className="bg-primary/5 border border-primary/30 rounded p-4 space-y-2">
            <div className="text-xs font-mono text-primary uppercase flex items-center gap-2">
              <Send className="w-3.5 h-3.5" /> Official Reply Sent
            </div>
            <p className="font-mono text-sm">{request.adminReply}</p>
            <button
              className="text-xs font-mono text-muted-foreground hover:text-primary underline underline-offset-2 transition-colors"
              onClick={() => {
                updateClearance.mutate({ id: request.id, data: { adminReply: null } }, {
                  onSuccess: () => {
                    setReplyText("");
                    queryClient.invalidateQueries({ queryKey: getListClearanceRequestsQueryKey() });
                  }
                });
              }}
            >
              Clear reply
            </button>
          </div>
        ) : (
          <form onSubmit={handleReply} className="flex gap-3">
            <Textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Type official clearance reply..."
              className="font-mono text-sm bg-background border-border resize-none h-20 flex-1"
            />
            <Button
              type="submit"
              disabled={updateClearance.isPending || !replyText.trim()}
              className="self-end font-mono font-bold tracking-wider px-6"
            >
              <Send className="w-4 h-4 mr-2" /> SEND
            </Button>
          </form>
        )}

        {/* Fee toggle */}
        <div className="flex items-center justify-between border-t border-border/50 pt-4">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-0.5">Clearance Fee on Arrival</div>
            <div className="font-mono text-xs text-muted-foreground">1.1% of declared shipment value</div>
          </div>
          <button
            onClick={handleFeeToggle}
            disabled={updateClearance.isPending}
            className={`flex items-center gap-2 px-4 py-2 rounded border font-mono text-xs font-bold tracking-wider transition-all ${
              request.feeEnabled
                ? "border-primary/50 bg-primary/10 text-primary hover:bg-primary/20"
                : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-primary"
            }`}
          >
            {request.feeEnabled ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
            {request.feeEnabled ? "FEE ENABLED" : "FEE DISABLED"}
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

function StatCard({ title, value, icon: Icon, highlight = false }: { title: string, value: number, icon: any, highlight?: boolean }) {
  return (
    <Card className={`border ${highlight ? 'border-primary/50 bg-primary/5' : 'border-border bg-card'}`}>
      <CardContent className="p-6 flex items-center justify-between">
        <div>
          <p className="text-xs font-mono text-muted-foreground uppercase mb-1">{title}</p>
          <p className={`text-3xl font-mono font-bold ${highlight ? 'text-primary gold-glow-text' : 'text-foreground'}`}>{value}</p>
        </div>
        <Icon className={`w-8 h-8 ${highlight ? 'text-primary' : 'text-muted-foreground/30'}`} />
      </CardContent>
    </Card>
  );
}
