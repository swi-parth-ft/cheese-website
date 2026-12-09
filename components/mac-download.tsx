"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { macDownloadURL } from "../lib/site-config";

type Part = { hash: string; size: number };

async function fetchPart(part: Part, signal: AbortSignal) {
  for (let attempt = 0; ; attempt++) {
    signal.throwIfAborted();
    try {
      const timeout = AbortSignal.timeout([12000, 25000, 60000, 120000][attempt]);
      const response = await fetch("/downloads/parts/" + part.hash, {
        signal: AbortSignal.any([signal, timeout]),
        cache: attempt ? "reload" : "default",
      });
      if (!response.ok) throw new Error("Unavailable part");
      const data = await response.arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", data);
      const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
      if (data.byteLength !== part.size || hex !== part.hash) throw new Error("Invalid part");
      return data;
    } catch (error) {
      if (attempt === 3 || signal.aborted) throw error;
    }
  }
}

export function MacDownload({ children, className }: { children: ReactNode; className?: string }) {
  const active = useRef<AbortController | null>(null);
  const [label, setLabel] = useState("");
  const [direct, setDirect] = useState(false);
  useEffect(() => () => active.current?.abort(), []);

  async function download(event: MouseEvent<HTMLAnchorElement>) {
    if (direct || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
        !globalThis.crypto?.subtle || typeof AbortSignal.any !== "function" ||
        typeof AbortSignal.timeout !== "function") return;
    event.preventDefault();
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setLabel("Downloading… 0%");
    try {
      const response = await fetch("/downloads/parts.json", {
        cache: "no-store",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
      });
      if (!response.ok) throw new Error("Unavailable installer");
      const parts: Part[] = await response.json();
      if (!Array.isArray(parts) || !parts.length || parts.some(part =>
        !/^[a-f0-9]{64}$/.test(part.hash) || !Number.isInteger(part.size) ||
        part.size < 1 || part.size > 1048576)) throw new Error("Invalid installer manifest");
      const total = parts.reduce((sum, part) => sum + part.size, 0);
      const buffers: ArrayBuffer[] = new Array(parts.length);
      let next = 0;
      let received = 0;
      async function worker() {
        while (next < parts.length) {
          const index = next++;
          buffers[index] = await fetchPart(parts[index], controller.signal);
          received += buffers[index].byteLength;
          setLabel("Downloading… " + Math.floor(received * 100 / total) + "%");
        }
      }
      await Promise.all(Array.from({ length: Math.min(4, parts.length) }, worker));
      const url = URL.createObjectURL(new Blob(buffers, { type: "application/octet-stream" }));
      const save = document.createElement("a");
      save.href = url;
      save.download = "Cheese-Mac.dmg";
      document.body.appendChild(save);
      save.click();
      save.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setLabel("");
    } catch {
      if (!controller.signal.aborted) {
        setDirect(true);
        setLabel("Retry direct download");
      }
    } finally {
      controller.abort();
      active.current = null;
    }
  }
  return <a className={className} href={macDownloadURL} onClick={download}>{label || children}</a>;
}
