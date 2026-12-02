import React, { useState } from 'react'
import { useWorkoutsContext } from '../hooks/useWorkoutsContext'
import { useAuthContext } from '../hooks/useAuthContext'
import { useLogout } from '../hooks/useLogout'
import { API_BASE_URL } from '../config'
import { parseJsonResponse } from '../utils/api'

const WorkoutForm = () => {
    
    const { dispatch } = useWorkoutsContext()
    const {user} = useAuthContext()
    const {logout} = useLogout()
    const [title, setTitle] = useState('')
    const [load, setLoad] = useState('')
    const [reps, setReps] = useState('')
    const [error, setError] = useState(null)
    const [emptyFields, setEmptyFields] = useState([])
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleSubmit = async (e) => {

        e.preventDefault()

        if(!user){
            setError('User must be logged in')
            return
        }

        setIsSubmitting(true)
        setError(null)

        const workout = { title: title.trim(), load, reps }

        try {
            const response = await fetch(`${API_BASE_URL}/api/workouts`, {
                method: 'POST',
                body: JSON.stringify(workout),
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization':`Bearer ${user.token}`

                }
            })

            if (response.status === 401) {
                logout()
                return
            }

            const json = await parseJsonResponse(response)

            if (!response.ok) {
                setError(json.error || 'Failed to add workout.')
                setEmptyFields(json.emptyFields || [])
                return
            }

            setError(null)
            setTitle('')
            setLoad('')
            setReps('')
            setEmptyFields([])

            dispatch({
                type: 'CREATE_WORKOUT',
                payload: json
            })
        } catch (err) {
            setError(err.message || 'Unable to connect to the server.')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <form className='create' onSubmit={handleSubmit}>

            <h3>Add a new Workout</h3>

            <label>Exercise Title:</label>

            <input
                type='text'
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={emptyFields.includes('title') ? 'error':''}
            />

            <label>Load (in Kg's):</label>

            <input
                type='number'
                min='0'
                step='any'
                value={load}
                onChange={(e) => setLoad(e.target.value)}
                className={emptyFields.includes('load') ? 'error':''}
            />

            <label>Reps:</label>

            <input
                type='number'
                min='1'
                value={reps}
                onChange={(e) => setReps(e.target.value)}
                className={emptyFields.includes('reps') ? 'error':''}
            />

            <button disabled={isSubmitting}>
                {isSubmitting ? 'Adding...' : 'Add Workout'}
            </button>

            {error && <div className='error'>{error}</div>}

        </form>
    )
}

export default WorkoutForm