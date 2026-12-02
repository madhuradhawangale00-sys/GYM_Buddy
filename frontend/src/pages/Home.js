import React, { useEffect, useState } from 'react'

//component
import WorkoutDetails from '../components/WorkoutDetails';
import WorkoutForm from '../components/WorkoutForm';
import { useWorkoutsContext } from '../hooks/useWorkoutsContext';
import { useAuthContext } from '../hooks/useAuthContext'
import { useLogout } from '../hooks/useLogout'
import { API_BASE_URL } from '../config'
import { parseJsonResponse } from '../utils/api'

const Home = () => {
  const {workouts, dispatch} = useWorkoutsContext()
  const {user} = useAuthContext()
  const {logout} = useLogout()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(()=>{
     let isMounted = true;
     const fetchworkouts = async ()=> {
       setLoading(true)
       setError(null)
       try {
         const response = await fetch(`${API_BASE_URL}/api/workouts`,{
          headers: {
            'Authorization':`Bearer ${user.token}`
          }
         })

         if (response.status === 401) {
           logout()
           return
         }

         const json = await parseJsonResponse(response)

         if(!isMounted) return

         if(response.ok){
          dispatch({type:'SET_WORKOUTS', payload:json})
         } else {
          setError(json.error || 'Failed to load workouts.')
         }
       } catch (err) {
         if (isMounted) {
           setError(err.message || 'Unable to connect to the server.')
         }
       } finally {
         if (isMounted) {
           setLoading(false)
         }
       }
     }
     if(user){
      fetchworkouts()
     } else {
      setLoading(false)
     }
     return () => { isMounted = false }
  },[dispatch, user, logout])

  return (
    <div>
      <div className='home'>
        <div className='workouts'>
          {loading && <p className='status-message'>Loading workouts...</p>}
          {error && <div className='error'>{error}</div>}
          {!loading && !error && workouts && workouts.length === 0 && (
            <p className='status-message'>No workouts logged yet. Add your first workout on the right!</p>
          )}
          {
            workouts && workouts.map((workout)=>(
              <WorkoutDetails key={workout._id} workout={workout}/>
           ))
          }
        </div>
        <WorkoutForm/>
      </div>
    </div>
  )
}

export default Home
