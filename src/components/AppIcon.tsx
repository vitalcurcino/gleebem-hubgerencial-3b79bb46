import * as React from "react";
import {
  Upload, ArrowLeft, ArrowRight, CheckCircle2, XCircle, Info,
  Phone, Mail, Building2, User, Calendar, MapPin, IdCard
} from "lucide-react";

const map = {
  upload: Upload,
  back: ArrowLeft,
  next: ArrowRight,
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  phone: Phone,
  mail: Mail,
  company: Building2,
  user: User,
  calendar: Calendar,
  address: MapPin,
  id: IdCard,
} as const;

export function AppIcon({ name, className }: { name: keyof typeof map; className?: string }) {
  const Icon = map[name];
  return <Icon className={className ?? "w-5 h-5 md:w-6 md:h-6 text-[#4fb8e6]"} aria-hidden="true" />;
}