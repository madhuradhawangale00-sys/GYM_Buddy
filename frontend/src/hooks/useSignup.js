import { useState } from "react";
import { useAuthContext } from './useAuthContext'
import { API_BASE_URL } from '../config'
import { parseJsonResponse } from '../utils/api'

export const useSignup = () => {
    const [error, setError] = useState(null);
    const [isLoading, setisLoading] = useState(false);
    const {dispatch} = useAuthContext()

    const signup = async (email, password) => {
        setisLoading(true)
        setError(null)

        try {
            const response = await fetch(`${API_BASE_URL}/api/user/signup`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({email: email.trim(), password})
            })

            const json = await parseJsonResponse(response);

            if(!response.ok){
                setError(json.error || 'Signup failed. Please try again.')
                return
            }

            //save the user to browsers local storage
            localStorage.setItem('user', JSON.stringify(json))

            // update global auth context
            dispatch({type: 'LOGIN', payload: json})
        } catch (err) {
            setError(err.message || 'Unable to connect to server. Please try again.')
        } finally {
            setisLoading(false)
        }
    }
    return {signup, isLoading, error}
}