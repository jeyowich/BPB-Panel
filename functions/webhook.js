const GAS_URL = "https://script.google.com/macros/s/AKfycbzdti_lBZ8ST9Yp5yZjGYPC6wZmrqjfqBorw5v6fWlsX1BEcKWturcvA2fXjydwwy8tLA/exec";

export async function onRequest(context) {
  const request = context.request;

  if (request.method !== "POST") {
    return new Response("OK", {
      status: 200,
      headers: { "content-type": "text/plain; charset=utf-8" }
    });
  }

  const rawBody = await request.text();

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new Response("Invalid JSON", {
      status: 400,
      headers: { "content-type": "text/plain; charset=utf-8" }
    });
  }

  const event = String(payload.event || "").trim();

  // Zernio validation/test event.
  if (event === "webhook.test") {
    return new Response("OK", {
      status: 200,
      headers: { "content-type": "text/plain; charset=utf-8" }
    });
  }

  // Only process post publication events.
  if (
    event !== "post.platform.published" &&
    event !== "post.published" &&
    event !== "post.external.created"
  ) {
    return new Response("OK", {
      status: 200,
      headers: { "content-type": "text/plain; charset=utf-8" }
    });
  }

  // Forward the original Zernio payload to Apps Script.
  try {
    const gasResponse = await fetch(GAS_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: rawBody,
      redirect: "follow"
    });

    // Apps Script may return an HTML wrapper even when doPost executed.
    // We only need a successful HTTP response back to Zernio.
    if (!gasResponse.ok) {
      return new Response("Forwarding failed: " + gasResponse.status, {
        status: 502,
        headers: { "content-type": "text/plain; charset=utf-8" }
      });
    }

    return new Response("OK", {
      status: 200,
      headers: { "content-type": "text/plain; charset=utf-8" }
    });
  } catch (error) {
    return new Response("Forwarding error", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8" }
    });
  }
}
