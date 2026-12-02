import React, { useState } from 'react'
import { useWorkoutsContext } from '../hooks/useWorkoutsContext'
import { useAuthContext } from '../hooks/useAuthContext'
import { useLogout } from '../hooks/useLogout'
import { API_BASE_URL } from '../config'
import { parseJsonResponse } from '../utils/api'

//Date fns
import formatDistanceToNow from 'date-fns/formatDistanceToNow'

const WorkoutDetails = ({workout}) => {

  const {dispatch} = useWorkoutsContext();
  const {user} = useAuthContext()
  const {logout} = useLogout()
  const [isDeleting, setIsDeleting] = useState(false)

  const handleClick = async()=>{

    if(!user || isDeleting){
      return
    }

    setIsDeleting(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/workouts/` + workout._id,{
        method: 'DELETE',
        headers: {
            'Authorization':`Bearer ${user.token}`
        }
      })

      if (response.status === 401) {
        logout()
        return
      }

      const json = await parseJsonResponse(response)

      if(response.ok){
        dispatch({type:'DELETE_WORKOUT', payload: json})
      }
    } catch (err) {
      console.error('Failed to delete workout:', err)
    } finally {
      setIsDeleting(false)
    }
  }

  const createdDate = workout.createdAt ? new Date(workout.createdAt) : null
  const formattedDate =
    createdDate && !Number.isNaN(createdDate.getTime())
      ? formatDistanceToNow(createdDate, {addSuffix:true})
      : ''

  return (
    <div className='workout-details'>
        <h4>{workout.title}</h4>
        <p><strong>Load (in kgs): </strong>{workout.load}</p>
        <p><strong>Reps: </strong>{workout.reps}</p>
        {formattedDate && <p>{formattedDate}</p>}
        <span
          className='material-symbols-outlined'
          onClick={handleClick}
          role='button'
          tabIndex={0}
          aria-label='Delete workout'
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') handleClick()
          }}
        >
          delete
        </span>
    </div>
  )
}

export default WorkoutDetails
