import { Link } from "react-router-dom";
import styles from "./Aboutus.module.css";
import Navbar from "../Navbar/Navbar";
import AboutHero from "./AboutHero";

// ---------- Content (edit the text here, not in the JSX) ----------

const reasons = [
  {
    title: "Guides and hosts with local knowledge",
    text: "Curated trips include guides, while events and activities show the host responsible for the experience.",
  },
  {
    title: "The essential details up front",
    text: "Review routes, inclusions, timing, location, capacity, pricing, and terms before you commit.",
  },
  {
    title: "Clear pricing",
    text: "See the price and available booking options clearly before completing payment.",
  },
  {
    title: "Options for different journeys",
    text: "Choose between different trip styles and find local experiences suited to your interests.",
  },
  {
    title: "Terms in plain sight",
    text: "Read the trip or experience terms before you pay, not after.",
  },
  {
    title: "Book and manage in one place",
    text: "Reserve your place, complete available online payments, and keep booking details together.",
  },
];

const values = [
  {
    title: "No surprises",
    text: "Timing, locations, inclusions, and booking terms should be clear before participation.",
  },
  {
    title: "Community first",
    text: "Good journeys come from travelers, guides, hosts, and operators who look after each other.",
  },
  {
    title: "Join in minutes",
    text: "Discover an opportunity, review the details, and book or participate with less friction.",
  },
];

// Replace these only when verified platform totals are available.
const numbers = [
  { value: "40", label: "trips completed" },
  { value: "89+", label: "travelers on the road" },
  { value: "45+", label: "destinations covered" },
];

// Add real names, roles and photos here
const team = [
  { name: "Ashish Jangid", role: "Travel Experience Planner. Passionate about making every journey memorable, enjoyable, and hassle-free.", about: "(Your guide)", color: "#c49a55" },
  { name: "Harsh Sharma", role: "Trip Planning & Operations. Focuses on creating smooth travel experiences and making group adventures easier to manage.", about: "(Your trip planner)", color: "#2f6b8a" },
  { name: "Raj Singh", role: "Founder & Full-Stack Developer. Building Pack&Go to make discovering destinations, planning trips, and booking adventures easier for everyone.", about: "(Founder)", color: "#142b3b" },
];

// ---------- Page ----------

function AboutUs() {
  return (
    <>
    <Navbar/>
    <main className={styles.page}>
      {/* 1. Hero */}

      <AboutHero/>


      {/* 2. Our story */}
      <section className={styles.story}>
        <div className={styles.inner}>
          <h2 className={styles.sectionTitle}>How we began</h2>
          <div className={styles.storyText}>
            <p>
              Planning a trip with a group usually starts the same way: a long
              chat, a few half-made plans, and one person left to chase everyone
              for money. We thought there had to be a simpler way to travel
              together.
            </p>
            <p>
              So we built Pack&amp;Go: one place where each trip is already
              planned. You see the route, what is included and where the bus
              leaves from. You choose your seat, pay online, and meet your guide
              at the pickup point.
            </p>
            <p>
              Today, Pack&amp;Go brings that simplicity to a wider range of travel
              opportunities: planned trips, local experiences, events, and activities.
              We aim to help people discover places, meet hosts and operators, and take
              part in experiences with clear information before they join.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Why travel with us */}
      <section className={styles.section}>
        <div className={styles.inner}>
          <h2 className={styles.sectionTitle}>What Pack&Go offers</h2>
          <div className={styles.cards}>
            {reasons.map((item) => (
              <div key={item.title} className={styles.card}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Values */}
      <section className={styles.values}>
        <div className={styles.inner}>
          <h2 className={styles.sectionTitle}>What we stand for</h2>
          <div className={styles.cards}>
            {values.map((item) => (
              <div key={item.title} className={styles.card}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      
      {/* 6. Team */}
      <section className={styles.section}>
        <div className={styles.inner}>
          <h2 className={styles.sectionTitle}>The people behind the platform</h2>
          
          <div className={styles.team}>
            {team.map((person, index) => (
              <div key={index} className={styles.person}>
                <img src="/admin.jpeg" alt={person.name} />
                <h3>{person.name}</h3>
                <p>
                  {person.role}. {person.about}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Numbers */}   
      <section className={styles.numbers}>
        <div className={`${styles.inner} ${styles.numbersRow}`}>
          {numbers.map((item) => (
            <div key={item.label}
            >
              <strong>{item.value}</strong>
              <p>{item.label}</p>
            </div>
          ))}
        </div>
      </section>


      {/* 7. Call to action */}
      <section className={styles.cta}>
        <div className={styles.inner}>
          <h2>Ready for your next journey?</h2>
          <p>
            Discover upcoming trips and experiences, or contact the team if you need
            help choosing or managing a booking.
          </p>
          <Link to="/package" className={styles.btn}>
            Explore trips & experiences
          </Link>
        </div>
      </section>
    </main>
          </>
  );
}

export default AboutUs;
