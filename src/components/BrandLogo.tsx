import logoBlue from "/gleebem-logo-blue.png";
import logoWhite from "/gleebem-logo-white.png";

export function BrandLogo({ variant = "light", className = "" }: { variant?: "light" | "dark"; className?: string }) {
  const src = variant === "dark" ? logoWhite : logoBlue;
  return <img src={src} alt="Gleebem" className={`h-10 md:h-12 w-auto ${className}`} loading="eager" />;
}