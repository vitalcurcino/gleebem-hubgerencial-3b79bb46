export function BrandLogo({
  variant = "light",
  className = "",
  widthClass = "h-10 md:h-12 w-auto",
}: {
  variant?: "light" | "dark";
  className?: string;
  widthClass?: string;
}) {
  // Em Vite, arquivos no /public ficam disponíveis na raiz: "/arquivo.png"
  const src =
    variant === "dark"
      ? "/gleebem-logo-white.png"
      : "/gleebem-logo-blue.png";

  // Fallback simples: se a imagem falhar (não encontrada no /public), mostra um logotipo em texto/SVG
  const onErr = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    img.onerror = null;
    // fallback para um SVG embutido (gradiente #4fb8e6 -> #171658)
    img.src =
      "data:image/svg+xml;utf8," +
      encodeURIComponent(`
      <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 420 120'>
        <defs>
          <linearGradient id='g' x1='0%' y1='0%' x2='100%' y2='0%'>
            <stop offset='0%' stop-color='#4fb8e6'/>
            <stop offset='100%' stop-color='#171658'/>
          </linearGradient>
        </defs>
        <rect width='100%' height='100%' fill='white'/>
        <text x='50%' y='55%' font-family='Inter, Arial, sans-serif' font-size='42' font-weight='700' fill='url(#g)' text-anchor='middle' dominant-baseline='middle'>
          GLEEBEM
        </text>
      </svg>
    `);
  };

  return (
    <img
      src={src}
      alt="Gleebem"
      className={`${widthClass} ${className}`}
      loading="eager"
      onError={onErr}
      aria-label="Logotipo Gleebem"
    />
  );
}