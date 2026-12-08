import { useNavigate } from "react-router-dom";
import styles from "./Hero.module.css";

// Fake bookings for the live tag. Later you can fetch these from your API.


export default function Hero() {
  const navigate = useNavigate();

  

  return (
    <section className={styles.hero}>
      <div className={styles.content}>
        {/* LEFT: text, buttons and the live booking tag */}
        <div className={styles.text}>
          <p className={styles.eyebrow}>
            <span aria-hidden="true" />
            Thoughtfully planned journeys for every traveler
          </p>
          <h1 className={styles.title}>
            Discover more.
            <span className={styles.go}>Go together.
</span>
          </h1>

          <p className={styles.desc}>
            Explore trips, local experiences, and events happening around you.
            Choose what interests you and make the booking in a few taps.
          </p>

          <div className={styles.buttons}>
            <button className={styles.primary} onClick={() => navigate("/package")}>
              Explore trips & experiences
            </button>
            <button className={styles.ghost} onClick={() => navigate("/know-us")}>
              How it works
            </button>
          </div>

          <ul className={styles.highlights} aria-label="What to expect">
            <li>Planned itineraries</li>
            <li>Guided trips and local hosts</li>
            <li>Clear booking details</li>
          </ul>

          {/* The key makes the tag replay its slide-in animation on every change */}
        </div>

        <div className={styles.mapPanel}>
          <div className={styles.mapHeading}>
            <span className={styles.mapIcon} aria-hidden="true">↗</span>
            <div>
              <span className={styles.mapKicker}>YOUR JOURNEY</span>
              <strong>Many routes. A whole lot to discover.</strong>
            </div>
          </div>
          <svg className={styles.map} viewBox="0 0 500 400" aria-hidden="true">
            <path
              id="route"
              d="M40,330 C110,320 130,210 230,205 S380,110 440,70"
              className={styles.dotted}
            />
            <path
              d="M40,330 C110,320 130,210 230,205 S380,110 440,70"
              pathLength="1"
              className={styles.line}
            />
            <circle cx="40" cy="330" r="9" className={styles.pin} />
            <circle cx="230" cy="205" r="9" className={styles.pin} />
            <circle cx="440" cy="70" r="9" className={styles.pin} />
            <circle cx="230" cy="205" r="9" className={styles.ring}>
              <animate attributeName="r" values="9;28" dur="1.8s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.9;0" dur="1.8s" repeatCount="indefinite" />
            </circle>
            <text x="40" y="362" className={styles.label}>Jaipur</text>
            <text x="230" y="172" className={styles.label} textAnchor="middle">To Us</text>
            <text x="440" y="46" className={styles.label} textAnchor="end">New Adventures </text>
            <circle r="8" className={styles.bus}>
              <animateMotion dur="6s" repeatCount="indefinite">
                <mpath href="#route" />
              </animateMotion>
            </circle>
          </svg>
          <p className={styles.mapCaption}>Your next great story can begin with a trip or experience.</p>
        </div>
      </div>
    </section>
  );
}