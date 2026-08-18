export const thrissurTheme = {
  colors: {
    primary: {
      50: "#fef7ee",
      100: "#fdeed9",
      200: "#fadab3",
      300: "#f6c07b",
      400: "#f19e45",
      500: "#ed7d15",
      600: "#e05d0a",
      700: "#bb4108",
      800: "#96330c",
      900: "#7a2c0e",
      950: "#411404",
    },
    secondary: {
      50: "#fdf4ed",
      100: "#fae8da",
      200: "#f5d0b4",
      300: "#ebb082",
      400: "#e18b53",
      500: "#d86f32",
      600: "#c85422",
      700: "#a7401e",
      800: "#88361e",
      900: "#70301d",
      950: "#3b160c",
    },
    accent: {
      50: "#fef3f2",
      100: "#fee8e6",
      200: "#fcd8d2",
      300: "#f9bba9",
      400: "#f59277",
      500: "#f06b49",
      600: "#e84d2a",
      700: "#d03118",
      800: "#ac2918",
      900: "#8e2519",
      950: "#4a110c",
    },
    gold: {
      50: "#fffbeb",
      100: "#fef3c7",
      200: "#fde68a",
      300: "#fcd34d",
      400: "#fbbf24",
      500: "#f59e0b",
      600: "#d97706",
      700: "#b45309",
      800: "#92400e",
      900: "#78350f",
      950: "#451a03",
    },
    red: {
      50: "#fef2f2",
      100: "#fee2e2",
      200: "#fecaca",
      300: "#fca5a5",
      400: "#f87171",
      500: "#ef4444",
      600: "#dc2626",
      700: "#b91c1c",
      800: "#991b1b",
      900: "#7f1d1d",
      950: "#450a0a",
    },
    neutral: {
      50: "#fafafa",
      100: "#f5f5f5",
      200: "#e5e5e5",
      300: "#d4d4d4",
      400: "#a3a3a3",
      500: "#737373",
      600: "#525252",
      700: "#404040",
      800: "#262626",
      900: "#171717",
      950: "#0a0a0a",
    },
  },
  fonts: {
    sans: "var(--font-inter)",
    malayalam: {
      primary: "var(--font-rachana)",
      secondary: "var(--font-manjari)",
      display: "var(--font-keraleeyam)",
      ui: "var(--font-dyuthi)",
    },
  },
  spacing: {
    xs: "0.25rem",
    sm: "0.5rem",
    md: "1rem",
    lg: "1.5rem",
    xl: "2rem",
    "2xl": "3rem",
    "3xl": "4rem",
  },
  borderRadius: {
    sm: "0.375rem",
    md: "0.5rem",
    lg: "0.75rem",
    xl: "1rem",
    "2xl": "1.5rem",
    full: "9999px",
  },
  shadows: {
    sm: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
    md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
    lg: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
    xl: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
    glow: "0 0 20px -5px rgb(237 125 21 / 0.4)",
    glowRed: "0 0 20px -5px rgb(220 38 38 / 0.4)",
    glowGold: "0 0 20px -5px rgb(245 158 11 / 0.4)",
  },
  transitions: {
    fast: "150ms cubic-bezier(0.4, 0, 0.2, 1)",
    normal: "200ms cubic-bezier(0.4, 0, 0.2, 1)",
    slow: "300ms cubic-bezier(0.4, 0, 0.2, 1)",
    spring: "400ms cubic-bezier(0.34, 1.56, 0.64, 1)",
  },
  breakpoints: {
    sm: "640px",
    md: "768px",
    lg: "1024px",
    xl: "1280px",
    "2xl": "1536px",
  },
} as const;

export type ThrissurTheme = typeof thrissurTheme;

export function cn(...inputs: (string | undefined | null | false | Record<string, boolean>)[]): string {
  return inputs
    .filter(Boolean)
    .map((input) => {
      if (typeof input === "string") return input;
      if (input && typeof input === "object") {
        return Object.entries(input)
          .filter(([, value]) => value)
          .map(([key]) => key)
          .join(" ");
      }
      return "";
    })
    .join(" ");
}