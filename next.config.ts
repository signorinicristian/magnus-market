import type { NextConfig } from "next";

const nextConfig: NextConfig = {
/* config options here */
images: {
remotePatterns: [
{ protocol: "https", hostname: "picsum.photos" },
{ protocol: "https", hostname: "fastly.picsum.photos" },
{ protocol: "https", hostname: "res.cloudinary.com" },
],
},
experimental: {
agentFeedback: true,
},
turbopack: {
rules: {
 "*.css": {
loaders: ["@tailwindcss/turbopack"],
},
},
},
};

export default nextConfig;
