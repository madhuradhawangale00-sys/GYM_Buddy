import { createContext, useReducer } from "react";

export const AuthContext = createContext();

export const authReducer = (state, action) => {
    switch(action.type){
        case 'LOGIN':
            return { user: action.payload };
        case 'LOGOUT':
            return { user: null };
        default:
            return state;
    }
};

const isTokenExpired = (token) => {
    if (!token || typeof token !== 'string') return true;
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    try {
        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(atob(base64));
        if (payload.exp && payload.exp * 1000 <= Date.now()) {
            return true;
        }
        return false;
    } catch {
        return true;
    }
};

const loadStoredUser = () => {
    try {
        const raw = localStorage.getItem('user');
        if (!raw) return { user: null };
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.token || isTokenExpired(parsed.token)) {
            localStorage.removeItem('user');
            return { user: null };
        }
        return { user: parsed };
    } catch {
        localStorage.removeItem('user');
        return { user: null };
    }
};

export const AuthContextProvider = ({ children }) => {
    const [state, dispatch] = useReducer(authReducer, undefined, loadStoredUser);

    return (
        <AuthContext.Provider value={{ ...state, dispatch }}>
            {children}
        </AuthContext.Provider>
    );
};