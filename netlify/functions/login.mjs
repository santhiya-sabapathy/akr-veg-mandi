export { default } from "../../server/netlify.mjs";
export const config = { path: "/api/login", rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] } };
