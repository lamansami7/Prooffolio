"use client";

import { useEffect, useRef } from "react";

/**
 * Records a public portfolio view.
 *
 * Privacy choices:
 *  - no cookies and no identifier in the browser;
 *  - one request per path per tab session, so a refresh does not inflate counts;
 *  - the server derives a rotating salted hash from the request, never storing
 *    an IP address.
 */
export function ViewTracker({
  username,
  projectSlug,
  path,
}: {
  username: string;
  projectSlug?: string;
  path: string;
}) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;

    const storageKey = `pf:viewed:${path}`;
    try {
      if (window.sessionStorage.getItem(storageKey)) return;
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      // Storage can be unavailable (private mode, strict settings). The view is
      // still recorded once per page load in that case.
    }

    const body = JSON.stringify({ username, projectSlug: projectSlug ?? null, path });
    void fetch("/api/analytics", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
      credentials: "omit",
    }).catch(() => undefined);
  }, [username, projectSlug, path]);

  return null;
}
