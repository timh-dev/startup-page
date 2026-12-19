/**
 * Marks the page while the window is being resized (`data-resizing` on
 * <html>), so CSS can drop transitions for the moment. Otherwise the grid,
 * every card and the page arrows ease toward each new size a frame behind,
 * and the whole page swims as you drag the window's edge or snap it.
 */
export function watchWindowResizing(settleMs = 150): () => void {
  const root = document.documentElement;
  let timer = 0;
  const onResize = () => {
    root.dataset.resizing = "";
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      delete root.dataset.resizing;
    }, settleMs);
  };
  window.addEventListener("resize", onResize);
  return () => {
    window.removeEventListener("resize", onResize);
    window.clearTimeout(timer);
    delete root.dataset.resizing;
  };
}
