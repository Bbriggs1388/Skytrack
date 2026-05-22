export const AIRPORTS: Record<string, { x: number; y: number; name: string }> = {
  JFK: { x: 280, y: 160, name: "New York" },
  LAX: { x: 170, y: 175, name: "Los Angeles" },
  LHR: { x: 470, y: 125, name: "London" },
  DXB: { x: 615, y: 215, name: "Dubai" },
  HKG: { x: 795, y: 235, name: "Hong Kong" },
  SIN: { x: 780, y: 310, name: "Singapore" },
  CDG: { x: 480, y: 135, name: "Paris" },
  FRA: { x: 495, y: 130, name: "Frankfurt" },
  SYD: { x: 885, y: 425, name: "Sydney" },
  NRT: { x: 845, y: 175, name: "Tokyo" },
  ORD: { x: 250, y: 155, name: "Chicago" },
  MIA: { x: 275, y: 195, name: "Miami" },
  ZRH: { x: 490, y: 140, name: "Zurich" },
  AMS: { x: 485, y: 125, name: "Amsterdam" },
  DOH: { x: 605, y: 210, name: "Doha" },
  JNB: { x: 548, y: 398, name: "Johannesburg" },
  GRU: { x: 330, y: 410, name: "São Paulo" },
  CAI: { x: 555, y: 220, name: "Cairo" },
  NBO: { x: 580, y: 320, name: "Nairobi" },
  CPT: { x: 530, y: 430, name: "Cape Town" },
  MCO: { x: 267, y: 190, name: "Orlando" },
};

export const CARGO_TAGS: Record<string, string> = {
  gold: "HIGH VALUE CARGO | INSURED",
  documents: "SEALED LEGAL PACKET | MONITORED",
  cash: "DECLARED CASH | SECURE TRANSFER",
  mixed: "MIXED HIGH-VALUE | HIGH SECURITY CARGO"
};

export const SECURITY_STATUS = [
  { max: 0, label: "Secure Loading & Verification" },
  { max: 25, label: "Departed – Secured Cargo Hold" },
  { max: 60, label: "En Route – Monitored Flight" },
  { max: 85, label: "International Airspace Transit" },
  { max: 99, label: "Approaching Destination Security Zone" },
  { max: 100, label: "Delivered – Handed to Secure Receiving Unit" }
];

export function getSecurityStatusLabel(progressPercent: number): string {
  if (progressPercent <= 0) return SECURITY_STATUS[0].label;
  const status = SECURITY_STATUS.find(s => progressPercent <= s.max);
  return status ? status.label : SECURITY_STATUS[SECURITY_STATUS.length - 1].label;
}
