import { useQuery } from '@tanstack/react-query';
import styles from '../AdminDashboard.module.css'
import { getAllTrips } from '../../../api/trips/tripsApi';
import { queryKeys } from '../../../config/queryKeys';



const UpComingTrips = () => {

  const { data: trips = [], isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.trips.list,
    queryFn: getAllTrips,
  });
    
 
    
  return (
    <>
            <section className={styles.trips}>
          <div className={styles.tripsHead}>
            <h2>Upcoming trips & experiences</h2>
          </div>
          {isLoading && <p>Loading upcoming trips...</p>}
          {isError && (
            <button type="button" onClick={() => refetch()}>
              Try again
            </button>
          )}
          {!isLoading && !isError && trips.length === 0 && <p>No upcoming trips.</p>}
          {!isLoading && !isError && trips.length > 0 && (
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
          )}
      
        </section>
    </>
  )
}



export default UpComingTrips
