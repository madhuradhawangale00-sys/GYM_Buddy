import { useState } from "react";
import { useAuthContext } from './useAuthContext'
import { API_BASE_URL } from '../config'
import { parseJsonResponse } from '../utils/api'

export const useLogin = () => {
    const [error, setError] = useState(null);
    const [isLoading, setisLoading] = useState(false);
    const {dispatch} = useAuthContext()

    const login = async (email, password) => {
        setisLoading(true)
        setError(null)

        try {
            const response = await fetch(`${API_BASE_URL}/api/user/login`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({email: email.trim(), password})
            })

            const json = await parseJsonResponse(response);

            if(!response.ok){
                setError(json.error || 'Login failed. Please try again.')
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
    return {login, isLoading, error}
}