import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator, Platform, Modal, Alert } from 'react-native';
import { useFinance } from '@/context/FinanceContext';
import { useAuth } from '@/context/AuthContext';
import { FontAwesome5, MaterialIcons, Feather } from '@expo/vector-icons';
import { createCollectionApi, updateCollectionApi, deleteCollectionApi } from '@/api/api';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Dropdown } from '@/components/Dropdown';
import ReceiptModal, { ReceiptData } from '@/components/ReceiptModal';

const formatCurrency = (amount: number) => '₹' + Number(amount).toLocaleString('en-IN');

export default function CollectionsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ division?: string; filter?: string }>();
  const { collections, customers, loans, refreshAllData } = useFinance();
  const { user } = useAuth();
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  
  const [isRefreshing, setIsRefreshing] = useState(false);
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshAllData();
    setIsRefreshing(false);
  };
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<'Today' | 'Yesterday' | 'Custom'>('Today');
  const [customDate, setCustomDate] = useState(new Date().toISOString().split('T')[0]);
  const [isDatePickerVisible, setDatePickerVisible] = useState(false);
  const [currentMonthDate, setCurrentMonthDate] = useState(new Date());

  useEffect(() => {
    if (params.division) {
      if (params.division === 'All') {
        setSelectedDivision(null);
      } else {
        setSelectedDivision(params.division);
      }
    }
    if (params.filter) {
      if (isAdmin && params.filter === 'All') {
        setDateFilter('Today');
      } else if (params.filter === 'Today' || params.filter === 'Yesterday' || params.filter === 'All' || params.filter === 'Custom') {
        setDateFilter(params.filter as any);
      }
    }
  }, [params.division, params.filter, isAdmin]);

  // Receipt Modal State
  const [selectedReceipt, setSelectedReceipt] = useState<ReceiptData | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // Add Collection State
  const [isAddModalVisible, setAddModalVisible] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [newCustomerId, setNewCustomerId] = useState('');
  const [newLoanId, setNewLoanId] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newPaymentMethod, setNewPaymentMethod] = useState('Cash');
  const [newDivision, setNewDivision] = useState('DIV1');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit Collection State
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editingCollection, setEditingCollection] = useState<any>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState('Cash');

  const handleDeleteCollection = (item: any) => {
    Alert.alert(
      'Delete Collection',
      `Are you sure you want to delete this collection of ${formatCurrency(item.amount)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await deleteCollectionApi(item.rawId || item.id, item.collectionId);
              if (result?.success) {
                Alert.alert('Success', 'Collection deleted successfully');
                refreshAllData();
              } else {
                Alert.alert('Error', result?.message || 'Failed to delete collection');
              }
            } catch (error: any) {
              Alert.alert('Error', error.response?.data?.message || 'An error occurred while deleting.');
            }
          }
        }
      ]
    );
  };

  const handleEditPress = (item: any) => {
    setEditingCollection(item);
    setEditAmount(String(item.amount || ''));
    setEditPaymentMethod(item.paymentMethod || 'Cash');
    setIsEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!editAmount) {
      Alert.alert('Validation Error', 'Amount is required.');
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await updateCollectionApi({
        id: editingCollection.rawId || editingCollection.id,
        collectionId: editingCollection.collectionId,
        amount: editAmount,
        paymentMethod: editPaymentMethod
      });
      if (result?.success) {
        Alert.alert('Success', 'Collection updated successfully');
        setIsEditModalVisible(false);
        refreshAllData();
      } else {
        Alert.alert('Error', result?.message || 'Failed to update collection');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'An error occurred while updating.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredModalCustomers = customers.filter((c: any) => {
    const nameStr = c.name || c.customerName || '';
    const idStr = c.customerId || '';
    const phoneStr = c.phone || c.mobile || '';
    return (
      nameStr.toLowerCase().includes(customerSearch.toLowerCase()) ||
      idStr.toLowerCase().includes(customerSearch.toLowerCase()) ||
      phoneStr.includes(customerSearch)
    );
  });

  const handleDayPress = (day: number) => {
    const year = currentMonthDate.getFullYear();
    const month = String(currentMonthDate.getMonth() + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    setCustomDate(`${year}-${month}-${dayStr}`);
    setDateFilter('Custom');
    setDatePickerVisible(false);
  };

  const nextMonth = () => setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() + 1, 1));
  const prevMonth = () => setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() - 1, 1));
  
  const nextYear = () => setCurrentMonthDate(new Date(currentMonthDate.getFullYear() + 1, currentMonthDate.getMonth(), 1));
  const prevYear = () => setCurrentMonthDate(new Date(currentMonthDate.getFullYear() - 1, currentMonthDate.getMonth(), 1));

  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const daysInMonth = getDaysInMonth(currentMonthDate.getFullYear(), currentMonthDate.getMonth());
  const firstDay = getFirstDayOfMonth(currentMonthDate.getFullYear(), currentMonthDate.getMonth());
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDay }, (_, i) => i);
  const monthName = currentMonthDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const getLocalDateString = (d: Date = new Date()) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getTodayDateStr = () => getLocalDateString(new Date());

  const getYesterdayDateStr = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return getLocalDateString(d);
  };

  const isDateMatch = (colDate: any, targetDate: string) => {
    if (!colDate || !targetDate) return false;
    const str = String(colDate).trim();
    return str === targetDate || str.startsWith(targetDate);
  };

  const getSelectedDateString = () => {
    if (dateFilter === 'Custom') return customDate;
    if (dateFilter === 'Yesterday') return getYesterdayDateStr();
    return getTodayDateStr();
  };

  const getPillDateString = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month, day);
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    return dateStr;
  };

  const getDashedDateString = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return dateStr;
  };

  const selectedDateStr = getSelectedDateString();
  const displayPillDate = getPillDateString(selectedDateStr);
  const dashDateStr = getDashedDateString(selectedDateStr);

  const formatDisplayDate = (dStr: any) => {
    if (!dStr || dStr === '0000-00-00' || String(dStr).includes('NaN')) return '';
    const cleanStr = String(dStr).split('T')[0].split(' ')[0].trim();
    const parts = cleanStr.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
        const d = new Date(year, month, day);
        return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      }
    }
    return String(dStr);
  };

  const empDivision = user?.division || (user?.divisionId === 2 ? 'DIV2' : 'DIV1');

  const isEmpDivisionMatch = (custDiv: any, custDivId?: any) => {
    const sDiv = String(custDiv || '').trim();
    const sId = String(custDivId || '').trim();
    if (empDivision === 'DIV1') {
      return sDiv === 'DIV1' || sDiv === 'Division 1' || sId === '1';
    }
    if (empDivision === 'DIV2') {
      return sDiv === 'DIV2' || sDiv === 'Division 2' || sId === '2';
    }
    return sDiv === empDivision;
  };

  const empScopedCollections = collections.filter((c: any) => {
    if (isAdmin) return true;
    return isEmpDivisionMatch(c.division || c.divisionName, c.divisionId);
  });

  const empTodaysTotal = empScopedCollections
    .filter((c: any) => isDateMatch(c.collectionDate, getTodayDateStr()))
    .reduce((sum: number, c: any) => sum + Number(c.amount || 0), 0);
  const empYesterdaysTotal = empScopedCollections
    .filter((c: any) => isDateMatch(c.collectionDate, getYesterdayDateStr()))
    .reduce((sum: number, c: any) => sum + Number(c.amount || 0), 0);
  const empGrandTotal = empScopedCollections.reduce((sum: number, c: any) => sum + Number(c.amount || 0), 0);

  const filteredCollections = empScopedCollections.filter((c: any) => {
    const matchesSearch = 
      String(c.customerId || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(c.customerName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(c.collectionId || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(c.receiptNumber || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(c.loanNumber || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(c.employeeName || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesDivision = !selectedDivision || 
      c.division === selectedDivision ||
      (selectedDivision === 'DIV1' && (c.division === 'Division 1' || String(c.divisionId) === '1')) ||
      (selectedDivision === 'DIV2' && (c.division === 'Division 2' || String(c.divisionId) === '2'));
    
    let matchesDate = true;
    if (!isAdmin) {
      if (dateFilter === 'Today') {
        matchesDate = isDateMatch(c.collectionDate, getTodayDateStr());
      } else if (dateFilter === 'Yesterday') {
        matchesDate = isDateMatch(c.collectionDate, getYesterdayDateStr());
      } else if (dateFilter === 'Custom') {
        matchesDate = isDateMatch(c.collectionDate, customDate);
      } else {
        matchesDate = isDateMatch(c.collectionDate, getTodayDateStr());
      }
    } else {
      matchesDate = isDateMatch(c.collectionDate, selectedDateStr);
    }
    
    return matchesSearch && matchesDivision && matchesDate;
  });

  const totalAmount = filteredCollections.reduce((sum: number, c: any) => sum + Number(c.amount || 0), 0);
  const collectionCount = filteredCollections.length;

  const handleExport = async () => {
    if (filteredCollections.length === 0) {
      Alert.alert('No Data', 'There are no collections to export for the selected date.');
      return;
    }

    try {
      let csvContent = 'Collection ID,Customer ID,Customer Name,Division,Amount,Payment Method,Employee Name,Employee ID,Date\n';
      filteredCollections.forEach((c: any) => {
        const row = [
          c.collectionId || '',
          c.customerId || '',
          c.customerName || '',
          c.division || '',
          c.amount || 0,
          c.paymentMethod || '',
          c.employeeName || '',
          c.employeeId || '',
          c.collectionDate || ''
        ].map(val => `"${val}"`).join(',');
        csvContent += row + '\n';
      });

      const fileName = `Collections_${selectedDateStr}.csv`;
      if (Platform.OS === 'web') {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const filePath = `${(FileSystem as any).documentDirectory || ''}${fileName}`;

        await FileSystem.writeAsStringAsync(filePath, csvContent, {
          encoding: FileSystem.EncodingType.UTF8
        });

        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(filePath, {
            mimeType: 'text/csv',
            dialogTitle: 'Export Collections',
            UTI: 'public.comma-separated-values-text'
          });
        } else {
          Alert.alert('Sharing Unavailable', 'Sharing is not available on this device.');
        }
      }
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Export Failed', 'An error occurred while exporting collections.');
    }
  };

  // Active loans for new customer in Add Modal
  const activeLoansForNewCustomer = React.useMemo(() => {
    if (!newCustomerId) return [];
    const cust = customers.find((c: any) => c.customerId === newCustomerId || String(c.id) === String(newCustomerId));
    if (!cust) return [];
    const cId = String(cust.id || '');
    const cRawId = String(cust.rawId || '');
    const cCode = String(cust.customerId || '');
    return (loans || []).filter((l: any) => {
      const match = String(l.customerId) === cId || String(l.customerId) === cRawId || String(l.customerId) === cCode || String(l.customerCode) === cId || String(l.customerCode) === cCode;
      return match && (l.status === 'Active' || l.status === 'Overdue') && Number(l.remainingBalance || 0) > 0;
    });
  }, [newCustomerId, customers, loans]);

  useEffect(() => {
    if (activeLoansForNewCustomer.length > 0) {
      const firstLoan = activeLoansForNewCustomer[0];
      setNewLoanId(String(firstLoan.rawId || firstLoan.id));
      if (firstLoan.installmentAmount && Number(firstLoan.installmentAmount) > 0) {
        setNewAmount(String(firstLoan.installmentAmount));
      }
    } else {
      setNewLoanId('');
    }
  }, [activeLoansForNewCustomer]);

  const handleAddCollection = async () => {
    if (!newCustomerId || !newAmount) {
      Alert.alert('Error', 'Please fill in all required fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      const now = new Date();
      const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const formattedTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

      const chosenLoan = activeLoansForNewCustomer.find((l: any) => String(l.rawId || l.id) === String(newLoanId)) || activeLoansForNewCustomer[0];

      const result = await createCollectionApi({
        customerId: newCustomerId,
        loanId: chosenLoan ? (chosenLoan.rawId || chosenLoan.id) : undefined,
        amount: newAmount,
        paymentMethod: newPaymentMethod,
        division: newDivision,
        employeeId: user?.id || user?.employee_id || 'EMP1',
        employeeName: user?.name || 'Employee',
        collectionDate: formattedDate,
        collectionTime: formattedTime
      });

      if (result?.success) {
        Alert.alert('Success', 'Collection added successfully!');
        setAddModalVisible(false);
        const chosenCust = customers.find((c: any) => c.customerId === newCustomerId || String(c.id) === String(newCustomerId));
        const respData = result.data || {};
        const newRec: ReceiptData = {
          receiptNumber: respData.receiptNumber || `REC-${Date.now()}`,
          collectionId: respData.collectionId,
          customerName: chosenCust?.name || respData.customerName || 'Customer',
          customerId: newCustomerId,
          loanNumber: respData.loanNumber || chosenLoan?.loanNumber || (chosenLoan ? `LN-${chosenLoan.id}` : 'Primary Loan'),
          loanId: chosenLoan ? (chosenLoan.rawId || chosenLoan.id) : null,
          amount: Number(newAmount),
          paymentMethod: newPaymentMethod,
          collectionDate: respData.collectionDate || formattedDate,
          collectionTime: respData.collectionTime || formattedTime,
          employeeName: user?.name || 'Employee',
          division: newDivision
        };
        setNewCustomerId('');
        setNewLoanId('');
        setNewAmount('');
        await refreshAllData();
        setSelectedReceipt(newRec);
        setIsReceiptModalOpen(true);
      } else {
        Alert.alert('Error', result?.message || 'Failed to add collection.');
      }
    } catch (error: any) {
      console.error('Add collection error:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to add collection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRowPress = (item: any) => {
    const rawDate = item.collectionDate || (item.createdAt ? String(item.createdAt).split(' ')[0] : '');
    const rawTime = item.collectionTime || (item.createdAt ? String(item.createdAt).split(' ')[1] : '');
    const r: ReceiptData = {
      receiptNumber: item.receiptNumber || item.collectionId || `REC-${item.id}`,
      collectionId: item.collectionId,
      customerName: item.customerName || `Customer #${item.customerId}`,
      customerId: item.customerCode || item.customerId,
      loanNumber: item.loanNumber || (item.loanId ? `LN-${item.loanId}` : undefined),
      loanId: item.loanId,
      amount: Number(item.amount || 0),
      paymentMethod: item.paymentMethod || 'Cash',
      referenceNumber: item.referenceNumber,
      notes: item.notes || item.remarks,
      collectionDate: rawDate,
      collectionTime: rawTime,
      employeeName: item.employeeName,
      division: item.division || item.divisionName
    };
    setSelectedReceipt(r);
    setIsReceiptModalOpen(true);
  };

  const formatTime = (item: any) => {
    const t = item.collectionTime || item.collection_time;
    if (t && !String(t).includes('NaN')) {
      const clean = String(t).trim();
      if (clean.toLowerCase().includes('am') || clean.toLowerCase().includes('pm')) {
        return clean;
      }
      const parts = clean.split(':');
      if (parts.length >= 2) {
        let hour = parseInt(parts[0], 10);
        const minute = parts[1].padStart(2, '0');
        if (!isNaN(hour)) {
          const ampm = hour >= 12 ? 'PM' : 'AM';
          hour = hour % 12;
          hour = hour ? hour : 12;
          return `${String(hour).padStart(2, '0')}:${minute} ${ampm}`;
        }
      }
      return clean;
    }

    const ts = item.createdAt || item.created_at || item.timestamp;
    if (ts) {
      const timePart = String(ts).split(' ')[1] || String(ts).split('T')[1];
      if (timePart) {
        const parts = timePart.split(':');
        if (parts.length >= 2) {
          let hour = parseInt(parts[0], 10);
          const minute = parts[1].padStart(2, '0');
          if (!isNaN(hour)) {
            const ampm = hour >= 12 ? 'PM' : 'AM';
            hour = hour % 12;
            hour = hour ? hour : 12;
            return `${String(hour).padStart(2, '0')}:${minute} ${ampm}`;
          }
        }
      }
    }
    return '';
  };

  const renderItem = ({ item }: { item: any }) => {
    const divName = item.division || item.divisionName || '';
    const divBadge = divName.toUpperCase().includes('2') ? 'DIV2' : 'DIV1';
    const collectorName = item.employeeName || user?.name || 'Kavi';
    const formattedDate = formatDisplayDate(item.collectionDate || (item.createdAt ? String(item.createdAt).split(' ')[0] : ''));
    const timeText = formatTime(item);

    if (!isAdmin) {
      const recNumber = item.receiptNumber || item.collectionId || `SRF-REC-${String(item.id || item.rawId || '0000').padStart(4, '0')}`;
      const remarksText = item.remarks || item.notes || 'Daily Collection';
      const payMethod = (item.paymentMethod || 'Cash').toUpperCase();

      return (
        <TouchableOpacity 
          style={styles.empColCard}
          activeOpacity={0.88}
          onPress={() => handleRowPress(item)}
        >
          {/* Card Header: Receipt # + Division */}
          <View style={styles.empColHeader}>
            <Text style={styles.empColReceiptNumber}>{recNumber}</Text>
            <View style={styles.empColDivBadge}>
              <Text style={styles.empColDivBadgeText}>{divBadge}</Text>
            </View>
          </View>

          {/* Customer Name & Loan */}
          <Text style={styles.empColCustomerName}>{item.customerName || `Customer #${item.customerId}`}</Text>
          <Text style={styles.empColLoanText}>Loan:  {item.loanNumber || ''}</Text>

          {/* Amount Collected & Date/Method */}
          <View style={styles.empColAmountRow}>
            <View>
              <Text style={styles.empColAmountLabel}>Amount Collected</Text>
              <Text style={styles.empColAmountValue}>{formatCurrency(item.amount)}</Text>
            </View>

            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.empColDateText}>
                {formattedDate}{timeText ? ` • ${timeText}` : ''}
              </Text>
              <Text style={styles.empColMethodText}>{payMethod}</Text>
            </View>
          </View>

          {/* Remarks Box */}
          <View style={styles.empColRemarksBox}>
            <Text style={styles.empColRemarksText}>"{remarksText}"</Text>
          </View>

          {/* Card Footer: Collector + Edit Button */}
          <View style={styles.empColFooter}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Feather name="user" size={13} color="#2563EB" style={{ marginRight: 5 }} />
              <Text style={styles.empColCollectorName}>{collectorName}</Text>
            </View>

            <TouchableOpacity 
              style={styles.empColEditBtn}
              onPress={() => handleEditPress(item)}
              activeOpacity={0.8}
            >
              <Feather name="edit-2" size={12} color="#2563EB" style={{ marginRight: 4 }} />
              <Text style={styles.empColEditBtnText}>Edit</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      );
    }

    const collectorText = item.employeeId ? `Collected by ${collectorName} (${item.employeeId})` : `Collected by ${collectorName}`;

    return (
      <TouchableOpacity 
        style={styles.itemCard}
        activeOpacity={0.85}
        onPress={() => handleRowPress(item)}
      >
        <View style={styles.itemTopRow}>
          <Text style={styles.itemCustomerName}>{item.customerName || `Customer #${item.customerId}`}</Text>
          <Text style={styles.itemAmount}>{formatCurrency(item.amount)}</Text>
        </View>

        <View style={styles.itemIdRow}>
          <Text style={styles.itemIdText}>ID:  {item.customerCode || item.customerId}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {formattedDate ? (
              <Text style={{ fontSize: 11, color: '#6B7280', fontWeight: '500' }}>
                {formattedDate}{timeText ? ` • ${timeText}` : ''}
              </Text>
            ) : null}
            <View style={styles.itemDivBadge}>
              <Text style={styles.itemDivBadgeText}>{divBadge}</Text>
            </View>
          </View>
        </View>

        <View style={styles.itemDivider} />

        <View style={styles.itemBottomRow}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.itemPaymentMethod}>{item.paymentMethod || 'Cash'}</Text>
            <Text style={styles.itemCollectedBy} numberOfLines={1}>{collectorText}</Text>
          </View>

          {isAdmin && (
            <View style={styles.itemActionGroup}>
              <TouchableOpacity 
                style={styles.itemEditBtn} 
                onPress={() => handleEditPress(item)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="edit-2" size={15} color="#2563EB" />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.itemDeleteBtn} 
                onPress={() => handleDeleteCollection(item)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="trash-2" size={15} color="#EF4444" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            {!isAdmin ? (
              /* ========================================================================= */
              /* EMPLOYEE COLLECTIONS HEADER (Screenshot 2)                               */
              /* ========================================================================= */
              <>
                <View style={styles.empSummaryRow}>
                  <TouchableOpacity 
                    style={[styles.empSummaryBox, dateFilter === 'Today' && styles.empSummaryBoxActive]}
                    onPress={() => setDateFilter('Today')}
                    activeOpacity={0.8}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={[styles.empSummaryLabel, dateFilter === 'Today' && styles.empSummaryLabelActive]}>Today's Total:</Text>
                      {dateFilter === 'Today' && (
                        <View style={styles.empActiveTag}>
                          <Text style={styles.empActiveTagText}>Active</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.empSummaryValue}>₹{empTodaysTotal.toLocaleString('en-IN')}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={[styles.empSummaryBox, (dateFilter === 'Yesterday' || dateFilter === 'Custom') && styles.empSummaryBoxActive]}
                    onPress={() => {
                      if (dateFilter === 'Custom') {
                        setDatePickerVisible(true);
                      } else {
                        setDateFilter('Yesterday');
                      }
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={[styles.empSummaryLabel, (dateFilter === 'Yesterday' || dateFilter === 'Custom') && styles.empSummaryLabelActive]}>
                        {dateFilter === 'Custom' ? 'Selected Date:' : "Yesterday's Total:"}
                      </Text>
                      {(dateFilter === 'Yesterday' || dateFilter === 'Custom') && (
                        <View style={styles.empActiveTag}>
                          <Text style={styles.empActiveTagText}>Active</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.empSummaryValue}>
                      ₹{(dateFilter === 'Custom' ? totalAmount : empYesterdaysTotal).toLocaleString('en-IN')}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.empFilterCard}>
                  <View style={styles.searchBar}>
                    <Feather name="search" size={16} color="#2563EB" style={{ marginRight: 8 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search customer or loan..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  <View style={styles.empPillsRow}>
                    {(['Today', 'Yesterday'] as const).map((mode) => {
                      const active = dateFilter === mode;
                      return (
                        <TouchableOpacity
                          key={mode}
                          style={[styles.empPillBtn, active && styles.empPillBtnActive]}
                          onPress={() => setDateFilter(mode)}
                          activeOpacity={0.8}
                        >
                          <Text style={[styles.empPillBtnText, active && styles.empPillBtnTextActive]}>
                            {mode}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    style={[styles.empDateInputBtn, dateFilter === 'Custom' && styles.empDateInputBtnActive]}
                    onPress={() => setDatePickerVisible(true)}
                    activeOpacity={0.7}
                  >
                    <Feather name="calendar" size={15} color={dateFilter === 'Custom' ? '#2563EB' : '#4B5563'} style={{ marginRight: 8 }} />
                    <Text style={[styles.empDateInputText, dateFilter === 'Custom' && styles.empDateInputTextActive]}>
                      Select Date: <Text style={{ fontWeight: '800', color: dateFilter === 'Custom' ? '#2563EB' : '#111827' }}>{dateFilter === 'Custom' ? dashDateStr : 'Choose date'}</Text>
                    </Text>
                    <Feather name="calendar" size={15} color={dateFilter === 'Custom' ? '#2563EB' : '#9CA3AF'} style={{ marginLeft: 'auto' }} />
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              /* ========================================================================= */
              /* ADMIN COLLECTIONS HEADER                                                 */
              /* ========================================================================= */
              <>
                {/* Card 1: Viewing Collections For */}
                <View style={styles.dateFilterCard}>
                  <View style={styles.viewingHeaderRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Feather name="calendar" size={16} color="#2563EB" style={{ marginRight: 8 }} />
                      <Text style={styles.viewingTitle}>VIEWING COLLECTIONS FOR:</Text>
                    </View>
                    <View style={styles.viewingDateBadge}>
                      <Text style={styles.viewingDateBadgeText}>{displayPillDate}</Text>
                    </View>
                  </View>

                  {/* Today / Yesterday buttons (Admin side) */}
                  <View style={styles.quickDateRow}>
                    <TouchableOpacity 
                      style={[styles.quickDateBtn, dateFilter === 'Today' && styles.quickDateBtnActive]} 
                      onPress={() => setDateFilter('Today')}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.quickDateBtnText, dateFilter === 'Today' && styles.quickDateBtnTextActive]}>Today</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[styles.quickDateBtn, dateFilter === 'Yesterday' && styles.quickDateBtnActive]} 
                      onPress={() => setDateFilter('Yesterday')}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.quickDateBtnText, dateFilter === 'Yesterday' && styles.quickDateBtnTextActive]}>Yesterday</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Select Date input row */}
                  <TouchableOpacity 
                    style={[styles.selectDateInput, dateFilter === 'Custom' && styles.selectDateInputActive]} 
                    onPress={() => setDatePickerVisible(true)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.selectDateLabel}>
                      Select Date: <Text style={[styles.selectDateValue, dateFilter === 'Custom' && styles.selectDateValueActive]}>{dashDateStr}</Text>
                    </Text>
                    <Feather name="calendar" size={16} color={dateFilter === 'Custom' ? '#2563EB' : '#6B7280'} />
                  </TouchableOpacity>
                </View>

                {/* Card 2: Summary Card (Deep Indigo Solid Card) */}
                <View style={styles.todaySummaryCard}>
                  <Text style={styles.summaryTitle}>
                    {dateFilter === 'Today' 
                      ? "TODAY'S COLLECTION" 
                      : dateFilter === 'Yesterday' 
                      ? "YESTERDAY'S COLLECTION" 
                      : "COLLECTION SUMMARY"}
                  </Text>
                  <Text style={styles.summaryAmount}>{formatCurrency(totalAmount)}</Text>
                </View>

                {/* Card 3: Search & Division Filter Card */}
                <View style={styles.searchFilterCard}>
                  {/* Search Bar */}
                  <View style={styles.searchBar}>
                    <Feather name="search" size={16} color="#2563EB" style={{ marginRight: 8 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search customer or employee (name, ID)..."
                      placeholderTextColor="#9CA3AF"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                    />
                  </View>

                  {/* Division Filter */}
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
                </View>
              </>
            )}
          </View>
        }
        data={filteredCollections}
        keyExtractor={(item) => (item.id || item.rawId || item.collectionId || Math.random()).toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.listContainer}
        onRefresh={handleRefresh}
        refreshing={isRefreshing}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No collections found.</Text>
          </View>
        }
      />

      <TouchableOpacity 
        style={styles.fab} 
        onPress={() => router.push('/(tabs)/add-collection')}
        activeOpacity={0.85}
      >
        <Feather name="plus" size={24} color="#FFF" />
      </TouchableOpacity>

      <Modal visible={isEditModalVisible} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.addModalContent}>
            <Text style={{fontSize: 18, fontWeight: 'bold', marginBottom: 16}}>Edit Collection</Text>
            
            <Text style={styles.formLabel}>Amount (₹) <Text style={styles.reqStar}>*</Text></Text>
            <TextInput
              style={styles.modalAmountInput}
              value={editAmount}
              onChangeText={setEditAmount}
              keyboardType="numeric"
            />

            <Text style={styles.formLabel}>Payment Method</Text>
            <View style={styles.pickerWrapperActive}>
              <Dropdown
                selectedValue={editPaymentMethod}
                onValueChange={(val: any) => setEditPaymentMethod(val)}
                style={styles.picker}
                items={[
                  { label: 'Cash', value: 'Cash', color: '#1E293B' },
                  { label: 'GPay', value: 'GPay', color: '#1E293B' }
                ]}
              />
            </View>

            <View style={styles.modalActionRow}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setIsEditModalVisible(false)} disabled={isSubmitting}>
                <Text style={styles.btnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnSave} onPress={handleSaveEdit} disabled={isSubmitting}>
                {isSubmitting ? <ActivityIndicator color="#FFF" size="small" /> : (
                  <>
                    <Feather name="save" size={16} color="#FFF" style={{marginRight: 6}} />
                    <Text style={styles.btnSaveText}>Save</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={isAddModalVisible} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.addModalContent}>
            
            <Text style={styles.formLabel}>Select Customer <Text style={styles.reqStar}>*</Text></Text>
            <View style={styles.modalSearchBox}>
              <Feather name="search" size={16} color="#3B82F6" style={{marginRight: 8}} />
              <TextInput
                style={styles.modalSearchInput}
                value={customerSearch}
                onChangeText={setCustomerSearch}
                placeholder="Search by name, ID, or phone..."
                placeholderTextColor="#9CA3AF"
              />
            </View>
            <View style={styles.pickerWrapper}>
              <Dropdown
                selectedValue={newCustomerId}
                onValueChange={(val: any) => setNewCustomerId(val)}
                style={styles.picker}
                items={[
                  { label: '-- Or Select Customer from Dropdown --', value: '', color: '#6B7280' },
                  ...filteredModalCustomers.map((c: any) => ({
                    label: `${c.name || c.customerName || 'Unknown Customer'} (${c.customerId})`,
                    value: c.customerId,
                    color: '#1E293B'
                  }))
                ]}
              />
            </View>

            {/* Target Loan Selection if customer has active loans */}
            {activeLoansForNewCustomer.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <Text style={styles.formLabel}>
                  Select Loan {activeLoansForNewCustomer.length > 1 ? `(${activeLoansForNewCustomer.length} Active Loans)` : ''} *
                </Text>
                <View style={styles.pickerWrapperActive}>
                  <Dropdown
                    selectedValue={newLoanId}
                    onValueChange={(val: any) => {
                      setNewLoanId(val);
                      const l = activeLoansForNewCustomer.find((loan: any) => String(loan.rawId || loan.id) === String(val));
                      if (l?.installmentAmount && Number(l.installmentAmount) > 0) {
                        setNewAmount(String(l.installmentAmount));
                      }
                    }}
                    style={styles.picker}
                    items={activeLoansForNewCustomer.map((l: any) => ({
                      label: `Loan #${l.loanNumber || `LN-${l.id}`} • Bal: ₹${l.remainingBalance} (Inst: ₹${l.installmentAmount})`,
                      value: String(l.rawId || l.id),
                      color: '#1E293B'
                    }))}
                  />
                </View>
              </View>
            )}
            
            <Text style={[styles.formLabel, { marginTop: 12 }]}>Collection Amount (₹) <Text style={styles.reqStar}>*</Text></Text>
            <TextInput
              style={styles.modalAmountInput}
              value={newAmount}
              onChangeText={setNewAmount}
              placeholder="Enter amount (e.g. 500)"
              placeholderTextColor="#818CF8"
              keyboardType="numeric"
            />

            <Text style={styles.formLabel}>Payment Method</Text>
            <View style={styles.pickerWrapperActive}>
              <Dropdown
                selectedValue={newPaymentMethod}
                onValueChange={(val: any) => setNewPaymentMethod(val)}
                style={styles.picker}
                items={[
                  { label: 'Cash', value: 'Cash', color: '#1E293B' },
                  { label: 'GPay', value: 'GPay', color: '#1E293B' }
                ]}
              />
            </View>

            <View style={styles.modalActionRow}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setAddModalVisible(false)} disabled={isSubmitting}>
                <Text style={styles.btnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnSave} onPress={handleAddCollection} disabled={isSubmitting}>
                {isSubmitting ? <ActivityIndicator color="#FFF" size="small" /> : (
                  <>
                    <Feather name="save" size={16} color="#FFF" style={{marginRight: 6}} />
                    <Text style={styles.btnSaveText}>Save</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={isDatePickerVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.calTopBar}>
              <Text style={styles.calModalTitle}>Select Date</Text>
              <TouchableOpacity onPress={() => setDatePickerVisible(false)} style={styles.calCloseBtn}>
                <Feather name="x" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <View style={styles.calHeader}>
              <TouchableOpacity onPress={prevYear} style={{padding: 4}}><Feather name="chevrons-left" size={20} color="#6B7280" /></TouchableOpacity>
              <TouchableOpacity onPress={prevMonth} style={{padding: 4}}><Feather name="chevron-left" size={24} color="#374151" /></TouchableOpacity>
              
              <Text style={styles.calMonthText}>{monthName}</Text>
              
              <TouchableOpacity onPress={nextMonth} style={{padding: 4}}><Feather name="chevron-right" size={24} color="#374151" /></TouchableOpacity>
              <TouchableOpacity onPress={nextYear} style={{padding: 4}}><Feather name="chevrons-right" size={20} color="#6B7280" /></TouchableOpacity>
            </View>
            <View style={styles.calDaysHeader}>
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => <Text key={day} style={styles.calDayName}>{day}</Text>)}
            </View>
            <View style={styles.calGrid}>
              {blanks.map(b => <View key={`blank-${b}`} style={styles.calDayBox} />)}
              {daysArray.map(day => (
                <TouchableOpacity key={day} style={styles.calDayBox} onPress={() => handleDayPress(day)}>
                  <Text style={styles.calDayText}>{day}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={styles.calCancelBtn} onPress={() => setDatePickerVisible(false)}>
              <Text style={styles.calCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Official Receipt Modal */}
      <ReceiptModal 
        visible={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        receipt={selectedReceipt}
      />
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
  },
  dateFilterCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  viewingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  viewingTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1F2937',
    letterSpacing: 0.5,
  },
  viewingDateBadge: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
  },
  viewingDateBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  quickDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  quickDateBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
  },
  quickDateBtnActive: {
    backgroundColor: '#2563EB',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 2,
  },
  quickDateBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
  },
  quickDateBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  selectDateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  selectDateInputActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
  },
  selectDateLabel: {
    fontSize: 13,
    color: '#4B5563',
  },
  selectDateValue: {
    fontWeight: '700',
    color: '#111827',
  },
  selectDateValueActive: {
    color: '#1D4ED8',
  },
  todaySummaryCard: {
    backgroundColor: '#1E2B7B',
    borderRadius: 20,
    padding: 20,
    marginBottom: 14,
    shadowColor: '#1E2B7B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#93C5FD',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  summaryAmount: {
    fontSize: 34,
    fontWeight: '900',
    color: '#00E676',
    letterSpacing: -0.5,
  },
  countBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignSelf: 'flex-start',
    marginTop: 14,
    minWidth: 130,
  },
  countBoxLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#BFDBFE',
  },
  countBoxValue: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  searchFilterCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 14,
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
    fontSize: 14,
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  itemCustomerName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  itemAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: '#059669',
  },
  itemIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemIdText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
  },
  itemDivBadge: {
    backgroundColor: '#EFF6FF',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  itemDivBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#2563EB',
  },
  itemDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 12,
  },
  itemBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemPaymentMethod: {
    fontSize: 13,
    fontWeight: '800',
    color: '#111827',
  },
  itemCollectedBy: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  itemActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemEditBtn: {
    backgroundColor: '#EFF6FF',
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemDeleteBtn: {
    backgroundColor: '#FEF2F2',
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    width: '85%',
    maxWidth: 340,
  },
  addModalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    width: '100%',
    position: 'absolute',
    bottom: 0,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  radioRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  radioBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
  },
  radioBtnActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  radioBtnText: {
    fontSize: 12,
    color: '#4B5563',
  },
  radioBtnTextActive: {
    color: '#1D4ED8',
    fontWeight: '600',
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
    marginTop: 16,
  },
  reqStar: {
    color: '#EF4444',
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 12,
    backgroundColor: '#F8FAFC',
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 14,
    color: '#334155',
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
  },
  pickerWrapperActive: {
    borderWidth: 2,
    borderColor: '#3B82F6',
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
  },
  picker: {
    height: 44,
    width: '100%',
    color: '#0F172A',
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  modalAmountInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    fontWeight: '600',
    color: '#4F46E5',
    backgroundColor: '#F1F5F9',
  },
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 32,
    gap: 12,
  },
  btnCancel: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFF',
  },
  btnCancelText: {
    color: '#1E293B',
    fontWeight: '700',
    fontSize: 14,
  },
  btnSave: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3730A3',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  btnSaveText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 14,
  },
  calTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  calModalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  calCloseBtn: {
    padding: 4,
  },
  calHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  calMonthText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
  },
  calDaysHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  calDayName: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calDayBox: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  calDayText: {
    fontSize: 14,
    color: '#374151',
  },
  calCancelBtn: {
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  calCancelText: {
    fontSize: 14,
    color: '#EF4444',
    fontWeight: '600',
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
  },
  removeBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EF4444',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
  },
  editBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#374151',
  },

  /* EMPLOYEE COLLECTIONS STYLES (Screenshot 2) */
  empSummaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  empSummaryBox: {
    flex: 1,
    backgroundColor: '#EEF2FF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#E0E7FF',
  },
  empSummaryBoxActive: {
    backgroundColor: '#E0E7FF',
    borderColor: '#2563EB',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  empSummaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
    marginBottom: 2,
  },
  empSummaryLabelActive: {
    color: '#1D4ED8',
    fontWeight: '800',
  },
  empActiveTag: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  empActiveTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#1D4ED8',
    textTransform: 'uppercase',
  },
  empSummaryValue: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1E40AF',
  },
  empFilterCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  empPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    marginBottom: 10,
  },
  empPillBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  empPillBtnActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  empPillBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
  },
  empPillBtnTextActive: {
    color: '#FFFFFF',
  },
  empDateInputBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  empDateInputBtnActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  empDateInputText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  empDateInputTextActive: {
    color: '#1D4ED8',
    fontWeight: '700',
  },
  empColCard: {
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
  empColHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  empColReceiptNumber: {
    fontSize: 12,
    fontWeight: '800',
    color: '#2563EB',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  empColDivBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  empColDivBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2563EB',
  },
  empColCustomerName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  empColLoanText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
    marginBottom: 10,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  empColAmountRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    marginBottom: 10,
  },
  empColAmountLabel: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  empColAmountValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#111827',
    marginTop: 2,
  },
  empColDateText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 2,
  },
  empColMethodText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#2563EB',
  },
  empColRemarksBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    marginBottom: 12,
  },
  empColRemarksText: {
    fontSize: 12,
    fontStyle: 'italic',
    color: '#6B7280',
  },
  empColFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  empColCollectorName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  empColEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  empColEditBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#2563EB',
  },
});
