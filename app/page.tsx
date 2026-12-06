"use client";

import { useEffect, useState } from "react";
import { selectMacRelease } from "../lib/releases";
import { releasePage } from "../lib/site-config";
import styles from "./placeholder.module.css";

const testFlightURL = "https://testflight.apple.com/join/n5vXxaqs";

export default function Home() {
  const [downloadURL, setDownloadURL] = useState(releasePage);

  useEffect(() => {
    const abort = new AbortController();
    fetch("https://api.github.com/repos/swi-parth-ft/cheese-releases/releases/latest", {
      signal: abort.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        const release = selectMacRelease(data);
        if (release) setDownloadURL(release.downloadURL);
      })
      .catch(() => {
        // Keep the release page as a fallback when the API is unavailable.
      });
    return () => abort.abort();
  }, []);

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <img
          className={styles.icon}
          src="/brand/cheese.png"
          alt="Cheese"
          width={112}
          height={112}
          fetchPriority="high"
        />
        <h1>Your Mac. Wherever you are.</h1>
        <p>
          Control your Mac from your iPhone or iPad. Install the companion app
          on the Mac you want to control, then get the iPhone or iPad beta
          through TestFlight.
        </p>
        <div className={styles.actions}>
          <a className="button" href={downloadURL}>
            Download Mac companion
          </a>
          <a className={`button ${styles.secondary}`} href={testFlightURL}>
            TestFlight for iPhone &amp; iPad
          </a>
        </div>
      </div>
    </main>
  );
}
