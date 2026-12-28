/** Calls the site's server. Throws an Error whose message is the server's error code. */
export async function api(path, method = "GET", data) {
  let r;
  try {
    r = await fetch("/api/" + path, { method, headers: data && { "Content-Type": "application/json" }, body: data && JSON.stringify(data) });
  } catch {
    throw new Error("offline");
  }
  const d = await r.json().catch(() => null);
  if (!r.ok || !d) throw new Error(d?.error || (r.status === 429 ? "locked" : r.status === 404 ? "noServer" : "server"));
  return d;
}

export const newId = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

/**
 * Saves a copy of what a customer is about to send on WhatsApp. It never gets in
 * their way: if saving fails, the WhatsApp message still goes.
 * kind: "order" | "farmer" | "buyer". Sending the same id again updates that copy.
 */
export const saveEnquiry = (kind, data) =>
  fetch("/api/enquiry", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: newId(), ...data, kind }) }).catch(() => {});
