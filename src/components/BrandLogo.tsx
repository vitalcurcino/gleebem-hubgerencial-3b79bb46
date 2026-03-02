export function BrandLogo({
  variant = "light",
  className = "",
  widthClass = "h-10 md:h-12 w-auto",
}: {
  variant?: "light" | "dark";
  className?: string;
  widthClass?: string;
}) {
  const src =
    variant === "dark"
      ? "https://gleebem.com.br/wp-content/uploads/2025/06/Logo-Gleebem-Horizontal01.png"
      : "https://gleebem.com.br/wp-content/uploads/2025/06/Logo-Gleebem-Horizontal-1024x341.png";

  return (
    <img
      src={src}
      alt="Logo Gleebem"
      className={`${widthClass} ${className}`}
      loading="eager"
    />
  );
}
