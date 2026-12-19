import type { ReactNode } from 'react';

interface OptionalExternalSceneSlotProps {
  /**
   * Optional self-hosted `.splinecode` or `.riv` local export path.
   * Defaults to undefined so the showcase always uses the 100% self-contained
   * 60,000-particle GLSL WebGL engine with zero external CDN requests.
   */
  externalAssetSrc?: string;
  renderExternal?: (src: string) => ReactNode;
  children: ReactNode;
}

/**
 * Documented extension seam for optionally mounting a local Spline or Rive
 * scene export in future deployments while defaulting cleanly to GLSL WebGL.
 */
export function OptionalExternalSceneSlot({
  externalAssetSrc,
  renderExternal,
  children,
}: OptionalExternalSceneSlotProps) {
  if (externalAssetSrc && renderExternal) {
    return <>{renderExternal(externalAssetSrc)}</>;
  }
  return <>{children}</>;
}
