import { useEffect, useRef, useState } from "react";
import { HiCheck, HiOutlineClipboard } from "react-icons/hi2";

import { TRANSPARENCY_PREF, canShowThrough, glassBackdrop, isMac, takeGlassGuideRequest } from "@/features/scenes/glass";
import { SegmentedControl } from "../controls";
import { setUiValue, type SettingsSectionProps } from "./types";

type BackdropChoice = "auto" | "clear" | "soft";

// Plain-language setup for the Glass theme: whether this browser can show
// the desktop at all, the three steps for Zen, what to try when it doesn't
// work, and a manual choice, since no browser tells a page whether it's
// actually see-through.
export default function GlassGuide({ settings, updateSettings, applied }: SettingsSectionProps & { applied: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const firefox = canShowThrough();
  const mac = isMac();
  const [stepsOpen, setStepsOpen] = useState(firefox);
  const [copied, setCopied] = useState(false);

  const saved = settings.ui?.glassBackdrop;
  const choice: BackdropChoice = saved === "clear" || saved === "soft" ? saved : "auto";
  const backdrop = applied ? glassBackdrop(settings.ui) : null;

  // Opened from the dashboard's hint: bring the steps into view.
  useEffect(() => {
    if (!takeGlassGuideRequest()) return;
    setStepsOpen(true);
    requestAnimationFrame(() => ref.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(TRANSPARENCY_PREF);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard refused (no focus or no permission): the name is on screen to select by hand.
    }
  };

  const status = !firefox
    ? "This browser always paints a solid page behind websites, so Glass shows a soft wash of colour behind the frosted cards. To see your desktop instead, open this page in Zen and follow the steps below."
    : backdrop === "soft"
      ? "Glass is using the soft backdrop. Once you've done the steps below, choose See-through."
      : "In Zen, Glass can show your desktop behind the cards. If you see a plain colour instead, Zen needs the steps below first (about two minutes, once).";

  return (
    <div ref={ref} className="glass-guide" aria-labelledby="glass-guide-title">
      <h3 id="glass-guide-title" className="glass-guide-title">
        See your desktop behind the cards
      </h3>
      <p className="glass-guide-status">{status}</p>

      {applied && (
        <div className="glass-guide-choice">
          <SegmentedControl
            label="Glass backdrop"
            value={choice}
            onChange={(value) => setUiValue(updateSettings, "glassBackdrop", value === "auto" ? undefined : value)}
            options={[
              { value: "auto", label: "Automatic" },
              { value: "clear", label: "See-through" },
              { value: "soft", label: "Soft" },
            ]}
          />
          <p className="glass-guide-note">Automatic is See-through in Zen and Soft everywhere else.</p>
        </div>
      )}

      <details className="glass-guide-section" open={stepsOpen} onToggle={(event) => setStepsOpen(event.currentTarget.open)}>
        <summary>Set up see-through in Zen (3 steps)</summary>
        <ol className="glass-guide-steps">
          <li>
            <strong>Add the Transparent Zen mod.</strong> Open Zen's settings ({mac ? <kbd>⌘ ,</kbd> : "menu → Settings"}), choose <em>Zen Mods</em>, search for
            “Transparent Zen” and install it.
          </li>
          <li>
            <strong>Let pages be see-through.</strong> Type <code>about:config</code> in the address bar and press {mac ? "Return" : "Enter"}, then accept
            the warning. Search for this setting:
            <span className="glass-guide-pref">
              <code>{TRANSPARENCY_PREF}</code>
              <button type="button" onClick={copy} aria-label="Copy the setting's name">
                {copied ? <HiCheck className="size-3.5" /> : <HiOutlineClipboard className="size-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </span>
            Double-click it so it reads <em>true</em>. If nothing is listed, pick <em>Boolean</em>, press <em>+</em>, and make sure it reads <em>true</em>.
          </li>
          <li>
            <strong>Restart Zen.</strong> Quit it completely ({mac ? <kbd>⌘ Q</kbd> : "menu → Quit"}; closing the window isn't enough), then open it again.
          </li>
        </ol>
        <p className="glass-guide-note">
          <code>about:</code> pages can't be opened from a link, so the address has to be typed. Other Firefox-based browsers need the same setting, plus a
          theme that makes their window see-through.
        </p>
      </details>

      <details className="glass-guide-section">
        <summary>Still seeing a plain background?</summary>
        <ul className="glass-guide-tips">
          <li>Check that the setting in step 2 reads <em>true</em>, and that you quit Zen fully rather than closing the window.</li>
          <li>Check that Transparent Zen is switched on under Zen Mods.</li>
          <li>Still not working? Choose <em>Soft</em>: the cards stay frosted over a gentle wash of colour.</li>
          <li>If you remove the mod later, set the setting back to <em>false</em> first.</li>
        </ul>
      </details>
    </div>
  );
}
