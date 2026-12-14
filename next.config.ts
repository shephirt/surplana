import type { NextConfig } from "next";
import { readFileSync } from "node:fs";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

// The version comes from package.json and is inlined at build time (also inside the Docker image).
const nextConfig: NextConfig = { output: "standalone", env: { NEXT_PUBLIC_APP_VERSION: version } };
export default nextConfig;
