import { HiXMark } from "react-icons/hi2";

import { useSidePanelStore } from "@/components/layout/sidePanelStore";
import { useLayoutEditStore } from "@/features/dashboard/stores/layoutEditStore";
import { useSettingsStore } from "@/features/settings/stores";
import { glassBackdrop, requestGlassGuide } from "./glass";

// Shown once, the first time Glass is see-through: a page can't tell whether
// the browser really shows the desktop, so it asks, and points to the setup
// steps in Settings if all the person sees is a plain colour. It waits while
// a side panel is open (Settings already shows the guide there) or the
// layout is being edited (the edit bar sits where it would).
export default function GlassHint() {
  const show = useSettingsStore((s) => glassBackdrop(s.settings.ui) === "clear" && !s.settings.ui?.glassHintDismissed);
  const persistSettings = useSettingsStore((s) => s.persistSettings);
  const openSettings = useSidePanelStore((s) => s.openSettings);
  const panelOpen = useSidePanelStore((s) => s.panel !== null);
  const editing = useLayoutEditStore((s) => s.editing);

  if (!show || panelOpen || editing) return null;

  const dismiss = () => {
    void persistSettings((prev) => ({ ...prev, ui: { ...prev.ui, glassHintDismissed: true } }));
  };

  const showSteps = () => {
    requestGlassGuide();
    openSettings("appearance");
    dismiss();
  };

  return (
    <div className="glass-hint surface-glass" role="status">
      <p>
        <strong>Glass is on.</strong> If you can see your desktop behind the cards, you're all set. Plain colour instead? Your browser needs a setting
        first.
      </p>
      <div className="glass-hint-actions">
        <button type="button" className="collection-primary-btn" onClick={showSteps}>
          Show me how
        </button>
        <button type="button" className="collection-ghost-btn" onClick={dismiss}>
          It works
        </button>
      </div>
      <button type="button" className="glass-hint-close" onClick={dismiss} aria-label="Dismiss">
        <HiXMark className="size-4" />
      </button>
    </div>
  );
}
