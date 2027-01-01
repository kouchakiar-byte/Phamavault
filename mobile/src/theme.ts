export const colors = {
  vault900: "#0B1F3A",
  vault950: "#06111F",
  vault800: "#12305A",
  molecule500: "#0E9F9A",
  molecule400: "#2CC4BC",
  molecule50: "#EDFAF9",
  capsule500: "#C9A54C",
  capsule400: "#DCBD6D",
  paper: "#F6F8FB",
  ink: "#0F1B2D",
  muted: "#52627A",
  line: "#DDE4EE",
  white: "#FFFFFF",
  danger: "#B42318",
};

export function palette(dark: boolean) {
  if (!dark) {
    return {
      paper: "#F6F8FB",
      card: "#FFFFFF",
      ink: "#0F1B2D",
      muted: "#52627A",
      line: "#DDE4EE",
      molecule50: "#EDFAF9",
      molecule700: "#0A7A76",
      capsuleSoft: "#FBF6E8",
      capsule700: "#8A6A1F",
      bar: "#0B1F3A",
    };
  }
  return {
    paper: "#06111F",
    card: "#0B1F3A",
    ink: "#F3F6FA",
    muted: "#C5D0E0",
    line: "#1C4373",
    molecule50: "#0A3D3B",
    molecule700: "#2CC4BC",
    capsuleSoft: "#3A3018",
    capsule700: "#DCBD6D",
    bar: "#06111F",
  };
}

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://pharmavault.ir";
