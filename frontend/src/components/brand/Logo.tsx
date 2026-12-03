import { Link } from "@tanstack/react-router";
import { BRAND_ICON, BRAND_ICON_DARK, BRAND_LOGO, BRAND_LOGO_DARK, BRAND_NAME } from "@/lib/brand";

export function Logo({ compact = false }: { compact?: boolean }) {
  const name = BRAND_NAME;

  if (compact) {
    return (
      <Link to="/" className="flex items-center group" aria-label={name}>
        <div className="h-11 w-11 grid place-items-center overflow-hidden p-0.5 group-hover:scale-105 transition-transform">
          <img
            src={BRAND_ICON}
            alt={name}
            className="h-full w-full object-contain block dark:hidden"
          />
          <img
            src={BRAND_ICON_DARK}
            alt={name}
            className="h-full w-full object-contain hidden dark:block"
          />
        </div>
      </Link>
    );
  }

  return (
    <Link to="/" className="flex items-center group" aria-label={name}>
      <div className="grid place-items-center overflow-hidden group-hover:scale-[1.02] transition-transform">
        <img
          src={BRAND_LOGO}
          alt={name}
          className="h-12 w-auto max-w-[180px] object-contain block dark:hidden"
        />
        <img
          src={BRAND_LOGO_DARK}
          alt={name}
          className="h-12 w-auto max-w-[180px] object-contain hidden dark:block"
        />
      </div>
    </Link>
  );
}
