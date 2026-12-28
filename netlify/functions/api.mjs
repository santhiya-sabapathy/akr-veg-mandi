export { default } from "../../server/netlify.mjs";
export const config = { path: "/api/*", excludedPath: ["/api/login", "/api/enquiry"] };
