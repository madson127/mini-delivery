import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

// Equivalente ao __dirname em ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;