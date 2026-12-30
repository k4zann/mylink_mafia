let supported: boolean | undefined;

/** Whether this browser and computer can draw 3D at all. */
export function canDraw3D() {
  if (supported === undefined) {
    const context = document.createElement("canvas").getContext("webgl2");
    supported = context !== null;
    // Browsers allow only a few contexts at once, so the test gives its own back.
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return supported;
}
