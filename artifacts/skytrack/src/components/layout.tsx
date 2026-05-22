import { Link, useLocation } from "wouter";
import { Shield, Plane, Activity, FileKey } from "lucide-react";
import { ReactNode } from "react";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "LIVE TRACKING", icon: Activity },
    { href: "/admin", label: "OPERATIONS", icon: Shield },
    { href: "/customs", label: "CUSTOMS CLEARANCE", icon: FileKey },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col relative z-10">
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative flex items-center justify-center w-8 h-8 bg-primary/10 rounded border border-primary/30 group-hover:border-primary/60 transition-colors">
              <Plane className="w-5 h-5 text-primary" />
            </div>
            <div className="flex flex-col">
              <span className="text-primary font-bold tracking-widest text-sm leading-none">SKYTRACK</span>
              <span className="text-muted-foreground font-mono text-[10px] tracking-[0.2em] leading-none mt-1">SECURE</span>
            </div>
          </Link>
          
          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-4 py-2 rounded text-xs font-mono tracking-wider transition-all duration-200 ${
                    isActive 
                      ? "bg-primary/10 text-primary border border-primary/30" 
                      : "text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  );
}
