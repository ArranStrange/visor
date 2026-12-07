import { createTheme } from "@mui/material/styles";

// Tonal surface ladder for elevated, non-photo surfaces (cards, panels).
// Depth comes from lighter neutral greys — never white — so photos stay the
// brightest element on the page. Each rung sits ~1.10:1 above the one below:
// enough to read as a step, not enough to lift the floor and flatten the
// images. The canvas stays near-black (darker than Notion-style darks) so
// photography keeps maximum pop. Referenced via palette paths, e.g.
// "surface.raised".
const surface = {
  sunken: "#050505",
  canvas: "#0A0A0A",
  raised: "#171717",
  raisedHover: "#212121",
  overlay: "#282828",
  input: "#101010",
  border: "#323232",
  outline: "#424242",
};

// Overlay tokens for content rendered on top of photography.
// Referenced in sx via palette paths, e.g. backgroundColor: "overlay.scrimSubtle".
const overlay = {
  scrimSubtle: "rgba(0, 0, 0, 0.15)",
  scrimMedium: "rgba(0, 0, 0, 0.3)",
  scrimStrong: "rgba(0, 0, 0, 0.5)",
  scrimHeavy: "rgba(0, 0, 0, 0.7)",
  scrimSolid: "rgba(0, 0, 0, 0.9)",
  // Eased multi-stop ramp for text over photography. A single-stop
  // linear ramp bands visibly and lets bright image areas eat the type;
  // the eased curve holds the text without a text-shadow crutch.
  scrimRamp:
    "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.62) 14%, rgba(0,0,0,0.30) 32%, rgba(0,0,0,0.10) 52%, rgba(0,0,0,0) 70%)",
  white: "rgba(255, 255, 255, 0.9)",
  whiteSoft: "rgba(255, 255, 255, 0.7)",
  whiteHover: "rgba(255, 255, 255, 0.2)",
  whiteBorder: "rgba(255, 255, 255, 0.1)",
};

const floatingIconButtonStyles = {
  backgroundColor: overlay.scrimHeavy,
  color: "white",
  width: 32,
  height: 32,
  "&:hover": {
    backgroundColor: overlay.scrimSolid,
  },
};

