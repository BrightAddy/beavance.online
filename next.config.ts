import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The homepage needs no server, so it ships as plain files. Remove this line
  // (and the Netlify settings that go with it) when accounts and orders arrive.
  output: "export",
};

export default nextConfig;
