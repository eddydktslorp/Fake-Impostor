import { createContext, useContext } from "react";

export const STUDIO_THEME = Object.freeze({
  id: "impostor-nocturno",
  name: "Impostor Nocturno",
  tokens: Object.freeze([
    { name: "--studio-accent", value: "#7c6dfa" },
    { name: "--studio-accent-2", value: "#b06dff" },
    { name: "--studio-danger", value: "#ff4f6e" },
    { name: "--studio-success", value: "#1fda8b" },
    { name: "--studio-canvas", value: "#04040f" },
  ]),
});

export const StudioContext = createContext(STUDIO_THEME);

export function useStudio() {
  return useContext(StudioContext);
}
