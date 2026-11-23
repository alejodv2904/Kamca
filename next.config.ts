import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Las migraciones se leen del disco al arrancar: que viajen con el despliegue.
  outputFileTracingIncludes: { '/*': ['./db/migraciones/**/*'] },
};

export default nextConfig;
