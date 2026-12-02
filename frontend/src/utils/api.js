// Safely parse JSON API responses and surface clear errors when a proxy/host returns HTML or empty body
export const parseJsonResponse = async (response) => {
  const text = await response.text();
  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch (err) {
    if (!response.ok) {
      return {
        error: `Server returned status ${response.status}. If deployed, verify the backend is awake and REACT_APP_API_URL is set correctly.`,
      };
    }
    throw new Error('Server returned an unexpected non-JSON response. Check REACT_APP_API_URL configuration.');
  }
};
