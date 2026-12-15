import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// Keep hot-reload chunks intact when a static export runs.
export default function nextConfig(phase: string): NextConfig {
  return {
    ...(phase === PHASE_DEVELOPMENT_SERVER ? { distDir: ".next-local" } : { output: "export" as const }),
    trailingSlash: true,
    images: { unoptimized: true },
  };
}
