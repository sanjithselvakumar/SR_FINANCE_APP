import axios from 'axios';
import * as SecureStore from '@/utils/storage';
import { Platform } from 'react-native';

const getBaseUrl = () => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const host = window.location.hostname || 'localhost';
    return `http://${host}/SR_FINANCE_WEB_BE`;
  }
  return process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.7/SR_FINANCE_WEB_BE';
};

export const API_BASE_URL = getBaseUrl();

if (!API_BASE_URL) {
  console.warn("EXPO_PUBLIC_API_URL is not set in .env");
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'Bypass-Tunnel-Reminder': 'true', // Added to bypass localtunnel warning page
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

export const getProfileApi = async () => {
  const res = await api.get(getEndpoint('profile'));
  return res.data;
};

export const getCustomersApi = async (params = {}) => {
  const res = await api.get(getEndpoint('customers'), { params });
  return res.data;
};

export const createCustomerApi = async (customerData: any) => {
  const res = await api.post(postEndpoint('customers'), customerData);
  return res.data;
};

export const updateCustomerApi = async (customerData: any) => {
  const res = await api.post(postEndpoint('customers'), { action: 'update', ...customerData });
  return res.data;
};

export const deleteCustomerApi = async (id: any, customerId: any) => {
  const res = await api.post(postEndpoint('customers'), { action: 'deactivate', id, customerId });
  return res.data;
};

export const getCollectionsApi = async (params = {}) => {
  const res = await api.get(getEndpoint('collections'), { params });
  return res.data;
};

export const createCollectionApi = async (collectionData: any) => {
  const res = await api.post(postEndpoint('collections'), collectionData);
  return res.data;
};

export const updateCollectionApi = async (collectionData: any) => {
  const res = await api.post(postEndpoint('collections'), { action: 'update', ...collectionData });
  return res.data;
};

export const deleteCollectionApi = async (id: any, collectionId: any) => {
  const res = await api.post(postEndpoint('collections'), { action: 'delete', id, collectionId });
  return res.data;
};

export const getEmployeesApi = async (params = {}) => {
  const res = await api.get(getEndpoint('employees'), { params });
  return res.data;
};

export const createEmployeeApi = async (employeeData: any) => {
  const res = await api.post(postEndpoint('employees'), employeeData);
  return res.data;
};

export const updateEmployeeApi = async (employeeData: any) => {
  const res = await api.post(postEndpoint('employees'), { action: 'update', ...employeeData });
  return res.data;
};

export const deleteEmployeeApi = async (id: any, employeeId: any) => {
  const res = await api.post(postEndpoint('employees'), { action: 'delete', id, employeeId });
  return res.data;
};

export const toggleEmployeeStatusApi = async (id: any, employeeId: any) => {
  const res = await api.post(postEndpoint('employees'), { action: 'toggle_status', id, employeeId });
  return res.data;
};

export const getLoansApi = async (params = {}) => {
  const res = await api.get(getEndpoint('loans'), { params });
  return res.data;
};

export const createLoanApi = async (loanData: any) => {
  const res = await api.post(postEndpoint('loans'), loanData);
  return res.data;
};

export const getChangeRequestsApi = async (params = {}) => {
  const res = await api.get(getEndpoint('change_requests'), { params });
  return res.data;
};

export const createChangeRequestApi = async (requestData: any) => {
  const res = await api.post(postEndpoint('change_requests'), requestData);
  return res.data;
};

export const approveChangeRequestApi = async (requestId: any) => {
  const res = await api.post(postEndpoint('approve_request'), { requestId });
  return res.data;
};

export const rejectChangeRequestApi = async (requestId: any) => {
  const res = await api.post(postEndpoint('reject_request'), { requestId });
  return res.data;
};

export const getDashboardApi = async (params = {}) => {
  const res = await api.get(getEndpoint('dashboard'), { params });
  return res.data;
};

export default api;
