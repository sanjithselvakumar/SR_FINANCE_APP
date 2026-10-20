import axios from 'axios';
import * as SecureStore from '@/utils/storage';
import { Platform } from 'react-native';
import {
  isInfinityFreeUrl,
  getInfinityFreeCookie,
  BROWSER_USER_AGENT,
} from '@/utils/infinityfree';

const getBaseUrl = () => {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl) {
    if (__DEV__ && Platform.OS === 'android' && (envUrl.includes('localhost') || envUrl.includes('127.0.0.1'))) {
      return envUrl.replace('localhost', '10.0.2.2').replace('127.0.0.1', '10.0.2.2');
    }
    return envUrl;
  }
  // Production default: Live InfinityFree Backend
  return 'https://srfinance.infinityfree.io/backend/api/v1';
};

export const API_BASE_URL = getBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 30000,
  withCredentials: true,
});

const getEndpoint = (name: string) => {
  const cleanName = name.replace(/^\//, '');
  if (API_BASE_URL.endsWith('/api/v1') || API_BASE_URL.endsWith('/api/v1/')) {
    return `/${cleanName}`;
  }
  return `/api/v1/${cleanName}`;
};

const postEndpoint = (name: string) => {
  const cleanName = name.replace(/^\//, '');
  if (API_BASE_URL.endsWith('/api/v1') || API_BASE_URL.endsWith('/api/v1/')) {
    return `/${cleanName}`;
  }
  return `/api/v1/${cleanName}`;
};

// Request Interceptor
api.interceptors.request.use(
  async (config) => {
    // 1. Session token
    try {
      const sessionId = await SecureStore.getItemAsync('sr_finance_session_id');
      if (sessionId) {
        config.headers['X-Session-ID'] = sessionId;
        config.headers['Authorization'] = `Bearer ${sessionId}`;
      }
    } catch (error) {
      console.error('Error reading session ID from SecureStore:', error);
    }

    // 2. InfinityFree security bypass (TestCookie & Browser User-Agent)
    const targetUrl = config.baseURL || API_BASE_URL;
    if (isInfinityFreeUrl(targetUrl)) {
      if (config.headers?.set) {
        config.headers.set('User-Agent', BROWSER_USER_AGENT);
      }
      config.headers['User-Agent'] = BROWSER_USER_AGENT;

      try {
        const cookie = await getInfinityFreeCookie(targetUrl);
        if (cookie) {
          if (config.headers?.set) {
            config.headers.set('Cookie', cookie);
          }
          config.headers['Cookie'] = cookie;
        }
      } catch (cookieErr) {
        console.warn('InfinityFree cookie resolution warning:', cookieErr);
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor
api.interceptors.response.use(
  async (response) => {
    // Detect HTML responses from hosting providers (e.g. InfinityFree security JS challenge)
    if (
      typeof response.data === 'string' &&
      (response.data.includes('aes.js') ||
        response.data.includes('__test') ||
        (response.data.trim().toLowerCase().startsWith('<!doctype html>') && !response.config.url?.endsWith('.html')))
    ) {
      const targetUrl = response.config.baseURL || API_BASE_URL;
      if (isInfinityFreeUrl(targetUrl) && !(response.config as any).__isRetried) {
        console.log('[InfinityFree] Challenge detected, resolving cookie and retrying request...');
        (response.config as any).__isRetried = true;
        const newCookie = await getInfinityFreeCookie(targetUrl, true);
        if (newCookie) {
          if (response.config.headers?.set) {
            response.config.headers.set('Cookie', newCookie);
            response.config.headers.set('User-Agent', BROWSER_USER_AGENT);
          }
          response.config.headers['Cookie'] = newCookie;
          response.config.headers['User-Agent'] = BROWSER_USER_AGENT;
          return api.request(response.config);
        }
      }

      const err = new Error('Hosting Firewall Error: Server returned HTML challenge.');
      (err as any).isFirewallBlocked = true;
      return Promise.reject(err);
    }
    return response;
  },
  async (error) => {
    // Auto-retry if InfinityFree returned challenge with error status code (e.g. 403 / 503)
    if (
      error.response &&
      typeof error.response.data === 'string' &&
      (error.response.data.includes('aes.js') || error.response.data.includes('__test'))
    ) {
      const targetUrl = error.config?.baseURL || API_BASE_URL;
      if (isInfinityFreeUrl(targetUrl) && !error.config?.__isRetried) {
        console.log('[InfinityFree] Challenge error status detected, retrying with new cookie...');
        error.config.__isRetried = true;
        const newCookie = await getInfinityFreeCookie(targetUrl, true);
        if (newCookie) {
          if (error.config.headers?.set) {
            error.config.headers.set('Cookie', newCookie);
            error.config.headers.set('User-Agent', BROWSER_USER_AGENT);
          }
          error.config.headers['Cookie'] = newCookie;
          error.config.headers['User-Agent'] = BROWSER_USER_AGENT;
          return api.request(error.config);
        }
      }
    }

    const status = error.response?.status;
    if (status === 401 && !error.config?.__isRetried) {
      // Clear session only if real auth failure
      const msg = error.response?.data?.message?.toLowerCase() || '';
      if (msg.includes('unauthorized') || msg.includes('session')) {
        await SecureStore.deleteItemAsync('sr_finance_session_id');
        await SecureStore.deleteItemAsync('sr_finance_user');
      }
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

export const updateProfileApi = async (profileData: any) => {
  const res = await api.post(postEndpoint('profile'), profileData);
  return res.data;
};

export const changePasswordApi = async (payload: any) => {
  const res = await api.post(postEndpoint('change_password'), payload);
  return res.data;
};

export default api;
