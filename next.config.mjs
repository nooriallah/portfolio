/**
 * next.config.mjs — Next.js configuration for the portfolio.
 *
 * What this file does:
 *  - `images.remotePatterns` whitelists the hosts that `next/image` may load
 *    from: the old Netlify image host (legacy portrait / QR / testimonial
 *    photos) and Cloudinary (everything uploaded through the admin panel).
 *  - `transpilePackages` keeps three.js / R3F happy under the Next bundler.
 *
 *  - `output` switches on Next's "standalone" build ONLY when the Dockerfile
 *    asks for it (it sets NEXT_OUTPUT=standalone). Netlify and `npm run dev`
 *    never set that variable, so they build exactly as before.
 *
 * To allow another image host, add one more object to `remotePatterns`.
 */

/** @type {import('next').NextConfig} */
const nextConfig = {
  // DOCKER ONLY: "standalone" makes `next build` write a small self-contained
  // server into .next/standalone (server.js + only the node_modules it needs),
  // which is what the Dockerfile copies into the final image.
  // Leave this line alone — it does nothing unless NEXT_OUTPUT is set.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,

  images: {
    remotePatterns: [
      { protocol: "https", hostname: "nooriallah.netlify.app" },
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
  // three.js ships ESM that the server bundle occasionally trips over.
  transpilePackages: ["three", "@react-three/fiber"],
};

export default nextConfig;
