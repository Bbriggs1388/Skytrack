import { useCreateClearanceRequest } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { ShieldCheck, Mail, AlertTriangle } from "lucide-react";

const clearanceSchema = z.object({
  trackingId: z.string().min(3, "Tracking ID is required"),
  message: z.string().min(10, "Provide detailed clearance instructions"),
  priority: z.enum(["normal", "high_value", "urgent"])
});

export default function CustomsClearance() {
  const { toast } = useToast();
  const createClearance = useCreateClearanceRequest();

  const form = useForm<z.infer<typeof clearanceSchema>>({
    resolver: zodResolver(clearanceSchema),
    defaultValues: {
      trackingId: "",
      message: "",
      priority: "normal"
    }
  });

  function onSubmit(data: z.infer<typeof clearanceSchema>) {
    createClearance.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "Clearance Requested", description: "Dispatched securely to operations." });
        form.reset();
      },
      onError: () => {
        toast({ title: "Transmission Failed", description: "Secure link failed. Retry.", variant: "destructive" });
      }
    });
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 py-8 animate-in fade-in">
      <div className="text-center space-y-4">
        <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center border border-primary/30 mb-6">
          <ShieldCheck className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-3xl font-bold font-mono tracking-widest text-primary uppercase gold-glow-text">
          Customs Clearance Gateway
        </h1>
        <p className="text-muted-foreground font-mono text-sm max-w-lg mx-auto">
          Submit official clearance directives to the SkyTrack operations team. All submissions are encrypted and bound to the shipment audit trail.
        </p>
        
        <div className="inline-flex items-center gap-2 bg-card border border-border px-4 py-2 rounded-full text-xs font-mono text-muted-foreground mt-4">
          <Mail className="w-4 h-4 text-primary" />
          Direct Channel: <span className="text-primary font-bold">clearing@skytracksecure.com</span>
        </div>
      </div>

      <Card className="bg-card border-border/50 shadow-2xl">
        <CardContent className="p-4 sm:p-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              
              <FormField control={form.control} name="trackingId" render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Target Tracking ID</FormLabel>
                  <FormControl>
                    <Input {...field} className="font-mono text-lg uppercase bg-background border-border h-12 focus-visible:ring-primary" placeholder="TRK-" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="priority" render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Directive Priority</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="grid grid-cols-1 md:grid-cols-3 gap-4"
                    >
                      <FormItem className="flex items-center space-x-3 space-y-0 p-4 border border-border rounded bg-background hover:bg-white/5 transition-colors cursor-pointer">
                        <FormControl>
                          <RadioGroupItem value="normal" />
                        </FormControl>
                        <FormLabel className="font-mono text-sm cursor-pointer w-full">STANDARD</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0 p-4 border border-border rounded bg-background hover:bg-white/5 transition-colors cursor-pointer">
                        <FormControl>
                          <RadioGroupItem value="high_value" />
                        </FormControl>
                        <FormLabel className="font-mono text-sm cursor-pointer w-full text-primary">HIGH VALUE</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0 p-4 border border-destructive/50 rounded bg-destructive/10 hover:bg-destructive/20 transition-colors cursor-pointer">
                        <FormControl>
                          <RadioGroupItem value="urgent" className="border-destructive text-destructive" />
                        </FormControl>
                        <FormLabel className="font-mono text-sm cursor-pointer w-full text-destructive flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4" /> URGENT
                        </FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="message" render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Clearance Payload</FormLabel>
                  <FormControl>
                    <Textarea 
                      {...field} 
                      className="font-mono bg-background border-border focus-visible:ring-primary min-h-[150px] resize-none" 
                      placeholder="Enter official clearance message, inspector notes, or hold directives..." 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <Button 
                type="submit" 
                disabled={createClearance.isPending} 
                className="w-full h-14 text-lg font-mono tracking-widest font-bold gold-glow transition-all"
              >
                {createClearance.isPending ? "ENCRYPTING & TRANSMITTING..." : "TRANSMIT CLEARANCE DIRECTIVE"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
