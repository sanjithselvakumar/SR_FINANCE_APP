import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL;

if (!API_BASE_URL) {
  console.warn("EXPO_PUBLIC_API_URL is not set in .env");
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 10000,
  withCredentials: true,
});

const getEndpoint = (name: string) => {
  // Mobile app will hit the same backend as the frontend production mode (or similar).
  // Depending on how backend is set up for mobile, we will use the /get/name.php format.
  // Wait, let's just use the direct .php paths since router maps to them or we can just send it to the router.
  // The frontend uses `/${name}` which proxies to `http://127.0.0.1/SR_FINANCE_WEB_BE/${name}`.
  // But wait, in development the frontend uses vite proxy. 
  // For mobile, we are hitting the backend directly.
  // Let's use the exact path that the router expects: `api/v1/${name}` or `/${name}`? 
  // Let's look at router.php again. It strips `/api/v1/` and maps to `api/get/name.php`.
  // So sending requests to `${API_BASE_URL}/api/v1/${name}` should work.
  return `/api/v1/${name}`;
};

const postEndpoint = (name: string) => {
  return `/api/v1/${name}`;
};

// Request Interceptor
api.interceptors.request.use(
  async (config) => {
    try {
      const sessionId = await SecureStore.getItemAsync('sr_finance_session_id');
      if (sessionId) {
        config.headers['X-Session-ID'] = sessionId;
        config.headers['Authorization'] = `Bearer ${sessionId}`;
      }
    } catch (error) {
      console.error('Error reading session ID from SecureStore:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    if (status === 401) {
      // Clear session
      await SecureStore.deleteItemAsync('sr_finance_session_id');
      await SecureStore.deleteItemAsync('sr_finance_user');
      // The AuthContext will need to be notified, or we use a global event emitter.
      // For now we just reject the promise.
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const loginApi = async (identifier: string, password: string) => {
  const res = await api.post(postEndpoint('login'), { identifier, password });
  if (res.data?.success && res.data?.data?.sessionId) {
    const sessId = res.data.data.sessionId;
    await SecureStore.setItemAsync('sr_finance_session_id', sessId);
    await SecureStore.setItemAsync('sr_finance_user', JSON.stringify(res.data.data.user || {}));
  }
  return res.data;
};

export const logoutApi = async () => {
  try {
    await api.post(postEndpoint('logout'));
  } catch (err) {
    // Ignore error on logout
  } finally {
    await SecureStore.deleteItemAsync('sr_finance_session_id');
    await SecureStore.deleteItemAsync('sr_finance_user');
  }
};

export default api;
