import React, { useState, useMemo, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  TextInput, 
  ActivityIndicator, 
  Platform, 
  Modal, 
  Alert, 
  ScrollView,
  Image
} from 'react-native';
import { useFinance } from '@/context/FinanceContext';
import { useAuth } from '@/context/AuthContext';
import { FontAwesome5, MaterialIcons, Feather } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { 
  getCustomersApi,
  updateCustomerApi, 
  createCustomerApi, 
  deleteCustomerApi, 
  createLoanApi,
  createChangeRequestApi 
} from '@/api/api';
import { Dropdown } from '@/components/Dropdown';

const formatCurrency = (amount: number) => '₹' + Number(amount || 0).toLocaleString('en-IN');

const formatDate = (dateStr?: string) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    }
  } catch (e) {}
  return dateStr;
};

export default function CustomersScreen() {
  const { user } = useAuth();
  const { customers, loans, employees, collections, refreshAllData } = useFinance();
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const params = useLocalSearchParams<{ division?: string }>();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (params.division) {
      if (params.division === 'All') {
        setSelectedDivision(null);
      } else {
        setSelectedDivision(params.division);
      }
    }
  }, [params.division]);

  // Modals
  const [selectedDetailCustomer, setSelectedDetailCustomer] = useState<any>(null);
  const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);
  const [detailTab, setDetailTab] = useState<'overview' | 'loans' | 'collections'>('overview');
  const [fetchedCustomerCollections, setFetchedCustomerCollections] = useState<any[] | null>(null);
  const [isLoadingCustomerDetails, setIsLoadingCustomerDetails] = useState(false);

  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [isSanctionLoanModalVisible, setIsSanctionLoanModalVisible] = useState(false);
  const [isChangeRequestModalVisible, setIsChangeRequestModalVisible] = useState(false);

  // Add Customer Form State
  const [addCustomerId, setAddCustomerId] = useState('');
  const [addName, setAddName] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addAltPhone, setAddAltPhone] = useState('');
  const [addAddress, setAddAddress] = useState('');
  const [addOccupation, setAddOccupation] = useState('');
  const [addAadhaar, setAddAadhaar] = useState('');
  const [addDivision, setAddDivision] = useState('DIV1');
  const [addAssignedEmployeeId, setAddAssignedEmployeeId] = useState('');
  const [addLoanAmount, setAddLoanAmount] = useState('10000');
  const [addInterestRate, setAddInterestRate] = useState('10');
  const [addTotalDays, setAddTotalDays] = useState('100');

  // Edit Customer Form State
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [editCustomerId, setEditCustomerId] = useState('');
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAltPhone, setEditAltPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editOccupation, setEditOccupation] = useState('');
  const [editAadhaar, setEditAadhaar] = useState('');
  const [editDivision, setEditDivision] = useState('DIV1');
  const [editAssignedEmployeeId, setEditAssignedEmployeeId] = useState('');
  const [editStatus, setEditStatus] = useState<'Active' | 'Inactive'>('Active');

  // Sanction Additional Loan Form State
  const [sanctionCust, setSanctionCust] = useState<any>(null);
  const [sanctionAmount, setSanctionAmount] = useState('10000');
  const [sanctionRate, setSanctionRate] = useState('10');
  const [sanctionDays, setSanctionDays] = useState('100');
  const [sanctionDate, setSanctionDate] = useState(new Date().toISOString().split('T')[0]);

  // Employee Change Request Form State
  const [changeReqCust, setChangeReqCust] = useState<any>(null);
  const [changeField, setChangeField] = useState('phone');
  const [changeNewValue, setChangeNewValue] = useState('');
  const [changeReason, setChangeReason] = useState('');

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshAllData();
    setIsRefreshing(false);
  };

  // Helper: Fetch all loans belonging to a customer
  const getCustomerLoansList = (cust: any) => {
    if (!loans || !cust) return [];
    const custId = String(cust.id ?? '');
    const custRawId = String(cust.rawId ?? '');
    const custCode = String(cust.customerId ?? '');

    return loans.filter((l: any) => {
      const lCustId = String(l.customerId ?? '');
      const lCustCode = String(l.customerCode ?? '');
      return (
        (custId && (lCustId === custId || lCustCode === custId)) ||
        (custRawId && (lCustId === custRawId || lCustCode === custRawId)) ||
        (custCode && (lCustId === custCode || lCustCode === custCode))
      );
    });
  };

  // Helper: Generate next lettered loan ID preview (123-A, 123-B, 123-C...)
  const getNextLoanNumberForCustomer = (cust: any, custLoans: any[]) => {
    const custCode = String(cust?.customerId || cust?.id || '').replace(/\D/g, '');
    if (!custCode) return '';
    const usedSuffixes = new Set<string>();
    const pattern = new RegExp(`^${custCode}-([A-Z]+)$`, 'i');
    custLoans.forEach((l) => {
      const num = l.loanNumber || l.id || '';
      const m = String(num).match(pattern);
      if (m) usedSuffixes.add(m[1].toUpperCase());
    });

    const getSuffix = (index: number) => {
      let suffix = '';
      while (index >= 0) {
        suffix = String.fromCharCode(65 + (index % 26)) + suffix;
        index = Math.floor(index / 26) - 1;
      }
      return suffix;
    };

    let idx = 0;
    while (true) {
      const suffix = getSuffix(idx);
      if (!usedSuffixes.has(suffix)) {
        return `${custCode}-${suffix}`;
      }
      idx++;
    }
  };

  // Upfront loan calculation helper
  const calculateLoanMetrics = (amountStr: string, rateStr: string, daysStr: string = '100') => {
    const loanAmount = Number(amountStr) || 0;
    const rate = Number(rateStr) || 10;
    const days = Number(daysStr) || 100;
    const upfrontInterest = (loanAmount * rate) / 100;
    const disbursedAmount = Math.max(0, loanAmount - upfrontInterest);
    const totalPayable = loanAmount;
    const dailyInstallment = days > 0 ? Math.ceil(totalPayable / days) : 0;
    return {
      loanAmount,
      rate,
      days,
      upfrontInterest,
      disbursedAmount,
      totalPayable,
      dailyInstallment
    };
  };

  // Next recommended Customer ID
  const nextCustomerIdPreview = useMemo(() => {
    let maxId = 0;
    (customers || []).forEach((c: any) => {
      const raw = String(c.customerId ?? c.id ?? '').replace(/\D/g, '');
      const num = parseInt(raw, 10);
      if (!isNaN(num) && num > maxId) {
        maxId = num;
      }
    });
    return String(maxId > 0 ? maxId + 1 : (customers?.length ? customers.length + 1 : 1));
  }, [customers]);

  // Customer outstanding balance
  const getCustomerOutstanding = (cust: any) => {
    const cLoans = getCustomerLoansList(cust);
    if (cLoans.length === 0) return 0;
    return cLoans
      .filter((l: any) => (l.status === 'Active' || l.status === 'Overdue') && Number(l.remainingBalance ?? l.totalPayable ?? 0) > 0)
      .reduce((sum: number, l: any) => sum + Number(l.remainingBalance ?? l.totalPayable ?? 0), 0);
  };

  // Agent name lookup helper
  const getAgentName = (item: any) => {
    if (item.assignedEmployeeName) return item.assignedEmployeeName;
    if (item.agentName) return item.agentName;
    if (item.assignedEmployeeId) {
      const emp = (employees || []).find((e: any) => String(e.id) === String(item.assignedEmployeeId) || String(e.employeeId) === String(item.assignedEmployeeId));
      if (emp?.name) return emp.name;
    }
    const div = item.division || item.assignedDivision;
    if (div === 'DIV2' || div === 'Division 2') return 'Subramani';
    return 'Kavi';
  };

  // Loan Info summary helper
  const getLoanInfo = (cust: any) => {
    const custLoans = getCustomerLoansList(cust);
    if (!custLoans || custLoans.length === 0) {
      const lAmount = Number(cust.loanAmount || cust.totalPayable || 0);
      const bal = Number(cust.remainingBalance ?? cust.balance ?? lAmount);
      if (lAmount > 0) {
        return { totalLoan: lAmount, balance: bal };
      }
      return null;
    }
    const activeLoans = custLoans.filter((l: any) => (l.status === 'Active' || l.status === 'Overdue') && Number(l.remainingBalance ?? l.totalPayable ?? 0) > 0);
    const targetLoans = activeLoans.length > 0 ? activeLoans : custLoans;
    const totalLoan = targetLoans.reduce((sum: number, l: any) => sum + Number(l.loanAmount ?? l.totalPayable ?? 0), 0);
    const balance = targetLoans.reduce((sum: number, l: any) => sum + Number(l.remainingBalance ?? l.totalPayable ?? 0), 0);
    return { totalLoan, balance };
  };

  // Scoped customers by role, division, search and sort order
  const filteredCustomers = useMemo(() => {
    const userDiv = user?.division || (user?.divisionId ? `DIV${user.divisionId}` : null);
    const list = (customers || []).filter((c: any) => {
      if (c.status && c.status.toLowerCase() === 'inactive') return false;

      // Division filter
      if (!isAdmin && userDiv) {
        const cDiv = c.division || c.assignedDivision;
        if (cDiv && cDiv !== userDiv) return false;
      } else if (selectedDivision) {
        const cDiv = c.division || c.assignedDivision;
        const matchesDiv = cDiv === selectedDivision ||
          (selectedDivision === 'DIV1' && (cDiv === 'Division 1' || String(c.divisionId) === '1' || cDiv === 'DIV1')) ||
          (selectedDivision === 'DIV2' && (cDiv === 'Division 2' || String(c.divisionId) === '2' || cDiv === 'DIV2'));
        if (!matchesDiv) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = String(c.name || c.customerName || '').toLowerCase().includes(q);
        const matchId = String(c.customerId || c.id || '').toLowerCase().includes(q);
        const matchPhone = String(c.phone || c.mobile || '').includes(q);
        const matchAddress = String(c.address || c.location || '').toLowerCase().includes(q);
        return matchName || matchId || matchPhone || matchAddress;
      }
      return true;
    });

    return list.sort((a: any, b: any) => {
      const idA = parseInt(String(a.customerId || a.id || '').replace(/\D/g, ''), 10) || 0;
      const idB = parseInt(String(b.customerId || b.id || '').replace(/\D/g, ''), 10) || 0;
      return sortOrder === 'asc' ? idA - idB : idB - idA;
    });
  }, [customers, user, isAdmin, selectedDivision, searchQuery, sortOrder]);

  // Open Customer Detail Modal
  const handleCustomerPress = async (cust: any) => {
    setSelectedDetailCustomer(cust);
    setDetailTab('overview');
    setFetchedCustomerCollections(null);
    setIsDetailModalVisible(true);

    const lookupId = cust.rawId || cust.id || cust.customerId;
    if (lookupId) {
      setIsLoadingCustomerDetails(true);
      try {
        const res = await getCustomersApi({ id: lookupId });
        if (res?.success && res?.data?.collections && Array.isArray(res.data.collections)) {
          setFetchedCustomerCollections(res.data.collections);
        }
      } catch (err) {
        console.warn('Failed to load customer direct collections:', err);
      } finally {
        setIsLoadingCustomerDetails(false);
      }
    }
  };

  // Open Add Customer Modal
  const handleOpenAddModal = () => {
    const nextId = nextCustomerIdPreview;
    setAddCustomerId(nextId);
    setAddName('');
    setAddPhone('');
    setAddAltPhone('');
    setAddAddress('');
    setAddOccupation('');
    setAddAadhaar('');
    setAddDivision('DIV1');
    setAddLoanAmount('10000');
    setAddInterestRate('10');
    setAddTotalDays('100');

    const divEmp = employees.find((e: any) => e.division === 'DIV1' || e.divisionId === 1);
    setAddAssignedEmployeeId(divEmp ? divEmp.id : '');
    setIsAddModalVisible(true);
  };

  const handleAddDivisionChange = (div: string) => {
    setAddDivision(div);
    const divEmp = employees.find((e: any) => e.division === div || (div === 'DIV1' && e.divisionId === 1) || (div === 'DIV2' && e.divisionId === 2));
    if (divEmp) {
      setAddAssignedEmployeeId(divEmp.id);
    } else {
      setAddAssignedEmployeeId('');
    }
  };

  // Submit Add Customer
  const handleAddCustomer = async () => {
    const cleanId = addCustomerId.trim().replace(/\D/g, '') || nextCustomerIdPreview;
    if (!cleanId || !addName.trim() || !addPhone.trim()) {
      Alert.alert('Validation Error', 'Customer ID (numbers only), Name, and Phone number are required.');
      return;
    }

    const { loanAmount, rate, days, disbursedAmount, totalPayable, dailyInstallment } = calculateLoanMetrics(
      addLoanAmount,
      addInterestRate,
      addTotalDays
    );

    setIsSubmitting(true);
    try {
      const custRes = await createCustomerApi({
        action: 'create',
        customerId: cleanId,
        name: addName.trim(),
        customerName: addName.trim(),
        phone: addPhone.trim(),
        mobile: addPhone.trim(),
        alternateMobile: addAltPhone.trim(),
        address: addAddress.trim() || 'Main Hub',
        occupation: addOccupation.trim() || 'Business',
        aadhaar: addAadhaar.trim(),
        assignedEmployeeId: addAssignedEmployeeId,
        divisionId: addDivision.replace('DIV', '')
      });

      if (custRes?.success) {
        // Create initial loan
        if (loanAmount > 0) {
          try {
            await createLoanApi({
              customerId: cleanId,
              loanAmount: totalPayable,
              disbursedAmount,
              principalAmount: disbursedAmount,
              interestRate: rate,
              totalPayable,
              remainingBalance: totalPayable,
              installmentAmount: dailyInstallment,
              collectionType: 'Daily',
              status: 'Active'
            });
          } catch (loanErr: any) {
            console.warn('Initial loan creation notice:', loanErr?.message);
          }
        }
        Alert.alert('Success', `Customer ${addName} registered successfully with loan ${cleanId}-A!`);
        setIsAddModalVisible(false);
        refreshAllData();
      } else {
        Alert.alert('Error', custRes?.message || 'Failed to add customer.');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || error.message || 'Customer creation failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Edit Customer Modal
  const handleEditPress = (item: any) => {
    setEditingCustomer(item);
    const rawCode = String(item.customerId || item.customer_id || item.id || '').replace(/\D/g, '');
    setEditCustomerId(rawCode);
    setEditName(item.name || item.customerName || '');
    setEditPhone(item.phone || item.mobile || '');
    setEditAltPhone(item.altPhone || item.alternateMobile || item.alt_phone || '');
    setEditAddress(item.address || item.location || '');
    setEditOccupation(item.occupation || '');
    setEditAadhaar(item.aadhaar || '');

    const rawDiv = item.division || item.assignedDivision || (item.divisionId === 2 ? 'DIV2' : 'DIV1');
    const div = String(rawDiv).includes('2') ? 'DIV2' : 'DIV1';
    setEditDivision(div);

    setEditAssignedEmployeeId(item.assignedEmployeeId ? String(item.assignedEmployeeId) : '');
    setEditStatus(item.status === 'Inactive' ? 'Inactive' : 'Active');
    setIsEditModalVisible(true);
  };

  const handleEditDivisionChange = (div: string) => {
    setEditDivision(div);
    const divEmp = employees?.find((e: any) => e.division === div || (div === 'DIV1' && e.divisionId === 1) || (div === 'DIV2' && e.divisionId === 2));
    if (divEmp) {
      setEditAssignedEmployeeId(String(divEmp.id));
    } else {
      setEditAssignedEmployeeId('');
    }
  };

  // Submit Edit Customer
  const handleSaveEdit = async () => {
    const cleanId = editCustomerId.trim().replace(/\D/g, '');
    if (!cleanId) {
      Alert.alert('Validation Error', 'Customer ID (numbers only) is required.');
      return;
    }
    if (!editName.trim() || !editPhone.trim()) {
      Alert.alert('Validation Error', 'Customer Name and Phone number are required.');
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await updateCustomerApi({
        action: 'update',
        id: editingCustomer.rawId || editingCustomer.id,
        customerId: cleanId,
        name: editName.trim(),
        customerName: editName.trim(),
        phone: editPhone.trim(),
        mobile: editPhone.trim(),
        altPhone: editAltPhone.trim(),
        alternateMobile: editAltPhone.trim(),
        address: editAddress.trim(),
        occupation: editOccupation.trim(),
        aadhaar: editAadhaar.trim(),
        assignedEmployeeId: editAssignedEmployeeId,
        divisionId: editDivision.replace('DIV', ''),
        status: editStatus
      });
      if (result?.success) {
        Alert.alert('Success', 'Customer details updated successfully');
        setIsEditModalVisible(false);
        if (selectedDetailCustomer && (
          selectedDetailCustomer.id === editingCustomer.id || 
          selectedDetailCustomer.customerId === editingCustomer.customerId ||
          selectedDetailCustomer.rawId === editingCustomer.rawId
        )) {
          setSelectedDetailCustomer({ 
            ...selectedDetailCustomer, 
            customerId: cleanId,
            name: editName.trim(), 
            phone: editPhone.trim(), 
            altPhone: editAltPhone.trim(),
            alternateMobile: editAltPhone.trim(),
            address: editAddress.trim(), 
            occupation: editOccupation.trim(),
            aadhaar: editAadhaar.trim(),
            division: editDivision,
            assignedDivision: editDivision,
            assignedEmployeeId: editAssignedEmployeeId,
            status: editStatus 
          });
        }
        refreshAllData();
      } else {
        Alert.alert('Error', result?.message || 'Failed to update customer');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || error.message || 'An error occurred while updating.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Customer
  const handleDeleteCustomer = (item: any) => {
    Alert.alert(
      'Remove Customer',
      `Are you sure you want to remove ${item.name || item.customerName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await deleteCustomerApi(item.rawId || item.id, item.customerId);
              if (result?.success) {
                Alert.alert('Success', 'Customer removed successfully');
                setIsDetailModalVisible(false);
                refreshAllData();
              } else {
                Alert.alert('Error', result?.message || 'Failed to remove customer');
              }
            } catch (error: any) {
              Alert.alert('Error', error.response?.data?.message || 'An error occurred while removing.');
            }
          }
        }
      ]
    );
  };

  // Open Sanction Additional Loan Modal
  const handleOpenSanctionLoan = (cust: any) => {
    setSanctionCust(cust);
    setSanctionAmount('10000');
    setSanctionRate('10');
    setSanctionDays('100');
    setSanctionDate(new Date().toISOString().split('T')[0]);
    setIsSanctionLoanModalVisible(true);
  };

  // Submit Sanction Additional Loan
  const handleSaveSanctionLoan = async () => {
    if (!sanctionCust) return;
    const { loanAmount, rate, days, disbursedAmount, totalPayable, dailyInstallment } = calculateLoanMetrics(
      sanctionAmount,
      sanctionRate,
      sanctionDays
    );

    if (loanAmount <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid loan amount.');
      return;
    }

    setIsSubmitting(true);
    try {
      const custLoans = getCustomerLoansList(sanctionCust);
      const nextLoanNo = getNextLoanNumberForCustomer(sanctionCust, custLoans);
      const res = await createLoanApi({
        customerId: sanctionCust.customerId || sanctionCust.id,
        loanAmount: totalPayable,
        disbursedAmount,
        principalAmount: disbursedAmount,
        interestRate: rate,
        totalPayable,
        remainingBalance: totalPayable,
        installmentAmount: dailyInstallment,
        collectionType: 'Daily',
        loanDate: sanctionDate,
        status: 'Active'
      });

      if (res?.success) {
        Alert.alert('Success', `Loan ${res.data?.loanNumber || nextLoanNo} sanctioned successfully!`);
        setIsSanctionLoanModalVisible(false);
        refreshAllData();
      } else {
        Alert.alert('Error', res?.message || 'Failed to sanction loan');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to sanction loan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Employee Change Request Modal
  const handleOpenChangeRequest = (cust: any) => {
    setChangeReqCust(cust);
    setChangeField('phone');
    setChangeNewValue(cust.phone || cust.mobile || '');
    setChangeReason('');
    setIsChangeRequestModalVisible(true);
  };

  // Submit Change Request
  const handleSaveChangeRequest = async () => {
    if (!changeNewValue.trim() || !changeReason.trim()) {
      Alert.alert('Validation Error', 'New value and reason for change are required.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await createChangeRequestApi({
        customerId: changeReqCust.customerId || changeReqCust.id,
        field: changeField,
        newValue: changeNewValue.trim(),
        reason: changeReason.trim()
      });
      if (res?.success) {
        Alert.alert('Success', 'Change request submitted for admin review!');
        setIsChangeRequestModalVisible(false);
        refreshAllData();
      } else {
        Alert.alert('Error', res?.message || 'Failed to submit change request');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to submit change request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Customer List Item Card
  const renderItem = ({ item }: { item: any }) => {
    const custId = item.customerId || item.id || '1';
    const divName = item.division || item.assignedDivision || 'DIV1';
    const divBadge = divName.toUpperCase().includes('2') ? 'DIV2' : 'DIV1';
    const agentName = getAgentName(item);
    const loanInfo = getLoanInfo(item);
    const address = item.address || item.location || 'Madurai, Tamil Nadu';
    const phone = item.phone || item.mobile || '—';
    const avatarUri = item.photo || item.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100';

    return (
      <View style={styles.card}>
        {/* Top Header: Avatar + Name + Subtitle (Left), Phone (Right) */}
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardHeaderLeft}>
            <View style={styles.avatarBorder}>
              <Image 
                source={{ uri: avatarUri }}
                style={styles.avatarImg}
              />
            </View>
            <View style={styles.nameBlock}>
              <Text style={styles.customerName}>{item.name || item.customerName}</Text>
              <Text style={styles.customerSub}>{custId}  •  {divBadge}</Text>
            </View>
          </View>

          <View style={styles.phoneBlock}>
            <Feather name="phone-call" size={13} color="#DB2777" style={{ marginRight: 5 }} />
            <Text style={styles.phoneText}>{phone}</Text>
          </View>
        </View>

        {/* Info Grid */}
        <View style={styles.infoGrid}>
          {/* Agent Row */}
          <View style={styles.cardInfoRow}>
            <Text style={styles.cardInfoLabel}>Agent:</Text>
            <Text style={styles.agentValue}>{agentName}</Text>
          </View>

          {/* Loan Info Row */}
          <View style={styles.cardInfoRow}>
            <Text style={styles.cardInfoLabel}>Loan Info:</Text>
            {loanInfo ? (
              <View style={styles.loanInfoValueRow}>
                <Text style={styles.loanPrincipalText}>{formatCurrency(loanInfo.totalLoan)}</Text>
                <Text style={styles.loanBalLabel}> (Bal: </Text>
                <Text style={styles.loanBalValue}>{formatCurrency(loanInfo.balance)}</Text>
                <Text style={styles.loanBalLabel}>)</Text>
              </View>
            ) : (
              <Text style={styles.noLoanText}>No Active Loan</Text>
            )}
          </View>

          {/* Address Row */}
          <View style={styles.cardInfoRow}>
            <Text style={styles.cardInfoLabel}>Address:</Text>
            <Text style={styles.addressValue} numberOfLines={1}>{address}</Text>
          </View>
        </View>

        {/* Action Buttons: View Details, Edit, Remove */}
        <View style={styles.actionBtnRow}>
          <TouchableOpacity 
            style={styles.viewDetailsBtn}
            onPress={() => handleCustomerPress(item)}
            activeOpacity={0.8}
          >
            <Feather name="eye" size={14} color="#2563EB" style={{ marginRight: 6 }} />
            <Text style={styles.viewDetailsBtnText}>View Details</Text>
          </TouchableOpacity>

          {isAdmin && (
            <>
              <TouchableOpacity 
                style={styles.editBtn}
                onPress={() => handleEditPress(item)}
                activeOpacity={0.8}
              >
                <Feather name="edit" size={14} color="#4F46E5" style={{ marginRight: 6 }} />
                <Text style={styles.editBtnText}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.removeBtn}
                onPress={() => handleDeleteCustomer(item)}
                activeOpacity={0.8}
              >
                <Feather name="trash-2" size={14} color="#EF4444" style={{ marginRight: 6 }} />
                <Text style={styles.removeBtnText}>Remove</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  };

  // Employee Customer Directory Table Row (Matches Screenshot 3)
  const renderEmployeeItem = ({ item, index }: { item: any; index: number }) => {
    const custId = item.customerId || item.id || '1';
    const name = item.name || item.customerName || 'Customer';
    const phone = item.phone || item.mobile || '—';
    const initial = (name.trim().charAt(0) || 'C').toUpperCase();
    const isLast = index === filteredCustomers.length - 1;

    return (
      <TouchableOpacity 
        style={[styles.empTableRow, isLast && styles.empTableRowLast]}
        onPress={() => handleCustomerPress(item)}
        activeOpacity={0.7}
      >
        {/* CUSTOMER INFO */}
        <View style={styles.empColCustomerInfo}>
          <View style={styles.empLetterAvatar}>
            <Text style={styles.empAvatarLetter}>{initial}</Text>
          </View>
          <View style={styles.empCustInfoTextWrapper}>
            <Text style={styles.empCustName} numberOfLines={1}>{name}</Text>
            <Text style={styles.empCustId}>{custId}</Text>
          </View>
        </View>

        {/* MOBILE NUMBER */}
        <View style={styles.empColPhone}>
          <Feather name="phone" size={13} color="#2563EB" style={{ marginRight: 6 }} />
          <Text style={styles.empPhoneText}>{phone}</Text>
        </View>

        {/* ACTIONS / OPTIONS */}
        <View style={styles.empColAction}>
          <Feather name="file-text" size={17} color="#94A3B8" />
        </View>
      </TouchableOpacity>
    );
  };

  // Detail Modal Data
  const detailCustomerLoans = useMemo(() => {
    return getCustomerLoansList(selectedDetailCustomer);
  }, [selectedDetailCustomer, loans]);

  const detailCustomerCollections = useMemo(() => {
    if (!selectedDetailCustomer) return [];

    // 1. Direct collections from customer details API if available
    if (fetchedCustomerCollections && Array.isArray(fetchedCustomerCollections)) {
      return fetchedCustomerCollections;
    }

    if (!collections) return [];

    const targetId = String(selectedDetailCustomer.id ?? '');
    const targetRawId = String(selectedDetailCustomer.rawId ?? '');
    const targetCode = String(selectedDetailCustomer.customerId ?? selectedDetailCustomer.customer_id ?? '');
    const targetName = String(selectedDetailCustomer.name || selectedDetailCustomer.customerName || '').trim().toLowerCase();

    // Customer's lettered loan numbers (e.g. 1-A, 191-A)
    const custLoanNums = new Set(
      detailCustomerLoans.map((l: any) => String(l.loanNumber || l.id || '').toUpperCase())
    );

    return collections.filter((c: any) => {
      const cId = String(c.customerId ?? c.customer_id ?? '');
      const cCode = String(c.customerCode ?? c.customer_code ?? '');
      const cName = String(c.customerName ?? c.customer_name ?? '').trim().toLowerCase();
      const cLoanNum = String(c.loanNumber || c.loan_number || '').toUpperCase();

      const matchId = (targetId && (cId === targetId || cCode === targetId)) ||
                      (targetRawId && (cId === targetRawId || cCode === targetRawId)) ||
                      (targetCode && (cId === targetCode || cCode === targetCode));
      
      const matchName = Boolean(targetName && cName && targetName === cName);
      const matchLoan = Boolean(cLoanNum && custLoanNums.has(cLoanNum));

      return matchId || matchName || matchLoan;
    }).sort((a: any, b: any) => new Date(b.collectionDate).getTime() - new Date(a.collectionDate).getTime());
  }, [selectedDetailCustomer, collections, fetchedCustomerCollections, detailCustomerLoans]);

  const activeLoansDetail = detailCustomerLoans.filter(
    (l: any) => (l.status === 'Active' || l.status === 'Overdue') && Number(l.remainingBalance ?? l.totalPayable ?? 0) > 0
  );

  return (
    <View style={styles.container}>
      <FlatList
        ListHeaderComponent={
          isAdmin ? (
            <View style={styles.headerContainer}>
              {/* Top Filter Card */}
              <View style={styles.topFilterCard}>
                {/* Search Bar */}
                <View style={styles.searchBar}>
                  <Feather name="search" size={16} color="#2563EB" style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search customer name or ID (e.g. 1, 2, 3...)..."
                    placeholderTextColor="#9CA3AF"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Feather name="x" size={16} color="#9CA3AF" />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Division Filter Row */}
                <View style={styles.divisionRow}>
                  <View style={styles.divisionLabelRow}>
                    <Feather name="sliders" size={15} color="#2563EB" style={{ marginRight: 6 }} />
                    <Text style={styles.divisionLabel}>Division:</Text>
                  </View>

                  <View style={styles.divisionPillCapsule}>
                    <TouchableOpacity 
                      style={[styles.divPillItem, !selectedDivision && styles.divPillItemActive]}
                      onPress={() => setSelectedDivision(null)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.divPillItemText, !selectedDivision && styles.divPillItemTextActive]}>All</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[styles.divPillItem, selectedDivision === 'DIV1' && styles.divPillItemActive]}
                      onPress={() => setSelectedDivision('DIV1')}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.divPillItemText, selectedDivision === 'DIV1' && styles.divPillItemTextActive]}>Division 1</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[styles.divPillItem, selectedDivision === 'DIV2' && styles.divPillItemActive]}
                      onPress={() => setSelectedDivision('DIV2')}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.divPillItemText, selectedDivision === 'DIV2' && styles.divPillItemTextActive]}>Division 2</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Order Button */}
                <TouchableOpacity 
                  style={styles.orderBtn}
                  onPress={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                  activeOpacity={0.8}
                >
                  <Feather 
                    name={sortOrder === 'asc' ? "arrow-up" : "arrow-down"} 
                    size={14} 
                    color="#2563EB" 
                    style={{ marginRight: 6 }} 
                  />
                  <Text style={styles.orderBtnText}>
                    {sortOrder === 'asc' ? 'Order: Ascending (1 → 9)' : 'Order: Descending (9 → 1)'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.empHeaderWrapper}>
              {/* Top Search Card (Screenshot 3) */}
              <View style={styles.empSearchCard}>
                <View style={styles.empSearchBar}>
                  <Feather name="search" size={17} color="#2563EB" style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.empSearchInput}
                    placeholder="Type Customer Name or ID..."
                    placeholderTextColor="#64748B"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Feather name="x" size={16} color="#94A3B8" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Table Header Row (Top of rounded directory container) */}
              <View style={styles.empTableHeaderCard}>
                <Text style={[styles.empHeaderCol, { flex: 1.4 }]}>CUSTOMER INFO</Text>
                <Text style={[styles.empHeaderCol, { flex: 1.2 }]}>MOBILE NUMBER</Text>
                <Text style={[styles.empHeaderCol, { width: 32, textAlign: 'center' }]}>O...</Text>
              </View>
            </View>
          )
        }
        data={filteredCustomers}
        keyExtractor={(item) => (item.rawId || item.id || item.customerId || Math.random()).toString()}
        renderItem={isAdmin ? renderItem : renderEmployeeItem}
        contentContainerStyle={isAdmin ? styles.listContainer : styles.empListContainer}
        onRefresh={handleRefresh}
        refreshing={isRefreshing}
        ListEmptyComponent={
          isAdmin ? (
            <View style={styles.emptyContainer}>
              <Feather name="users" size={40} color="#D1D5DB" />
              <Text style={styles.emptyText}>No customers found matching criteria.</Text>
            </View>
          ) : (
            <View style={styles.empEmptyContainer}>
              <Feather name="users" size={32} color="#94A3B8" style={{ marginBottom: 8 }} />
              <Text style={styles.empEmptyText}>No customers found matching "{searchQuery}"</Text>
            </View>
          )
        }
      />

      {isAdmin && (
        <TouchableOpacity 
          style={styles.fab} 
          onPress={handleOpenAddModal}
          activeOpacity={0.85}
        >
          <Feather name="plus" size={24} color="#FFF" />
        </TouchableOpacity>
      )}

      {/* ========================================================================= */}
      {/* 1. COMPREHENSIVE CUSTOMER DETAILS MODAL (Admin & Employee) */}
      {/* ========================================================================= */}
      <Modal visible={isDetailModalVisible} transparent={true} animationType="slide">
        <View style={styles.detailModalOverlay}>
          <View style={styles.detailModalContent}>
            {/* Modal Header */}
            <View style={styles.detailHeader}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={styles.detailCustName}>{selectedDetailCustomer?.name}</Text>
                  <View style={styles.activeStatusPill}>
                    <Text style={styles.activeStatusText}>{selectedDetailCustomer?.status || 'Active'}</Text>
                  </View>
                </View>
                <Text style={styles.detailCustSub}>
                  Customer ID: <Text style={{ fontWeight: '800', color: '#1D4ED8' }}>{selectedDetailCustomer?.customerId || selectedDetailCustomer?.id}</Text> &bull; Division: {selectedDetailCustomer?.division || selectedDetailCustomer?.assignedDivision || 'DIV1'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setIsDetailModalVisible(false)} style={styles.closeBtn}>
                <Feather name="x" size={22} color="#4B5563" />
              </TouchableOpacity>
            </View>

            {/* Navigation Tabs */}
            <View style={styles.tabNavRow}>
              <TouchableOpacity 
                style={[styles.tabNavBtn, detailTab === 'overview' && styles.tabNavBtnActive]} 
                onPress={() => setDetailTab('overview')}
              >
                <Feather name="user" size={13} color={detailTab === 'overview' ? '#FFF' : '#4B5563'} style={{ marginRight: 4 }} />
                <Text style={[styles.tabNavText, detailTab === 'overview' && styles.tabNavTextActive]}>Overview</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.tabNavBtn, detailTab === 'loans' && styles.tabNavBtnActive]} 
                onPress={() => setDetailTab('loans')}
              >
                <FontAwesome5 name="money-check-alt" size={12} color={detailTab === 'loans' ? '#FFF' : '#4B5563'} style={{ marginRight: 4 }} />
                <Text style={[styles.tabNavText, detailTab === 'loans' && styles.tabNavTextActive]}>
                  Loans ({detailCustomerLoans.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.tabNavBtn, detailTab === 'collections' && styles.tabNavBtnActive]} 
                onPress={() => setDetailTab('collections')}
              >
                <MaterialIcons name="receipt-long" size={14} color={detailTab === 'collections' ? '#FFF' : '#4B5563'} style={{ marginRight: 4 }} />
                <Text style={[styles.tabNavText, detailTab === 'collections' && styles.tabNavTextActive]}>
                  Payments ({detailCustomerCollections.length})
                </Text>
              </TouchableOpacity>
            </View>

            {/* TAB CONTENTS */}
            <ScrollView style={{ flex: 1, paddingHorizontal: 16 }} contentContainerStyle={{ paddingBottom: 20 }}>
              {/* TAB 1: OVERVIEW */}
              {detailTab === 'overview' && (
                <View style={{ gap: 14, paddingTop: 12 }}>
                  {/* Portfolio Card */}
                  <View style={styles.portfolioCard}>
                    <View style={styles.portfolioTopRow}>
                      <Text style={styles.portfolioTitle}>Multi-Loan Portfolio</Text>
                      <View style={styles.portfolioActiveBadge}>
                        <Text style={styles.portfolioActiveBadgeText}>{activeLoansDetail.length} Active</Text>
                      </View>
                    </View>
                    <View style={styles.portfolioGrid}>
                      <View style={styles.portfolioMetric}>
                        <Text style={styles.metricLabel}>OUTSTANDING</Text>
                        <Text style={styles.metricValRed}>{formatCurrency(getCustomerOutstanding(selectedDetailCustomer))}</Text>
                      </View>
                      <View style={styles.portfolioMetric}>
                        <Text style={styles.metricLabel}>TOTAL LOANS</Text>
                        <Text style={styles.metricVal}>{detailCustomerLoans.length}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Personal & Contact Details */}
                  <View style={styles.infoSection}>
                    <Text style={styles.infoSectionTitle}>Personal & Contact Details</Text>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Primary Phone:</Text>
                      <Text style={styles.infoValue}>{selectedDetailCustomer?.phone || selectedDetailCustomer?.mobile || '—'}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Alternate Phone:</Text>
                      <Text style={styles.infoValue}>{selectedDetailCustomer?.alternateMobile || selectedDetailCustomer?.altPhone || '—'}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Occupation:</Text>
                      <Text style={styles.infoValue}>{selectedDetailCustomer?.occupation || '—'}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Aadhaar Card:</Text>
                      <Text style={styles.infoValue}>{selectedDetailCustomer?.aadhaar || '—'}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Residential Address:</Text>
                      <Text style={styles.infoValue}>{selectedDetailCustomer?.address || selectedDetailCustomer?.location || '—'}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Assigned Agent:</Text>
                      <Text style={styles.infoValueBold}>{selectedDetailCustomer?.assignedEmployeeName || 'Unassigned'}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Registered Date:</Text>
                      <Text style={styles.infoValue}>{formatDate(selectedDetailCustomer?.createdAt)}</Text>
                    </View>
                  </View>
                </View>
              )}

              {/* TAB 2: LOANS */}
              {detailTab === 'loans' && (
                <View style={{ gap: 12, paddingTop: 12 }}>
                  {detailCustomerLoans.length === 0 ? (
                    <View style={styles.emptyContainer}>
                      <Text style={styles.emptyText}>No loan records found for this customer.</Text>
                    </View>
                  ) : (
                    detailCustomerLoans.map((l: any, idx: number) => (
                      <View key={l.id || idx} style={styles.loanDetailCard}>
                        <View style={styles.loanDetailCardHeader}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <View style={styles.loanBadgePill}>
                              <Text style={styles.loanBadgePillText}>{l.loanNumber || `LN-${l.id}`}</Text>
                            </View>
                            <View style={[styles.loanStatusBadge, l.status === 'Closed' && { backgroundColor: '#F3F4F6', borderColor: '#E5E7EB' }]}>
                              <Text style={[styles.loanStatusBadgeText, l.status === 'Closed' && { color: '#6B7280' }]}>{l.status || 'Active'}</Text>
                            </View>
                          </View>
                          <Text style={styles.loanInstallmentText}>
                            {formatCurrency(l.installmentAmount || 0)} / {l.collectionType || 'Daily'}
                          </Text>
                        </View>

                        <View style={styles.loanDatesRow}>
                          <Text style={styles.loanDateText}>Start: <Text style={{ fontWeight: '700' }}>{formatDate(l.loanDate || l.createdAt)}</Text></Text>
                          {l.endDate && <Text style={styles.loanDateText}>End: <Text style={{ fontWeight: '700' }}>{formatDate(l.endDate)}</Text></Text>}
                        </View>

                        <View style={styles.loanMetricsGrid}>
                          <View style={styles.loanMetricItem}>
                            <Text style={styles.loanMetricLabel}>TOTAL PAYABLE</Text>
                            <Text style={styles.loanMetricVal}>{formatCurrency(l.totalPayable || l.loanAmount)}</Text>
                          </View>
                          <View style={styles.loanMetricItem}>
                            <Text style={styles.loanMetricLabel}>GIVEN CASH</Text>
                            <Text style={styles.loanMetricValAmber}>{formatCurrency(l.disbursedAmount || l.principalAmount)}</Text>
                          </View>
                          <View style={styles.loanMetricItem}>
                            <Text style={styles.loanMetricLabel}>PAID</Text>
                            <Text style={styles.loanMetricValGreen}>{formatCurrency(l.paidAmount)}</Text>
                          </View>
                          <View style={styles.loanMetricItem}>
                            <Text style={styles.loanMetricLabel}>BALANCE</Text>
                            <Text style={Number(l.remainingBalance) === 0 ? styles.loanMetricValGreen : styles.loanMetricValRed}>
                              {formatCurrency(l.remainingBalance)}
                            </Text>
                          </View>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              )}

              {/* TAB 3: COLLECTIONS */}
              {detailTab === 'collections' && (
                <View style={{ paddingTop: 12 }}>
                  {isLoadingCustomerDetails ? (
                    <View style={styles.emptyContainer}>
                      <ActivityIndicator size="small" color="#2563EB" />
                      <Text style={[styles.emptyText, { marginTop: 8 }]}>Loading payment history...</Text>
                    </View>
                  ) : detailCustomerCollections.length === 0 ? (
                    <View style={styles.emptyContainer}>
                      <MaterialIcons name="receipt-long" size={32} color="#D1D5DB" style={{ marginBottom: 6 }} />
                      <Text style={styles.emptyText}>No payments recorded yet.</Text>
                    </View>
                  ) : (
                    detailCustomerCollections.map((col: any, idx: number) => (
                      <View key={col.id || col.collectionId || idx} style={styles.colHistRow}>
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                            <Text style={styles.colHistReceipt}>{col.receiptNumber || col.receipt_number || `REC-${col.id}`}</Text>
                            {(col.loanNumber || col.loan_number) && (
                              <View style={styles.loanBadgePillSmall}>
                                <Text style={styles.loanBadgePillTextSmall}>{col.loanNumber || col.loan_number}</Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.colHistDate}>{col.collectionDate || col.collection_date} &bull; {col.paymentMethod || col.payment_method || 'Cash'}</Text>
                          <Text style={styles.colHistCollector}>By: {col.employeeName || col.employee_name || 'Agent'}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={styles.colHistAmount}>{formatCurrency(col.amount)}</Text>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              )}
            </ScrollView>

            {/* Detail Modal Action Footer */}
            <View style={styles.detailActionFooter}>
              {isAdmin ? (
                <>
                  <TouchableOpacity 
                    style={styles.sanctionBtn} 
                    onPress={() => {
                      setIsDetailModalVisible(false);
                      handleOpenSanctionLoan(selectedDetailCustomer);
                    }}
                  >
                    <FontAwesome5 name="plus-circle" size={14} color="#FFF" style={{ marginRight: 6 }} />
                    <Text style={styles.sanctionBtnText}>+ Sanction Additional Loan</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.detailEditBtn} 
                    onPress={() => {
                      setIsDetailModalVisible(false);
                      handleEditPress(selectedDetailCustomer);
                    }}
                  >
                    <Feather name="edit-2" size={14} color="#374151" style={{ marginRight: 4 }} />
                    <Text style={styles.detailEditBtnText}>Edit</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity 
                  style={styles.changeReqBtn} 
                  onPress={() => {
                    setIsDetailModalVisible(false);
                    handleOpenChangeRequest(selectedDetailCustomer);
                  }}
                >
                  <Feather name="edit-3" size={14} color="#FFF" style={{ marginRight: 6 }} />
                  <Text style={styles.changeReqBtnText}>Request Detail Change</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 2. SANCTION ADDITIONAL LOAN MODAL (Admin Only) */}
      {/* ========================================================================= */}
      <Modal visible={isSanctionLoanModalVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 20 }} style={{ width: '100%' }}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitle}>Sanction Additional Loan</Text>
                <TouchableOpacity onPress={() => setIsSanctionLoanModalVisible(false)}>
                  <Feather name="x" size={20} color="#4B5563" />
                </TouchableOpacity>
              </View>

              <Text style={styles.custSubtitle}>
                Customer: <Text style={{ fontWeight: '800', color: '#111827' }}>{sanctionCust?.name}</Text> (#{sanctionCust?.customerId || sanctionCust?.id})
              </Text>

              {/* Next Loan Number Preview Badge */}
              <View style={styles.previewLoanBox}>
                <Text style={styles.previewLoanLabel}>New Loan ID Assignment:</Text>
                <Text style={styles.previewLoanVal}>
                  {sanctionCust ? getNextLoanNumberForCustomer(sanctionCust, getCustomerLoansList(sanctionCust)) : '—'}
                </Text>
              </View>

              <Text style={styles.formLabel}>Loan Amount (₹) <Text style={styles.reqStar}>*</Text></Text>
              <TextInput
                style={styles.modalInput}
                value={sanctionAmount}
                onChangeText={setSanctionAmount}
                placeholder="e.g. 10000"
                keyboardType="numeric"
              />

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>Interest Rate (%)</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={sanctionRate}
                    onChangeText={setSanctionRate}
                    placeholder="10"
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>Duration (Days)</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={sanctionDays}
                    onChangeText={setSanctionDays}
                    placeholder="100"
                    keyboardType="numeric"
                  />
                </View>
              </View>

              {/* Upfront Interest Calculation Preview Box */}
              {(() => {
                const metrics = calculateLoanMetrics(sanctionAmount, sanctionRate, sanctionDays);
                return (
                  <View style={styles.upfrontCalcBox}>
                    <Text style={styles.upfrontCalcTitle}>Upfront Interest Deduction Model</Text>
                    <View style={styles.upfrontRow}>
                      <Text style={styles.upfrontLabel}>Upfront Interest ({metrics.rate}%):</Text>
                      <Text style={styles.upfrontValAmber}>{formatCurrency(metrics.upfrontInterest)}</Text>
                    </View>
                    <View style={styles.upfrontRow}>
                      <Text style={styles.upfrontLabel}>Given Cash (In Hand):</Text>
                      <Text style={styles.upfrontValGreen}>{formatCurrency(metrics.disbursedAmount)}</Text>
                    </View>
                    <View style={styles.upfrontRow}>
                      <Text style={styles.upfrontLabel}>Total Payable by Customer:</Text>
                      <Text style={styles.upfrontValBold}>{formatCurrency(metrics.totalPayable)}</Text>
                    </View>
                    <View style={styles.upfrontRow}>
                      <Text style={styles.upfrontLabel}>Daily Installment:</Text>
                      <Text style={styles.upfrontValBlue}>{formatCurrency(metrics.dailyInstallment)} / day</Text>
                    </View>
                  </View>
                );
              })()}

              <View style={styles.modalActionRow}>
                <TouchableOpacity style={styles.btnCancel} onPress={() => setIsSanctionLoanModalVisible(false)} disabled={isSubmitting}>
                  <Text style={styles.btnCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnSave} onPress={handleSaveSanctionLoan} disabled={isSubmitting}>
                  {isSubmitting ? <ActivityIndicator color="#FFF" size="small" /> : (
                    <>
                      <Feather name="check-circle" size={16} color="#FFF" style={{ marginRight: 6 }} />
                      <Text style={styles.btnSaveText}>Sanction Loan</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 3. EMPLOYEE CHANGE REQUEST MODAL */}
      {/* ========================================================================= */}
      <Modal visible={isChangeRequestModalVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 20 }} style={{ width: '100%' }}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitle}>Request Customer Detail Change</Text>
                <TouchableOpacity onPress={() => setIsChangeRequestModalVisible(false)}>
                  <Feather name="x" size={20} color="#4B5563" />
                </TouchableOpacity>
              </View>

              <Text style={styles.custSubtitle}>
                Target Customer: <Text style={{ fontWeight: '800', color: '#111827' }}>{changeReqCust?.name}</Text> (#{changeReqCust?.customerId || changeReqCust?.id})
              </Text>

              <Text style={styles.formLabel}>Field to Update <Text style={styles.reqStar}>*</Text></Text>
              <View style={styles.pickerWrapper}>
                <Dropdown
                  selectedValue={changeField}
                  onValueChange={(val: any) => {
                    setChangeField(val);
                    if (changeReqCust) {
                      if (val === 'phone') setChangeNewValue(changeReqCust.phone || changeReqCust.mobile || '');
                      if (val === 'address') setChangeNewValue(changeReqCust.address || changeReqCust.location || '');
                      if (val === 'name') setChangeNewValue(changeReqCust.name || '');
                      if (val === 'alternate_phone') setChangeNewValue(changeReqCust.alternateMobile || '');
                    }
                  }}
                  style={styles.picker}
                  items={[
                    { label: 'Mobile Number', value: 'phone' },
                    { label: 'Residential Address', value: 'address' },
                    { label: 'Customer Name', value: 'name' },
                    { label: 'Alternate Mobile', value: 'alternate_phone' }
                  ]}
                />
              </View>

              <Text style={styles.formLabel}>New Requested Value <Text style={styles.reqStar}>*</Text></Text>
              <TextInput
                style={styles.modalInput}
                value={changeNewValue}
                onChangeText={setChangeNewValue}
                placeholder="Enter new correct information"
              />

              <Text style={styles.formLabel}>Reason for Request <Text style={styles.reqStar}>*</Text></Text>
              <TextInput
                style={[styles.modalInput, { height: 70, textAlignVertical: 'top' }]}
                value={changeReason}
                onChangeText={setChangeReason}
                placeholder="e.g. Customer changed phone number or moved residence"
                multiline
              />

              <View style={styles.modalActionRow}>
                <TouchableOpacity style={styles.btnCancel} onPress={() => setIsChangeRequestModalVisible(false)} disabled={isSubmitting}>
                  <Text style={styles.btnCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnSave} onPress={handleSaveChangeRequest} disabled={isSubmitting}>
                  {isSubmitting ? <ActivityIndicator color="#FFF" size="small" /> : (
                    <>
                      <Feather name="send" size={16} color="#FFF" style={{ marginRight: 6 }} />
                      <Text style={styles.btnSaveText}>Submit Request</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 4. ADD CUSTOMER MODAL (Admin Only) */}
      {/* ========================================================================= */}
      <Modal visible={isAddModalVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 20 }} style={{ width: '100%' }}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitle}>Register New Customer</Text>
                <TouchableOpacity onPress={() => setIsAddModalVisible(false)}>
                  <Feather name="x" size={20} color="#4B5563" />
                </TouchableOpacity>
              </View>

              <Text style={styles.formLabel}>Customer ID (Numeric Only) <Text style={styles.reqStar}>*</Text></Text>
              <TextInput
                style={styles.modalInput}
                value={addCustomerId}
                onChangeText={(val) => setAddCustomerId(val.replace(/\D/g, ''))}
                placeholder={`e.g. ${nextCustomerIdPreview}`}
                keyboardType="numeric"
              />

              <Text style={styles.formLabel}>Customer Full Name <Text style={styles.reqStar}>*</Text></Text>
              <TextInput
                style={styles.modalInput}
                value={addName}
                onChangeText={setAddName}
                placeholder="e.g. Ramesh Kumar"
              />

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>Primary Mobile <Text style={styles.reqStar}>*</Text></Text>
                  <TextInput
                    style={styles.modalInput}
                    value={addPhone}
                    onChangeText={setAddPhone}
                    placeholder="9876543210"
                    keyboardType="phone-pad"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>Alt Mobile</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={addAltPhone}
                    onChangeText={setAddAltPhone}
                    placeholder="Optional"
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              <Text style={styles.formLabel}>Residential Address</Text>
              <TextInput
                style={styles.modalInput}
                value={addAddress}
                onChangeText={setAddAddress}
                placeholder="e.g. Main Road, Kumbakonam"
              />

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>Occupation / Business</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={addOccupation}
                    onChangeText={setAddOccupation}
                    placeholder="e.g. Business"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>Aadhaar Number</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={addAadhaar}
                    onChangeText={setAddAadhaar}
                    placeholder="e.g. 1234 5678 9012"
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <Text style={styles.formLabel}>Assigned Division</Text>
              <View style={styles.divisionSelectRow}>
                {['DIV1', 'DIV2'].map(div => (
                  <TouchableOpacity 
                    key={div} 
                    style={[styles.divSelectBtn, addDivision === div && styles.divSelectBtnActive]}
                    onPress={() => handleAddDivisionChange(div)}
                  >
                    <Text style={[styles.divSelectBtnText, addDivision === div && styles.divSelectBtnTextActive]}>
                      {div === 'DIV1' ? 'Division 1' : 'Division 2'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Initial Loan Setup Box */}
              <View style={styles.initialLoanBox}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <Text style={styles.initialLoanTitle}>Initial Loan Configuration</Text>
                  <View style={styles.initialLoanBadge}>
                    <Text style={styles.initialLoanBadgeText}>{addCustomerId ? `${addCustomerId}-A` : 'LN-A'}</Text>
                  </View>
                </View>

                <Text style={styles.formLabel}>Loan Sanction Amount (₹)</Text>
                <TextInput
                  style={styles.modalInput}
                  value={addLoanAmount}
                  onChangeText={setAddLoanAmount}
                  placeholder="10000"
                  keyboardType="numeric"
                />

                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.formLabel}>Interest Rate (%)</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={addInterestRate}
                      onChangeText={setAddInterestRate}
                      placeholder="10"
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.formLabel}>Duration (Days)</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={addTotalDays}
                      onChangeText={setAddTotalDays}
                      placeholder="100"
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                {/* Calculation Metrics */}
                {(() => {
                  const m = calculateLoanMetrics(addLoanAmount, addInterestRate, addTotalDays);
                  return (
                    <View style={styles.upfrontCalcBox}>
                      <View style={styles.upfrontRow}>
                        <Text style={styles.upfrontLabel}>Upfront Interest:</Text>
                        <Text style={styles.upfrontValAmber}>{formatCurrency(m.upfrontInterest)}</Text>
                      </View>
                      <View style={styles.upfrontRow}>
                        <Text style={styles.upfrontLabel}>Cash Disbursed (In Hand):</Text>
                        <Text style={styles.upfrontValGreen}>{formatCurrency(m.disbursedAmount)}</Text>
                      </View>
                      <View style={styles.upfrontRow}>
                        <Text style={styles.upfrontLabel}>Total Payable:</Text>
                        <Text style={styles.upfrontValBold}>{formatCurrency(m.totalPayable)}</Text>
                      </View>
                      <View style={styles.upfrontRow}>
                        <Text style={styles.upfrontLabel}>Daily Installment:</Text>
                        <Text style={styles.upfrontValBlue}>{formatCurrency(m.dailyInstallment)} / day</Text>
                      </View>
                    </View>
                  );
                })()}
              </View>

              <Text style={styles.formLabel}>Assigned Agent</Text>
              <View style={styles.pickerWrapper}>
                <Dropdown
                  selectedValue={addAssignedEmployeeId}
                  onValueChange={(val: any) => setAddAssignedEmployeeId(val)}
                  style={styles.picker}
                  items={[
                    { label: '-- Unassigned --', value: '', color: '#6B7280' },
                    ...(employees || []).filter((e: any) => e.division === addDivision || (addDivision === 'DIV1' && e.divisionId === 1) || (addDivision === 'DIV2' && e.divisionId === 2)).map((emp: any) => ({
                      label: `${emp.name} (${emp.employeeId || emp.id})`,
                      value: emp.id,
                      color: '#1E293B'
                    }))
                  ]}
                />
              </View>

              <View style={styles.modalActionRow}>
                <TouchableOpacity style={styles.btnCancel} onPress={() => setIsAddModalVisible(false)} disabled={isSubmitting}>
                  <Text style={styles.btnCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnSave} onPress={handleAddCustomer} disabled={isSubmitting}>
                  {isSubmitting ? <ActivityIndicator color="#FFF" size="small" /> : (
                    <>
                      <Feather name="save" size={16} color="#FFF" style={{ marginRight: 6 }} />
                      <Text style={styles.btnSaveText}>Save Customer</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 5. EDIT CUSTOMER MODAL (Admin Only) */}
      {/* ========================================================================= */}
      <Modal visible={isEditModalVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 20 }} style={{ width: '100%' }}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitle}>Edit Customer Details</Text>
                <TouchableOpacity onPress={() => setIsEditModalVisible(false)}>
                  <Feather name="x" size={20} color="#4B5563" />
                </TouchableOpacity>
              </View>

              <Text style={styles.formLabel}>Customer ID (Numeric Only) <Text style={styles.reqStar}>*</Text></Text>
              <TextInput
                style={styles.modalInput}
                value={editCustomerId}
                onChangeText={(val) => setEditCustomerId(val.replace(/\D/g, ''))}
                placeholder="e.g. 1, 2, 3..."
                keyboardType="numeric"
              />

              <Text style={styles.formLabel}>Customer Full Name <Text style={styles.reqStar}>*</Text></Text>
              <TextInput
                style={styles.modalInput}
                value={editName}
                onChangeText={setEditName}
                placeholder="e.g. Ramesh Kumar"
              />

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>Primary Phone <Text style={styles.reqStar}>*</Text></Text>
                  <TextInput
                    style={styles.modalInput}
                    value={editPhone}
                    onChangeText={setEditPhone}
                    placeholder="9876543210"
                    keyboardType="phone-pad"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>Alt Mobile</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={editAltPhone}
                    onChangeText={setEditAltPhone}
                    placeholder="Optional"
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              <Text style={styles.formLabel}>Residential Address</Text>
              <TextInput
                style={styles.modalInput}
                value={editAddress}
                onChangeText={setEditAddress}
                placeholder="e.g. Kumbakonam, Thanjavur"
              />

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>Occupation / Business</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={editOccupation}
                    onChangeText={setEditOccupation}
                    placeholder="e.g. Business"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>Aadhaar Number</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={editAadhaar}
                    onChangeText={setEditAadhaar}
                    placeholder="e.g. 1234 5678 9012"
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <Text style={styles.formLabel}>Assigned Division</Text>
              <View style={styles.divisionSelectRow}>
                {['DIV1', 'DIV2'].map(div => (
                  <TouchableOpacity 
                    key={div} 
                    style={[styles.divSelectBtn, editDivision === div && styles.divSelectBtnActive]}
                    onPress={() => handleEditDivisionChange(div)}
                  >
                    <Text style={[styles.divSelectBtnText, editDivision === div && styles.divSelectBtnTextActive]}>
                      {div === 'DIV1' ? 'Division 1' : 'Division 2'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.formLabel}>Assigned Agent</Text>
              <View style={styles.pickerWrapper}>
                <Dropdown
                  selectedValue={editAssignedEmployeeId}
                  onValueChange={(val: any) => setEditAssignedEmployeeId(val)}
                  style={styles.picker}
                  items={[
                    { label: '-- Unassigned --', value: '', color: '#6B7280' },
                    ...(employees || []).filter((e: any) => e.division === editDivision || (editDivision === 'DIV1' && e.divisionId === 1) || (editDivision === 'DIV2' && e.divisionId === 2)).map((emp: any) => ({
                      label: `${emp.name} (${emp.employeeId || emp.id})`,
                      value: String(emp.id),
                      color: '#1E293B'
                    }))
                  ]}
                />
              </View>

              <Text style={styles.formLabel}>Customer Status</Text>
              <View style={styles.divisionSelectRow}>
                <TouchableOpacity 
                  style={[styles.divSelectBtn, editStatus === 'Active' && { backgroundColor: '#10B981', borderColor: '#10B981' }]}
                  onPress={() => setEditStatus('Active')}
                >
                  <Text style={[styles.divSelectBtnText, editStatus === 'Active' && { color: '#FFF' }]}>
                    Active
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.divSelectBtn, editStatus === 'Inactive' && { backgroundColor: '#EF4444', borderColor: '#EF4444' }]}
                  onPress={() => setEditStatus('Inactive')}
                >
                  <Text style={[styles.divSelectBtnText, editStatus === 'Inactive' && { color: '#FFF' }]}>
                    Inactive
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.modalActionRow}>
                <TouchableOpacity style={styles.btnCancel} onPress={() => setIsEditModalVisible(false)} disabled={isSubmitting}>
                  <Text style={styles.btnCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnSave} onPress={handleSaveEdit} disabled={isSubmitting}>
                  {isSubmitting ? <ActivityIndicator color="#FFF" size="small" /> : (
                    <>
                      <Feather name="save" size={16} color="#FFF" style={{ marginRight: 6 }} />
                      <Text style={styles.btnSaveText}>Save Changes</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingTop: 14,
    marginBottom: 6,
  },
  topFilterCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
  },
  divisionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  divisionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  divisionLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1F2937',
  },
  divisionPillCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    padding: 3,
  },
  divPillItem: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  divPillItemActive: {
    backgroundColor: '#2563EB',
  },
  divPillItemText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
  },
  divPillItemTextActive: {
    color: '#FFFFFF',
  },
  orderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  orderBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
  },
  listContainer: {
    paddingBottom: 90,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: '#9CA3AF',
    fontSize: 13,
    marginTop: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  avatarBorder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#2563EB',
    overflow: 'hidden',
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  nameBlock: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  customerSub: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
    marginTop: 2,
  },
  phoneBlock: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  phoneText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
  },
  infoGrid: {
    backgroundColor: 'transparent',
    gap: 6,
    marginBottom: 6,
  },
  cardInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardInfoLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
    width: 80,
  },
  agentValue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#111827',
  },
  loanInfoValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loanPrincipalText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#059669',
  },
  loanBalLabel: {
    fontSize: 11,
    color: '#6B7280',
  },
  loanBalValue: {
    fontSize: 11,
    fontWeight: '800',
    color: '#EF4444',
  },
  noLoanText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  addressValue: {
    fontSize: 13,
    color: '#374151',
    flex: 1,
    textAlign: 'right',
  },
  actionBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  viewDetailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  viewDetailsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  removeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EF4444',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
  },
  loanBadgePill: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  loanBadgePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5',
  },
  loanBadgePillSmall: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  loanBadgePillTextSmall: {
    fontSize: 9,
    fontWeight: '700',
    color: '#4F46E5',
  },
  // Customer Detail Modal Styles
  detailModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  detailModalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '90%',
    display: 'flex',
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  detailCustName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  activeStatusPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  activeStatusText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
  },
  detailCustSub: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  tabNavRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 8,
  },
  tabNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
  },
  tabNavBtnActive: {
    backgroundColor: '#2563EB',
  },
  tabNavText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
  },
  tabNavTextActive: {
    color: '#FFF',
  },
  portfolioCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 16,
  },
  portfolioTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  portfolioTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFF',
  },
  portfolioActiveBadge: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  portfolioActiveBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFF',
  },
  portfolioGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  portfolioMetric: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 2,
  },
  metricVal: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFF',
  },
  metricValRed: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F87171',
  },
  infoSection: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  infoSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoLabel: {
    fontSize: 11,
    color: '#6B7280',
  },
  infoValue: {
    fontSize: 12,
    color: '#111827',
    fontWeight: '600',
    maxWidth: '65%',
    textAlign: 'right',
  },
  infoValueBold: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '700',
  },
  loanDetailCard: {
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  loanDetailCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  loanStatusBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  loanStatusBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#059669',
  },
  loanInstallmentText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#2563EB',
  },
  loanDatesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  loanDateText: {
    fontSize: 10,
    color: '#6B7280',
  },
  loanMetricsGrid: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 8,
    justifyContent: 'space-between',
  },
  loanMetricItem: {
    alignItems: 'center',
    flex: 1,
  },
  loanMetricLabel: {
    fontSize: 8,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 2,
  },
  loanMetricVal: {
    fontSize: 12,
    fontWeight: '800',
    color: '#111827',
  },
  loanMetricValAmber: {
    fontSize: 12,
    fontWeight: '800',
    color: '#D97706',
  },
  loanMetricValGreen: {
    fontSize: 12,
    fontWeight: '800',
    color: '#059669',
  },
  loanMetricValRed: {
    fontSize: 12,
    fontWeight: '800',
    color: '#E11D48',
  },
  colHistRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 8,
  },
  colHistReceipt: {
    fontSize: 12,
    fontWeight: '800',
    color: '#111827',
  },
  colHistDate: {
    fontSize: 10,
    color: '#6B7280',
  },
  colHistCollector: {
    fontSize: 10,
    color: '#9CA3AF',
  },
  colHistAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: '#059669',
  },
  detailActionFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    flexDirection: 'row',
    gap: 10,
  },
  sanctionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 12,
  },
  sanctionBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  detailEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
  },
  detailEditBtnText: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '700',
  },
  changeReqBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F59E0B',
    paddingVertical: 12,
    borderRadius: 12,
  },
  changeReqBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  // Modal General Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFF',
    width: '92%',
    maxWidth: 440,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#111827',
  },
  custSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 14,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 6,
  },
  reqStar: {
    color: '#EF4444',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#111827',
    marginBottom: 12,
    backgroundColor: '#FFF',
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    backgroundColor: '#FFF',
    marginBottom: 14,
    overflow: 'hidden',
  },
  picker: {
    height: 44,
    width: '100%',
  },
  divisionSelectRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  divSelectBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  divSelectBtnActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  divSelectBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4B5563',
  },
  divSelectBtnTextActive: {
    color: '#FFF',
  },
  previewLoanBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#C7D2FE',
    marginBottom: 14,
  },
  previewLoanLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4338CA',
  },
  previewLoanVal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#3730A3',
  },
  initialLoanBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  initialLoanTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E293B',
  },
  initialLoanBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  initialLoanBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5',
  },
  upfrontCalcBox: {
    backgroundColor: '#FFF',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 6,
    marginBottom: 6,
  },
  upfrontCalcTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  upfrontRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  upfrontLabel: {
    fontSize: 11,
    color: '#64748B',
  },
  upfrontValAmber: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D97706',
  },
  upfrontValGreen: {
    fontSize: 12,
    fontWeight: '800',
    color: '#059669',
  },
  upfrontValBold: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
  },
  upfrontValBlue: {
    fontSize: 12,
    fontWeight: '800',
    color: '#2563EB',
  },
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 16,
  },
  btnCancel: {
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFF',
  },
  btnCancelText: {
    color: '#475569',
    fontWeight: '700',
    fontSize: 13,
  },
  btnSave: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 9,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  btnSaveText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 13,
  },

  // Employee Directory Styles (Screenshot 3)
  empHeaderWrapper: {
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  empSearchCard: {
    backgroundColor: '#F1F5F9',
    borderRadius: 16,
    padding: 10,
    marginBottom: 12,
  },
  empSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 42,
  },
  empSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '500',
    padding: 0,
  },
  empTableHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  empHeaderCol: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1E293B',
    letterSpacing: 0.5,
  },
  empListContainer: {
    paddingBottom: 40,
  },
  empTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 14,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#E2E8F0',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  empTableRowLast: {
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
    marginBottom: 20,
  },
  empColCustomerInfo: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  empLetterAvatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  empAvatarLetter: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  empCustInfoTextWrapper: {
    flex: 1,
    justifyContent: 'center',
  },
  empCustName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  empCustId: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#2563EB',
    marginTop: 2,
  },
  empColPhone: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
  },
  empPhoneText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  empColAction: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empEmptyContainer: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 14,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empEmptyText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
    textAlign: 'center',
  },
});
