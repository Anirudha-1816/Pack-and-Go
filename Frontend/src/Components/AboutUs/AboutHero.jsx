import styles from "./Aboutus.module.css";

import { Link } from "react-router-dom";


const AboutHero = () => {
    
const heroCards = [
  {
    title: "Guides and hosts who know the plan",
    text: "Each curated trip has a guide, and event listings show who is hosting.",
    style: styles.heroWhite,
  },
  {
    title: "Clear before you commit",
    text: "Trip pickup details and experience locations and timings are shown before booking.",
    style: styles.heroGreen,
  },
  {
    title: "Transparent participation prices",
    text: "Review the available price, capacity, and booking terms before you pay.",
    style: styles.heroOrange,
  },
];

  return (
    <>
    <main className={styles.page}>

          <section className={styles.hero}>
            <div className={styles.heroText}>
              <h1>Shared journeys, made simple.</h1>
              <p>
                Pack&amp;Go helps you discover trips, local experiences, events, and
                activities. Review the plan, see the details, and book the experience
                that fits your journey.
              </p>
              <Link to="/know-us" className={styles.btn}>
                Know More
              </Link>
            </div>
    
            <div className={styles.heroCards}>
              {heroCards.map((card) => (
                  <div key={card.title} className={`${styles.heroCard} ${card.style}`}>
                  <h2>{card.title}</h2>
                  <p>{card.text}</p>
                </div>
              ))}
            </div>
          </section>
              </main>
                    </>
  )
}

export default AboutHero