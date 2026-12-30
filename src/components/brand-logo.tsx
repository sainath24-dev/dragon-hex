export function BrandLogo({
  className = "h-8 w-8",
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <img
      src="/images/dragonhex-logo.jpg"
      alt="DragonHex Esports logo"
      className={`${className} shrink-0 rounded-[4px] object-cover ${
        inverted ? "border border-white/15" : "border border-[#d1d0d3]"
      }`}
    />
  );
}
