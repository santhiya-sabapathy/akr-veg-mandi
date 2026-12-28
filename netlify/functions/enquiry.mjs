export { default } from "../../server/netlify.mjs";
export const config = { path: "/api/enquiry", rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] } };
