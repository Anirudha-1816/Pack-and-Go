import { useEffect, useState } from 'react';
import styles from '../AdminDashboard.module.css'
import { getAllTrips } from '../../../api/trips/tripsApi';



const UpComingTrips = () => {

    const [trips, setTrips] = useState([])

    useEffect(() => {
  const fetchTrips = async () => {
    try {
      const  data  = await getAllTrips();
      setTrips(data);
    } catch (err) {
      console.log(err.message);
    }
  };

  fetchTrips();
}, []);
    
 
    
  return (
    <>
            <section className={styles.trips}>
          <div className={styles.tripsHead}>
            <h2>Upcoming trips </h2>
          </div>
          <ul className={styles.list}>
            {trips.map((t) => {
              return (
                <li key={t.to} className={styles.trip}>
                  <div className={styles.date}><img className='rounded h-full w-full' src={t.banner.url} alt="" /></div>
                  <div className={styles.tripInfo}>
                    <h3>{t.from}</h3>
                    <p>{t.duration}/{t.seats} seats</p>
                  </div>
                </li>
              );
            })}
          </ul>
      
        </section>
    </>
  )
}



export default UpComingTrips
