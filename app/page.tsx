import { macDownloadURL } from "../lib/site-config";
import styles from "./placeholder.module.css";

const testFlightURL = "https://testflight.apple.com/join/n5vXxaqs";

export default function Home() {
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
        <div className={styles.actions} id="download">
          <a className="button" href={macDownloadURL}>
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
