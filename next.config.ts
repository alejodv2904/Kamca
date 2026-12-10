import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Las migraciones (al arrancar) y el logo (en el PDF del despacho) se leen del disco: que viajen con el despliegue.
  outputFileTracingIncludes: { '/*': ['./db/migraciones/**/*', './public/kamca-logo.png'] },
};

export default nextConfig;
