import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import {
  getCustomersApi,
  createCustomerApi,
  updateCustomerApi,
  deleteCustomerApi,
  getCollectionsApi,
  createCollectionApi,
  updateCollectionApi,
  deleteCollectionApi,
  getEmployeesApi,
  createEmployeeApi,
  updateEmployeeApi,
  getLoansApi,
  createLoanApi,
  getChangeRequestsApi,
  createChangeRequestApi,
  approveChangeRequestApi,
  rejectChangeRequestApi
} from '@/api/api';
import * as SecureStore from '@/utils/storage';
import { Alert } from 'react-native';

const FinanceContext = createContext<any>(null);

const DEFAULT_COMPANY_SETTINGS = {
  companyName: "SR FINANCE",
  receiptPrefix: "SRF-REC-",
  currency: "₹",
  defaultInterestRate: 10
};

export const FinanceProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();

  const [settings, setSettings] = useState(DEFAULT_COMPANY_SETTINGS);
  const [employees, setEmployees] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loans, setLoans] = useState<any[]>([]);
  const [collections, setCollections] = useState<any[]>([]);
  const [changeRequests, setChangeRequests] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeDivisionFilter, setActiveDivisionFilter] = useState("ALL");

  useEffect(() => {
    const loadSettings = async () => {
      const saved = await SecureStore.getItemAsync("sr_finance_settings");
      if (saved) {
        setSettings(JSON.parse(saved));
      }
    };
    loadSettings();
  }, []);

  useEffect(() => {
    SecureStore.setItemAsync("sr_finance_settings", JSON.stringify(settings));
  }, [settings]);

  const refreshAllData = async () => {
    setIsLoading(true);
    try {
      const isAdminUser = user?.role === "ADMIN";
      const [custRes, collRes, empRes, loanRes, reqRes] = await Promise.allSettled([
        getCustomersApi(),
        getCollectionsApi(),
        isAdminUser ? getEmployeesApi() : Promise.resolve({ success: true, data: [] }),
        getLoansApi(),
        getChangeRequestsApi()
      ]);

      if (custRes.status === "fulfilled" && custRes.value?.success && Array.isArray(custRes.value.data)) {
        const formattedCusts = custRes.value.data.map((c: any) => ({
          ...c,
          id: c.customerId || `CUST-${c.id}`,
          rawId: c.id,
          customerId: c.customerId,
          phone: c.phone || c.mobile || "",
          mobile: c.phone || c.mobile || "",
          division: c.divisionId ? `DIV${c.divisionId}` : (c.divisionName || "DIV1"),
          assignedDivision: c.divisionId ? `DIV${c.divisionId}` : "DIV1",
          assignedEmployeeId: c.assignedEmployeeId,
          assignedEmployeeName: c.assignedEmployeeName || ""
        }));
        setCustomers(formattedCusts);
      }

      if (collRes.status === "fulfilled" && collRes.value?.success && Array.isArray(collRes.value.data)) {
        const formattedColls = collRes.value.data.map((col: any) => ({
          ...col,
          id: col.collectionId || `COL-${col.id}`,
          rawId: col.id,
          division: col.divisionId ? `DIV${col.divisionId}` : "DIV1"
        }));
        setCollections(formattedColls);
      }

      if (empRes.status === "fulfilled" && empRes.value?.success && Array.isArray(empRes.value.data)) {
        const formattedEmps = empRes.value.data.map((e: any) => ({
          ...e,
          id: e.employeeId || `EMP${e.id}`,
          rawId: e.id,
          role: (e.role || "").toUpperCase(),
          division: e.divisionId ? `DIV${e.divisionId}` : "DIV1"
        }));
        setEmployees(formattedEmps);
      }

      if (loanRes.status === "fulfilled" && loanRes.value?.success && Array.isArray(loanRes.value.data)) {
        const formattedLoans = loanRes.value.data.map((l: any) => ({
          ...l,
          id: l.loanNumber || `LN-${l.id}`,
          rawId: l.id,
          division: l.divisionId ? `DIV${l.divisionId}` : "DIV1"
        }));
        setLoans(formattedLoans);
      }

      if (reqRes.status === "fulfilled" && reqRes.value?.success && Array.isArray(reqRes.value.data)) {
        const formattedReqs = reqRes.value.data.map((r: any) => ({
          ...r,
          id: `CR-${r.id}`,
          rawId: r.id
        }));
        setChangeRequests(formattedReqs);
      }
    } catch (err) {
      console.warn("Backend API dynamic load error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      refreshAllData();
    } else {
      setCustomers([]);
      setCollections([]);
      setEmployees([]);
      setLoans([]);
      setChangeRequests([]);
    }
  }, [user]);

  // Actions implementations adapted for RN context if needed
  // ... We will rely mainly on direct API calls in screens for mutations, 
  // then call refreshAllData(), but having them here matches the web app.

  return (
    <FinanceContext.Provider
      value={{
        settings,
        setSettings,
        isLoading,
        refreshAllData,
        employees,
        customers,
        loans,
        collections,
        changeRequests,
        activeDivisionFilter,
        setActiveDivisionFilter
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => useContext(FinanceContext);
