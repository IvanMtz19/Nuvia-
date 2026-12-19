import { useId } from "react";
import { cn } from "@/lib/utils/cn";

interface OrganicWaveBackdropProps {
  variant?: "mint" | "warm" | "rose";
  className?: string;
}

const WAVE_PALETTE = {
  mint: {
    blob: "#6AA387",
    strokeA: "#195E4A",
    strokeB: "#6AA387",
  },
  warm: {
    blob: "#D89A4B",
    strokeA: "#B87A2B",
    strokeB: "#D89A4B",
  },
  rose: {
    blob: "#C24949",
    strokeA: "#C24949",
    strokeB: "#D97878",
  },
} as const;

/**
 * Formas orgánicas vectoriales detrás de las cifras protagonistas.
 */
export function OrganicWaveBackdrop({
  variant = "mint",
  className,
}: OrganicWaveBackdropProps) {
  const palette = WAVE_PALETTE[variant];

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 140"
      preserveAspectRatio="xMaxYMax slice"
      className={cn(
        "pointer-events-none absolute inset-0 size-full opacity-[0.14]",
        className
      )}
      fill="none"
    >
      <circle cx="282" cy="126" r="68" fill={palette.blob} opacity="0.45" />
      <path
        d="M-10 120 C 48 82, 108 134, 174 88 C 232 48, 274 74, 336 28"
        stroke={palette.strokeA}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M12 138 C 72 102, 134 142, 198 100 C 248 68, 286 92, 336 56"
        stroke={palette.strokeB}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface SubtleGridPatternProps {
  className?: string;
  dotColor?: string;
}

/**
 * Patrón sutil de puntos para dar textura táctil a tarjetas seleccionadas.
 */
export function SubtleGridPattern({
  className,
  dotColor = "#B87A2B",
}: SubtleGridPatternProps) {
  const patternId = useId();

  return (
    <svg
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 size-full opacity-[0.12]",
        className
      )}
    >
      <defs>
        <pattern
          id={patternId}
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1.2" fill={dotColor} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}

function normalizeCategoryName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

type CategoryKind =
  | "food"
  | "transport"
  | "home"
  | "health"
  | "entertainment"
  | "utilities"
  | "shopping"
  | "education"
  | "salary"
  | "freelance"
  | "savings"
  | "default";

function resolveCategoryKind(name: string, isIncome?: boolean): CategoryKind {
  const norm = normalizeCategoryName(name);

  if (
    /comida|aliment|super|despensa|restaur|cafe|cena|almuerz|desayun/.test(norm)
  ) {
    return "food";
  }
  if (
    /transporte|gasolin|uber|didi|taxi|metro|bus|autobus|auto|estacionam|viaj|vuelo/.test(
      norm
    )
  ) {
    return "transport";
  }
  if (/hogar|renta|vivienda|hipotec|casa|departament|mueble|limpieza/.test(norm)) {
    return "home";
  }
  if (/salud|medic|farmaci|doctor|hospital|dental|terapi|gym|gimnasio/.test(norm)) {
    return "health";
  }
  if (
    /entretenim|ocio|cine|streaming|netflix|spotify|juego|concierto|salida|suscrip/.test(
      norm
    )
  ) {
    return "entertainment";
  }
  if (/servicio|luz|agua|gas|internet|telefon|celular|recarga/.test(norm)) {
    return "utilities";
  }
  if (/compra|ropa|tienda|amazon|mercado|accesorio|calzado|regalo/.test(norm)) {
    return "shopping";
  }
  if (/educac|curso|libro|escuela|universid|colegiatur|taller/.test(norm)) {
    return "education";
  }
  if (/salario|nomina|sueldo|pago|quincen|aguinald|bono/.test(norm)) {
    return "salary";
  }
  if (/freelanc|extra|proyecto|venta|honorario|ingreso|comision|dividendo/.test(norm)) {
    return "freelance";
  }
  if (/ahorro|meta|inversion|fondo|cetes/.test(norm)) {
    return "savings";
  }
  return isIncome ? "salary" : "default";
}

function CustomCategoryGlyph({ kind }: { kind: CategoryKind }) {
  switch (kind) {
    case "food":
      return (
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden="true">
          <path
            d="M4.5 11.5h15a7.5 7.5 0 0 1-15 0Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 7.5c0-1.2 1-1.5 1-2.5M14 7.5c0-1.2 1-1.5 1-2.5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
    case "transport":
      return (
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden="true">
          <path
            d="M5 13.5 6.8 8.2A2 2 0 0 1 8.7 6.8h6.6a2 2 0 0 1 1.9 1.4l1.8 5.3V17a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-.8H8V17a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-3.5Z"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="8.5" cy="13.5" r="1.1" fill="currentColor" />
          <circle cx="15.5" cy="13.5" r="1.1" fill="currentColor" />
        </svg>
      );
    case "home":
      return (
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden="true">
          <path
            d="M4.5 11.2 12 4.8l7.5 6.4V19a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-7.8Z"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M10 20v-5a2 2 0 0 1 4 0v5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
    case "health":
      return (
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden="true">
          <path
            d="M12 19.2S5 14.8 5 9.6A4 4 0 0 1 12 7a4 4 0 0 1 7 2.6c0 5.2-7 9.6-7 9.6Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M12 10.4v3.4M10.3 12.1h3.4"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
    case "entertainment":
      return (
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden="true">
          <path
            d="m12 4.2 2.2 4.9 5.3.6-4 3.6 1.1 5.2-4.6-2.7-4.6 2.7 1.1-5.2-4-3.6 5.3-.6L12 4.2Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "utilities":
      return (
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden="true">
          <path
            d="M13.2 4 6.5 13h4.8l-.5 7 6.7-9h-4.8l.5-7Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "shopping":
      return (
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden="true">
          <path
            d="M6.2 9h11.6l-1 10a1.5 1.5 0 0 1-1.5 1.4H8.7A1.5 1.5 0 0 1 7.2 19L6.2 9Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M9 9V7.5a3 3 0 1 1 6 0V9"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
    case "education":
      return (
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden="true">
          <path
            d="M3.5 9.5 12 5.2l8.5 4.3L12 13.8 3.5 9.5Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M7 11.5v4.3c0 1.4 2.2 2.7 5 2.7s5-1.3 5-2.7v-4.3"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
    case "salary":
      return (
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden="true">
          <rect
            x="4"
            y="6.8"
            width="16"
            height="10.4"
            rx="2.6"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.7"
          />
          <circle cx="12" cy="12" r="2.2" stroke="currentColor" strokeWidth="1.7" />
        </svg>
      );
    case "freelance":
      return (
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden="true">
          <path
            d="M12 4.5v15M7.5 15.5c0 1.7 2 2.8 4.5 2.8s4.5-1.1 4.5-2.8-1.5-2.3-4.5-3-4.5-1.3-4.5-3 2-2.8 4.5-2.8 4.5 1.1 4.5 2.8"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
    case "savings":
      return (
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden="true">
          <path
            d="M12 19.5V12m0 0c0-3.6 2.8-6.4 6.5-6.5 0 3.7-2.9 6.5-6.5 6.5Zm0 0c0-2.8-2.2-5-5.2-5.1.1 2.9 2.3 5.1 5.2 5.1Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden="true">
          <rect
            x="6.2"
            y="6.2"
            width="11.6"
            height="11.6"
            rx="3.2"
            transform="rotate(45 12 12)"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.65"
          />
          <circle cx="12" cy="12" r="1.8" fill="currentColor" />
        </svg>
      );
  }
}

interface CategoryBadgeIconProps {
  name: string;
  isIncome?: boolean;
  tintColor?: string;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Ícono de categoría personalizado con fondo suave y contraste accesible.
 */
export function CategoryBadgeIcon({
  name,
  isIncome = false,
  tintColor,
  size = "md",
  className,
}: CategoryBadgeIconProps) {
  const kind = resolveCategoryKind(name, isIncome);
  const sizeClass = size === "sm" ? "size-8 rounded-lg" : "size-10 rounded-xl";

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center",
        sizeClass,
        !tintColor &&
          (isIncome
            ? "bg-soft text-primary"
            : "bg-expense-soft text-expense"),
        className
      )}
      style={
        tintColor
          ? {
              backgroundColor: `${tintColor}1a`,
              color: tintColor,
            }
          : undefined
      }
    >
      <CustomCategoryGlyph kind={kind} />
    </span>
  );
}
