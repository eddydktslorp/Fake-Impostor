import { STUDIO_THEME, StudioContext } from "./studioTheme.js";

export function StudioProvider({ children, lowFx = false }) {
  return (
    <StudioContext.Provider value={STUDIO_THEME}>
      <div
        className={`root studio-root${lowFx ? " low-fx" : ""}`}
        data-studio={STUDIO_THEME.id}
        data-studio-low-fx={lowFx ? "true" : "false"}
      >
        {children}
      </div>
    </StudioContext.Provider>
  );
}
