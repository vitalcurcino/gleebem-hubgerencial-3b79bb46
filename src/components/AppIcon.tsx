import * as React from "react";
import {
  User, Building2, Phone, Mail, Calendar, MapPin, FileSpreadsheet,
  Upload, CheckCircle2, XCircle, Info, ArrowLeft, ArrowRight, Lock, Home,
  FileText, Shield, Briefcase, Globe, ClipboardList, Users, Stethoscope,
  Heart, Activity, Download, Smartphone, ExternalLink, IdCard
} from "lucide-react";

const map = {
  // Campos / Inputs
  user: User,
  company: Building2,
  phone: Phone,
  mail: Mail,
  calendar: Calendar,
  address: MapPin,
  sheet: FileSpreadsheet,
  id: IdCard,
  // Ações
  upload: Upload,
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  back: ArrowLeft,
  next: ArrowRight,
  lock: Lock,
  home: Home,
  doc: FileText,
  security: Shield,
  business: Briefcase,
  globe: Globe,
  checklist: ClipboardList,
  // Específicos do projeto
  users: Users,
  stethoscope: Stethoscope,
  heart: Heart,
  activity: Activity,
  download: Download,
  smartphone: Smartphone,
  external: ExternalLink,
} as const;

type IconName = keyof typeof map;

export function AppIcon({
  name,
  className,
  strokeWidth = 2,
  title,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
  title?: string;
}) {
  const Icon = map[name];
  if (!Icon) {
    // Fallback SVG mínimo (um círculo com "i")
    return (
      <svg viewBox="0 0 24 24" className={className ?? "w-5 h-5 text-[#4fb8e6]"} role="img" aria-label={title ?? name}>
        <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2"></circle>
        <line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="2"></line>
        <circle cx="12" cy="16" r="1" fill="currentColor"></circle>
      </svg>
    );
  }
  return <Icon className={className ?? "w-5 h-5 text-[#4fb8e6]"} strokeWidth={strokeWidth} aria-hidden="true" />;
}