export const visorTheme = createTheme({
  palette: {
    // VISOR is intentionally dark-only; there is no light palette to maintain.
    mode: "dark",
    background: {
      default: surface.canvas,
      paper: surface.raised,
    },
    primary: {
      main: "#E0E0E0",
      light: "#F5F5F5",
      dark: "#AAAAAA",
      contrastText: "#080808",
    },
    secondary: {
      main: "#FF7E4D",
      light: "#FFA47D",
      dark: "#CC653D",
      contrastText: "#080808",
    },
    error: {
      main: "#F44336",
      light: "#E57373",
      dark: "#D32F2F",
      contrastText: "#080808",
    },
    warning: {
      main: "#FF9800",
      light: "#FFB74D",
      dark: "#F57C00",
      contrastText: "#080808",
    },
    success: {
      main: "#4CAF50",
      light: "#81C784",
      dark: "#388E3C",
      contrastText: "#080808",
    },
    info: {
      main: "#2196F3",
      light: "#64B5F6",
      dark: "#1976D2",
      contrastText: "#080808",
    },
    text: {
      primary: "#F5F5F5",
      secondary: "#AAAAAA",
      disabled: "#666666",
    },
    divider: surface.border,
    action: {
      hover: "rgba(255,255,255,0.08)",
      selected: "rgba(255,255,255,0.12)",
      disabled: "rgba(255,255,255,0.30)",
    },
    overlay,
    surface,
  },
  typography: {
    fontFamily: `'Inter', 'Helvetica Neue', 'Arial', sans-serif`,
    fontSize: 14,
    display: {
      fontSize: 64,
      fontWeight: 300,
      lineHeight: 1,
    },
    h1: {
      fontWeight: 700,
      fontSize: "2rem",
      letterSpacing: "-0.5px",
    },
    h2: {
      fontWeight: 600,
      fontSize: "1.5rem",
      letterSpacing: "-0.3px",
    },
    h3: {
      fontWeight: 600,
      fontSize: "1.25rem",
    },
    subtitle1: {
      fontSize: 16,
      fontWeight: 600,
    },
    subtitle2: {
      fontSize: 14,
      fontWeight: 600,
    },
    body2: {
      fontSize: 14,
    },
    caption: {
      fontSize: 12,
    },
    button: {
      textTransform: "none",
      fontWeight: 500,
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: (theme) => ({
        body: {
          backgroundColor: theme.palette.background.default,
          color: theme.palette.text.primary,
          fontFamily: theme.typography.fontFamily,
        },
        a: {
          color: theme.palette.text.primary,
          textDecoration: "none",
          transition: "color 0.2s ease-in-out",
          "&:hover": {
            color: theme.palette.secondary.light,
          },
        },
        "*::-webkit-scrollbar": {
          width: 10,
        },
        "*::-webkit-scrollbar-track": {
          backgroundColor: theme.palette.surface.raised,
        },
        "*::-webkit-scrollbar-thumb": {
          backgroundColor: theme.palette.surface.outline,
          borderRadius: 4,
        },
        "*::-webkit-scrollbar-thumb:hover": {
          backgroundColor: theme.palette.text.disabled,
        },
      }),
    },
    // MUI dark mode tints Paper by elevation via a backgroundImage alpha
    // wash; we disable it and map elevation to the surface ladder
    // explicitly instead, so every plane is a deliberate rung.
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
        },
      },
    },
    // Floating surfaces take the top rung so they read as stacked above
    // cards rather than merged with them. Menus render through Popover,
    // so this covers them too.
    MuiPopover: {
      styleOverrides: {
        paper: ({ theme }) => ({
          backgroundColor: theme.palette.surface.overlay,
          border: `1px solid ${theme.palette.surface.border}`,
        }),
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: ({ theme }) => ({
          backgroundColor: theme.palette.surface.overlay,
          border: `1px solid ${theme.palette.surface.border}`,
        }),
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
    },
    MuiCard: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        // Fill and hairline together: the fill step alone is ~1.11:1 —
        // real but marginal — and the 1px border at ~1.50:1 is what makes
        // the edge unambiguous. Neither is sufficient on its own.
        root: ({ theme }) => ({
          backgroundColor: theme.palette.surface.raised,
          border: `1px solid ${theme.palette.surface.border}`,
          borderRadius: 16,
          transition: "transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out",
          // Lift on hover — guarded so it cannot stick after a tap on
          // touch screens, and stilled for reduced-motion users.
          "@media (hover: hover)": {
            "&:hover": {
              transform: "translateY(-4px)",
              boxShadow: `0 8px 25px ${theme.palette.overlay.scrimSubtle}`,
            },
          },
          "@media (prefers-reduced-motion: reduce)": {
            transition: "none",
            "&:hover": {
              transform: "none",
            },
          },
        }),
      },
      variants: [
        {
          // Photo cards: the image defines the surface, so the opaque
          // hairline gives way to a faint ring that reads as part of the
          // photograph rather than a competing panel edge.
          props: { variant: "photo" },
          style: {
            border: "none",
            boxShadow: `0 0 0 1px ${overlay.whiteBorder}`,
            // The lift shadow must ride with the ring, or hovering would
            // replace one boxShadow with the other and drop the ring.
            "@media (hover: hover)": {
              "&:hover": {
                boxShadow: `0 0 0 1px ${overlay.whiteBorder}, 0 8px 25px ${overlay.scrimSubtle}`,
              },
            },
          },
        },
      ],
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          "&.floating": floatingIconButtonStyles,
        },
      },
      variants: [
        {
          props: { variant: "floating" },
          style: floatingIconButtonStyles,
        },
      ],
    },
    MuiAvatar: {
      variants: [
        {
          props: { variant: "creator" },
          style: {
            backgroundColor: overlay.scrimHeavy,
          },
        },
      ],
    },
    MuiChip: {
      variants: [
        {
          props: { variant: "overlay" },
          style: {
            color: "white",
            backgroundColor: "black",
            border: "none",
            cursor: "pointer",
            "& .MuiChip-label": {
              color: "white",
            },
            "&:hover": {
              backgroundColor: overlay.whiteHover,
            },
          },
        },
      ],
    },
    MuiTypography: {
      variants: [
        {
          props: { variant: "overlayTitle" },
          style: {
            fontSize: "1rem",
            color: overlay.white,
            textShadow: "0 1px 3px rgba(0,0,0,0.9), 0 0 16px rgba(0,0,0,0.6)",
            transition: "color 0.8s ease-in-out",
          },
        },
        {
          props: { variant: "overlaySubtitle" },
          style: {
            fontSize: "0.875rem",
            color: overlay.white,
            textShadow: "0 1px 2px rgba(0,0,0,0.9), 0 0 12px rgba(0,0,0,0.6)",
            transition: "color 0.8s ease-in-out",
          },
        },
      ],
    },
    MuiTextField: {
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundColor: theme.palette.surface.input,
          borderRadius: 12,
        }),
      },
    },
    MuiTooltip: {
      defaultProps: {
        arrow: true,
      },
    },
  },
});
