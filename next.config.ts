import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The site needs no secrets on the server: the database decides who may read and change what.
  poweredByHeader: false,
};

export default nextConfig;
