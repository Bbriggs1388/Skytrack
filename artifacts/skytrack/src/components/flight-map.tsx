import { useEffect, useState, useMemo } from "react";
import { AIRPORTS } from "@/lib/constants";
import { Plane } from "lucide-react";

interface FlightMapProps {
  originCode: string;
  destinationCode: string;
  progressPercent: number;
}

export function FlightMap({ originCode, destinationCode, progressPercent }: FlightMapProps) {
  const origin = AIRPORTS[originCode] || { x: 500, y: 250 };
  const dest = AIRPORTS[destinationCode] || { x: 500, y: 250 };
  
  // Calculate bezier curve points
  // Control point is above the midpoint to create an arc
  const midX = (origin.x + dest.x) / 2;
  const midY = (origin.y + dest.y) / 2;
  const distance = Math.sqrt(Math.pow(dest.x - origin.x, 2) + Math.pow(dest.y - origin.y, 2));
  
  const cpX = midX;
  const cpY = midY - distance * 0.3; // arc height based on distance
  
  const pathData = `M ${origin.x} ${origin.y} Q ${cpX} ${cpY} ${dest.x} ${dest.y}`;
  
  // Calculate current plane position using quadratic bezier formula
  const t = Math.max(0, Math.min(1, progressPercent / 100));
  const t2 = t * t;
  const mt = 1 - t;
  const mt2 = mt * mt;
  
  const planeX = mt2 * origin.x + 2 * mt * t * cpX + t2 * dest.x;
  const planeY = mt2 * origin.y + 2 * mt * t * cpY + t2 * dest.y;

  // Calculate tangent angle for plane rotation
  const dxdt = 2 * mt * (cpX - origin.x) + 2 * t * (dest.x - cpX);
  const dydt = 2 * mt * (cpY - origin.y) + 2 * t * (dest.y - cpY);
  const angle = Math.atan2(dydt, dxdt) * (180 / Math.PI);

  // Generate glowing trail path (from origin to current position)
  // This is a partial quadratic bezier. We can approximate it or just use an SVG clip path or dasharray trick.
  // Using dasharray is easier for dynamic partial curves.
  const [pathLength, setPathLength] = useState(0);

  return (
    <div className="w-full relative aspect-[2/1] bg-card rounded overflow-hidden border border-border flex items-center justify-center">
      {/* Grid Background simulating map */}
      <div className="absolute inset-0 opacity-[0.03]" style={{
        backgroundImage: `linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)`,
        backgroundSize: `40px 40px`
      }} />
      
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet">
        {/* Full Path (Subtle) */}
        <path 
          d={pathData} 
          fill="none" 
          stroke="hsl(var(--muted-foreground))" 
          strokeWidth="2" 
          strokeDasharray="4 6"
          opacity="0.3"
          ref={(ref) => {
            if (ref) {
              setPathLength(ref.getTotalLength());
            }
          }}
        />
        
        {/* Completed Path (Glowing Gold) */}
        {pathLength > 0 && (
          <path 
            d={pathData} 
            fill="none" 
            stroke="hsl(var(--primary))" 
            strokeWidth="3" 
            strokeDasharray={pathLength}
            strokeDashoffset={pathLength - (pathLength * t)}
            className="drop-shadow-[0_0_8px_rgba(255,215,0,0.8)]"
          />
        )}
        
        {/* Origin Marker */}
        <circle cx={origin.x} cy={origin.y} r="4" fill="hsl(var(--primary))" />
        <circle cx={origin.x} cy={origin.y} r="12" fill="none" stroke="hsl(var(--primary))" strokeWidth="1" className="pulsing-indicator origin-center" style={{ transformOrigin: `${origin.x}px ${origin.y}px` }} />
        <text x={origin.x} y={origin.y + 20} fill="hsl(var(--muted-foreground))" fontSize="12" fontFamily="monospace" textAnchor="middle" className="tracking-widest">
          {originCode}
        </text>

        {/* Destination Marker */}
        <circle cx={dest.x} cy={dest.y} r="4" fill="hsl(var(--foreground))" opacity="0.5" />
        <text x={dest.x} y={dest.y + 20} fill="hsl(var(--muted-foreground))" fontSize="12" fontFamily="monospace" textAnchor="middle" className="tracking-widest">
          {destinationCode}
        </text>
      </svg>
      
      {/* Plane Icon overlaid via absolute positioning */}
      <div 
        className="absolute w-8 h-8 -ml-4 -mt-4 transition-all duration-1000 ease-linear pointer-events-none drop-shadow-[0_0_12px_rgba(255,215,0,1)]"
        style={{ 
          left: `${(planeX / 1000) * 100}%`, 
          top: `${(planeY / 500) * 100}%`,
          transform: `rotate(${angle + 45}deg)` // +45 because lucide Plane points diagonally
        }}
      >
        <Plane className="w-full h-full text-primary" />
      </div>
    </div>
  );
}
