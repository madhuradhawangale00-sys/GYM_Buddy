// Central API base URL configuration (strip any trailing slashes to avoid //api/... requests)
export const API_BASE_URL = (process.env.REACT_APP_API_URL || '').replace(/\/+$/, '');
