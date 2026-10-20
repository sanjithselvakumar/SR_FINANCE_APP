import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Platform, Alert, Modal, FlatList, ActivityIndicator } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { MaterialIcons, FontAwesome5, Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { approveChangeRequestApi, rejectChangeRequestApi } from '@/api/api';

const formatCurrency = (amount: number) => {
  return '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

export default function DashboardScreen() {
  const { user, logoutSession } = useAuth();
  const { customers, collections, employees, changeRequests, refreshAllData, isLoading } = useFinance();
  const router = useRouter();
  
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDivision, setSelectedDivision] = useState<string | null>(null);
  const [isRequestsModalVisible, setIsRequestsModalVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAllData();
    setRefreshing(false);
  };

  const currentHour = new Date().getHours();
  const timeGreeting =
    currentHour < 12
      ? "GOOD MORNING"
      : currentHour < 17
      ? "GOOD AFTERNOON"
      : "GOOD EVENING";

  const getLocalDateString = (d: Date = new Date()) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const isMatchDivision = (div: any, divId?: any) => {
    if (!selectedDivision) return true;
    const strDiv = String(div || '').trim();
    const strId = String(divId || '').trim();
    if (selectedDivision === 'DIV1') {
      return strDiv === 'DIV1' || strDiv === 'Division 1' || strId === '1';
    }
    if (selectedDivision === 'DIV2') {
      return strDiv === 'DIV2' || strDiv === 'Division 2' || strId === '2';
    }
    return strDiv === selectedDivision;
  };

  const todayStr = getLocalDateString(new Date());

  const isToday = (colDate: any, createdAt?: any) => {
    const str = String(colDate || '').trim();
    if (str === todayStr || str.startsWith(todayStr)) return true;
    if (!str || str === '0000-00-00' || str.includes('NaN')) {
      if (createdAt) {
        const cStr = String(createdAt).trim();
        return cStr === todayStr || cStr.startsWith(todayStr);
      }
    }
    return false;
  };

  const allMatchedCollections = collections.filter(
    (col: any) => isMatchDivision(col.division || col.divisionName, col.divisionId)
  );
  const allTimeCollectionTotal = allMatchedCollections.reduce((sum: number, col: any) => sum + Number(col.amount || 0), 0);

  const todaysCollections = allMatchedCollections.filter(
    (col: any) => isToday(col.collectionDate, col.createdAt)
  );
  const todaysCollectionCount = todaysCollections.length;
  const todaysCollectionTotal = todaysCollections.reduce((sum: number, col: any) => sum + Number(col.amount || 0), 0);

  const div1TodayTotal = collections
    .filter((col: any) => (col.division === 'DIV1' || col.division === 'Division 1' || String(col.divisionId) === '1') && isToday(col.collectionDate, col.createdAt))
    .reduce((sum: number, col: any) => sum + Number(col.amount || 0), 0);

  const div2TodayTotal = collections
    .filter((col: any) => (col.division === 'DIV2' || col.division === 'Division 2' || String(col.divisionId) === '2') && isToday(col.collectionDate, col.createdAt))
    .reduce((sum: number, col: any) => sum + Number(col.amount || 0), 0);

  const totalCustomersCount = customers.filter((c: any) => isMatchDivision(c.division || c.assignedDivision, c.divisionId)).length;
  const activeEmployeesCount = employees.filter((e: any) => e.status === 'Active' && isMatchDivision(e.division, e.divisionId)).length;
  const pendingRequests = changeRequests.filter((cr: any) => cr.status === 'pending' && isMatchDivision(cr.division, cr.divisionId));
  const pendingRequestsCount = pendingRequests.length;

  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';

  const handleApprove = async (requestId: any) => {
    setIsProcessing(true);
    try {
      const res = await approveChangeRequestApi(requestId);
      if (res?.success) {
        Alert.alert('Success', 'Request approved successfully.');
        await refreshAllData();
      } else {
        Alert.alert('Error', res?.message || 'Failed to approve request.');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'An error occurred.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async (requestId: any) => {
    setIsProcessing(true);
    try {
      const res = await rejectChangeRequestApi(requestId);
      if (res?.success) {
        Alert.alert('Success', 'Request rejected successfully.');
        await refreshAllData();
      } else {
        Alert.alert('Error', res?.message || 'Failed to reject request.');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'An error occurred.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout from SR FINANCE?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: logoutSession }
      ]
    );
  };

  const empDivision = user?.division || (user?.divisionId === 2 ? 'DIV2' : 'DIV1');
  const empId = user?.id;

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

  const myAssignedCustomers = customers.filter((c: any) => {
    return isEmpDivisionMatch(c.division || c.assignedDivision, c.divisionId);
  });

  const myTodayCollections = collections.filter((c: any) => {
    const isColToday = isToday(c.collectionDate);
    const matchesDiv = isEmpDivisionMatch(c.division || c.divisionName, c.divisionId);
    return isColToday && matchesDiv;
  });

  const myTodaysTotal = myTodayCollections.reduce((sum: number, c: any) => sum + Number(c.amount || 0), 0);
  const myTodaysCount = myTodayCollections.length;

  const myPendingRequests = changeRequests.filter((cr: any) => {
    const isMine = String(cr.requestedBy) === String(empId) || cr.requestedByCode === user?.employeeId;
    return isMine && String(cr.status).toLowerCase() === 'pending';
  });
  const myPendingRequestsCount = myPendingRequests.length;

  return (
    <>
    <ScrollView 
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {!isAdmin ? (
        /* ========================================================================= */
        /* EMPLOYEE DASHBOARD VIEW                                                  */
        /* ========================================================================= */
        <View style={styles.employeeDashboardWrapper}>
          {/* Top Header Greeting Banner */}
          <View style={styles.empHeroCard}>
            <Text style={styles.empGreetingTag}>{timeGreeting}</Text>
            <Text style={styles.empGreetingName}>{user?.name || 'Employee'}</Text>
            <Text style={styles.empGreetingSubtitle}>
              You have <Text style={{ fontWeight: '800', color: '#FFF' }}>{myTodaysCount}</Text> collections completed today • Division: <Text style={{ fontWeight: '900', color: '#FFF' }}>{empDivision}</Text>
            </Text>

            <TouchableOpacity 
              style={styles.empAddBtn}
              onPress={() => router.push('/(tabs)/add-collection')}
              activeOpacity={0.85}
            >
              <Feather name="plus-circle" size={16} color="#2563EB" style={{ marginRight: 6 }} />
              <Text style={styles.empAddBtnText}>Add Collection</Text>
            </TouchableOpacity>
          </View>

          {/* 4 Workstation Metric Cards */}
          <View style={styles.empMetricsContainer}>
            {/* 1. Today's Collection */}
            <TouchableOpacity 
              style={styles.empMetricCard} 
              onPress={() => router.push({ pathname: '/(tabs)/collections', params: { filter: 'Today' } })}
              activeOpacity={0.85}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.empCardTitle}>Today's Collection</Text>
                <Text style={styles.empCardValBlue}>₹{myTodaysTotal.toLocaleString('en-IN')}</Text>
                <Text style={styles.empCardSubBlue}>Live Shift Revenue</Text>
              </View>
              <View style={[styles.empIconBox, { backgroundColor: '#EFF6FF' }]}>
                <Feather name="calendar" size={22} color="#2563EB" />
              </View>
            </TouchableOpacity>

            {/* 2. My Customers */}
            <TouchableOpacity 
              style={styles.empMetricCard} 
              onPress={() => router.push('/(tabs)/customers')}
              activeOpacity={0.85}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.empCardTitle}>My Customers</Text>
                <Text style={styles.empCardValDark}>{myAssignedCustomers.length}</Text>
                <Text style={styles.empCardSubGray}>{empDivision} Portfolio</Text>
              </View>
              <View style={[styles.empIconBox, { backgroundColor: '#EFF6FF' }]}>
                <Feather name="users" size={22} color="#2563EB" />
              </View>
            </TouchableOpacity>

            {/* 3. Today's Collection Count */}
            <TouchableOpacity 
              style={styles.empMetricCard} 
              onPress={() => router.push({ pathname: '/(tabs)/collections', params: { filter: 'Today' } })}
              activeOpacity={0.85}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.empCardTitle}>Today's Collection Count</Text>
                <Text style={styles.empCardValIndigo}>{myTodaysCount}</Text>
                <Text style={styles.empCardSubGray}>Receipts logged</Text>
              </View>
              <View style={[styles.empIconBox, { backgroundColor: '#EEF2FF' }]}>
                <MaterialIcons name="receipt-long" size={24} color="#6366F1" />
              </View>
            </TouchableOpacity>

            {/* 4. Pending Change Requests */}
            <TouchableOpacity 
              style={styles.empMetricCard} 
              onPress={() => router.push('/(tabs)/requests')}
              activeOpacity={0.85}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.empCardTitle}>Pending Change Requests</Text>
                <Text style={styles.empCardValAmber}>{myPendingRequestsCount}</Text>
                <Text style={styles.empCardSubAmber}>Awaiting Admin Review</Text>
              </View>
              <View style={[styles.empIconBox, { backgroundColor: '#FEF3C7' }]}>
                <Feather name="edit-3" size={22} color="#D97706" />
              </View>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        /* ========================================================================= */
        /* ADMIN DASHBOARD VIEW                                                     */
        /* ========================================================================= */
        <>
          {/* Top Header Greeting Banner */}
          <View style={styles.bannerCard}>
            <View style={styles.bannerTextCol}>
              <Text style={styles.bannerTag}>{timeGreeting}</Text>
              <Text style={styles.bannerTitle}>SR FINANCE Admin</Text>
              <Text style={styles.bannerSubtitle}>
                You have <Text style={styles.bannerBoldCount}>{todaysCollectionCount}</Text> collections scheduled today
              </Text>
            </View>

            <View style={styles.bannerActions}>
              <TouchableOpacity 
                style={styles.bannerAddBtn} 
                onPress={() => router.push('/(tabs)/customers')}
                activeOpacity={0.85}
              >
                <Feather name="user-plus" size={14} color="#1D4ED8" style={{ marginRight: 6 }} />
                <Text style={styles.bannerAddBtnText}>+ Add Customer</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.bannerLogoutIconBtn} 
                onPress={handleLogout}
                activeOpacity={0.8}
              >
                <Feather name="log-out" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Division Filter Card */}
          <View style={styles.divisionCard}>
            <View style={styles.divisionLabelRow}>
              <Feather name="sliders" size={14} color="#2563EB" style={{ marginRight: 8 }} />
              <Text style={styles.divisionFilterTitle}>DIVISION FILTER:</Text>
            </View>

            <View style={styles.divisionPillGroup}>
              <TouchableOpacity 
                style={[styles.divPillBtn, !selectedDivision && styles.divPillBtnActive]}
                onPress={() => setSelectedDivision(null)}
                activeOpacity={0.8}
              >
                <Text style={[styles.divPillBtnText, !selectedDivision && styles.divPillBtnTextActive]}>
                  All
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.divPillBtn, selectedDivision === 'DIV1' && styles.divPillBtnActive]}
                onPress={() => setSelectedDivision('DIV1')}
                activeOpacity={0.8}
              >
                <Text style={[styles.divPillBtnText, selectedDivision === 'DIV1' && styles.divPillBtnTextActive]}>
                  Division 1
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.divPillBtn, selectedDivision === 'DIV2' && styles.divPillBtnActive]}
                onPress={() => setSelectedDivision('DIV2')}
                activeOpacity={0.8}
              >
                <Text style={[styles.divPillBtnText, selectedDivision === 'DIV2' && styles.divPillBtnTextActive]}>
                  Division 2
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Stacked Metric Cards (Single-column layout exactly matching Screenshot 1 & 2) */}
          <View style={styles.metricsContainer}>
            {/* 1. TODAY'S COLLECTION */}
            <TouchableOpacity 
              style={styles.metricCard} 
              onPress={() => router.push({ pathname: '/(tabs)/collections', params: { filter: 'Today', division: selectedDivision || 'All' } })} 
              activeOpacity={0.85}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.metricCardLabel}>TODAY'S COLLECTION</Text>
                <Text style={styles.metricCardValGreen}>{formatCurrency(todaysCollectionTotal)}</Text>
                <Text style={styles.metricCardSub}>
                  Live Daily Total ({todaysCollectionCount} {todaysCollectionCount === 1 ? 'receipt' : 'receipts'})
                </Text>
              </View>
              <View style={[styles.metricIconBox, { backgroundColor: '#ECFDF5' }]}>
                <Feather name="calendar" size={20} color="#059669" />
              </View>
            </TouchableOpacity>

            {/* 2. EMPLOYEES */}
            <TouchableOpacity 
              style={styles.metricCard} 
              onPress={() => router.push({ pathname: '/(tabs)/employees', params: { division: selectedDivision || 'All' } })} 
              activeOpacity={0.85}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.metricCardLabel}>EMPLOYEES</Text>
                <Text style={styles.metricCardValDark}>{activeEmployeesCount}</Text>
                <Text style={styles.metricCardSub}>Staff assigned</Text>
              </View>
              <View style={[styles.metricIconBox, { backgroundColor: '#EEF2FF' }]}>
                <Feather name="user-check" size={20} color="#6366F1" />
              </View>
            </TouchableOpacity>

            {/* 3. CUSTOMERS */}
            <TouchableOpacity 
              style={styles.metricCard} 
              onPress={() => router.push({ pathname: '/(tabs)/customers', params: { division: selectedDivision || 'All' } })} 
              activeOpacity={0.85}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.metricCardLabel}>CUSTOMERS</Text>
                <Text style={styles.metricCardValDark}>{totalCustomersCount}</Text>
                <Text style={styles.metricCardSubBlue}>Active Portfolio</Text>
              </View>
              <View style={[styles.metricIconBox, { backgroundColor: '#EFF6FF' }]}>
                <Feather name="users" size={20} color="#3B82F6" />
              </View>
            </TouchableOpacity>

            {/* 4. DIVISION 1 TODAY'S COLLECTION */}
            <TouchableOpacity 
              style={styles.divBreakdownCard}
              onPress={() => router.push({ pathname: '/(tabs)/collections', params: { filter: 'Today', division: 'DIV1' } })}
              activeOpacity={0.85}
            >
              <View style={[styles.divIconBox, { backgroundColor: '#EFF6FF' }]}>
                <Feather name="home" size={18} color="#3B82F6" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.divBreakdownLabel}>DIVISION 1 TODAY'S COLLECTION</Text>
                <Text style={styles.divBreakdownVal}>{formatCurrency(div1TodayTotal)}</Text>
              </View>
              <View style={styles.div1Badge}>
                <Text style={styles.div1BadgeText}>Division 1</Text>
              </View>
            </TouchableOpacity>

            {/* 6. DIVISION 2 TODAY'S COLLECTION */}
            <TouchableOpacity 
              style={styles.divBreakdownCard}
              onPress={() => router.push({ pathname: '/(tabs)/collections', params: { filter: 'Today', division: 'DIV2' } })}
              activeOpacity={0.85}
            >
              <View style={[styles.divIconBox, { backgroundColor: '#EEF2FF' }]}>
                <Feather name="home" size={18} color="#6366F1" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.divBreakdownLabel}>DIVISION 2 TODAY'S COLLECTION</Text>
                <Text style={styles.divBreakdownVal}>{formatCurrency(div2TodayTotal)}</Text>
              </View>
              <View style={styles.div2Badge}>
                <Text style={styles.div2BadgeText}>Division 2</Text>
              </View>
            </TouchableOpacity>
          </View>
        </>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>

    {/* Pending Requests Modal */}
    <Modal visible={isRequestsModalVisible} transparent={true} animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Pending Change Requests</Text>
            <TouchableOpacity onPress={() => setIsRequestsModalVisible(false)} disabled={isProcessing}>
              <Feather name="x" size={24} color="#4B5563" />
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={pendingRequests}
            keyExtractor={(item) => item.rawId?.toString() || item.id?.toString() || Math.random().toString()}
            renderItem={({ item }) => (
              <View style={styles.requestCard}>
                <Text style={styles.requestTitle}>{item.employeeName || 'Employee'} - {item.fieldName || item.field || 'Customer Field'}</Text>
                <Text style={styles.requestSubtitle}>Customer: {item.customerName || `ID ${item.customerId}`}</Text>
                <View style={styles.changeDetailsRow}>
                  <Text style={styles.oldValText}>Old: <Text style={{ textDecorationLine: 'line-through' }}>{item.oldValue || 'None'}</Text></Text>
                  <Text style={styles.newValText}>New: {item.newValue || 'None'}</Text>
                </View>
                {item.reason && <Text style={styles.requestReason}>Reason: {item.reason}</Text>}
                
                {isAdmin && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity style={styles.rejectBtn} onPress={() => handleReject(item.rawId || item.id)} disabled={isProcessing}>
                      <Feather name="x-circle" size={14} color="#EF4444" style={{marginRight: 4}} />
                      <Text style={styles.rejectText}>Reject</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.approveBtn} onPress={() => handleApprove(item.rawId || item.id)} disabled={isProcessing}>
                      <Feather name="check-circle" size={14} color="#10B981" style={{marginRight: 4}} />
                      <Text style={styles.approveText}>Approve</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Feather name="check-circle" size={48} color="#D1D5DB" />
                <Text style={styles.emptyText}>No pending requests.</Text>
              </View>
            }
          />
          {isProcessing && (
            <View style={styles.processingOverlay}>
              <ActivityIndicator size="large" color="#3B82F6" />
            </View>
          )}
        </View>
      </View>
    </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  bannerCard: {
    backgroundColor: '#1D4ED8',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 16,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  bannerTextCol: {
    marginBottom: 16,
  },
  bannerTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#93C5FD',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  bannerTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  bannerSubtitle: {
    fontSize: 13,
    color: '#DBEAFE',
    fontWeight: '500',
  },
  bannerBoldCount: {
    fontWeight: '900',
    color: '#FFFFFF',
  },
  bannerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  bannerAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  bannerAddBtnText: {
    color: '#1D4ED8',
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 6,
  },
  bannerLogoutIconBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divisionCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    gap: 8,
  },
  divisionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingTop: 2,
  },
  divisionFilterTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#374151',
    letterSpacing: 0.8,
  },
  divisionPillGroup: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    padding: 4,
    borderRadius: 12,
    gap: 6,
  },
  divPillBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  divPillBtnActive: {
    backgroundColor: '#2563EB',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  divPillBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
  },
  divPillBtnTextActive: {
    color: '#FFFFFF',
  },
  metricsContainer: {
    paddingHorizontal: 0,
    marginBottom: 8,
  },
  metricCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  metricCardLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  metricCardValGreen: {
    fontSize: 26,
    fontWeight: '900',
    color: '#059669',
    marginBottom: 4,
  },
  metricCardValDark: {
    fontSize: 26,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 4,
  },
  metricCardValAmber: {
    fontSize: 26,
    fontWeight: '900',
    color: '#D97706',
    marginBottom: 4,
  },
  metricCardSub: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  metricCardSubBlue: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '700',
  },
  metricCardSubAmber: {
    fontSize: 12,
    color: '#D97706',
    fontWeight: '700',
  },
  metricIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divBreakdownCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  divIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divBreakdownLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#4B5563',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  divBreakdownVal: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
  },
  div1Badge: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  div1BadgeText: {
    color: '#1D4ED8',
    fontSize: 11,
    fontWeight: '800',
  },
  div2Badge: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  div2BadgeText: {
    color: '#4F46E5',
    fontSize: 11,
    fontWeight: '800',
  },
  alertSubtitle: {
    fontSize: 12,
    color: '#92400E',
    marginBottom: 8,
  },
  alertLink: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563EB',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFF',
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  requestCard: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 12,
  },
  requestTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  requestSubtitle: {
    fontSize: 12,
    color: '#4B5563',
    marginBottom: 6,
  },
  changeDetailsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 6,
  },
  oldValText: {
    fontSize: 12,
    color: '#EF4444',
  },
  newValText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
  },
  requestReason: {
    fontSize: 11,
    color: '#6B7280',
    fontStyle: 'italic',
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 6,
  },
  rejectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  rejectText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '700',
  },
  approveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#D1FAE5',
    borderWidth: 1,
    borderColor: '#6EE7B7',
  },
  approveText: {
    color: '#059669',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyContainer: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 8,
    color: '#6B7280',
    fontSize: 14,
  },
  processingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* EMPLOYEE DASHBOARD STYLES */
  employeeDashboardWrapper: {
    width: '100%',
  },
  empHeroCard: {
    backgroundColor: '#1D4ED8',
    borderRadius: 20,
    padding: 22,
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 16,
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  empGreetingTag: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.75)',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  empGreetingName: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 4,
    marginBottom: 6,
  },
  empGreetingSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.85)',
    marginBottom: 14,
  },
  empAddBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  empAddBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#2563EB',
  },
  empMetricsContainer: {
    width: '100%',
  },
  empMetricCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  empCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
  },
  empCardValBlue: {
    fontSize: 26,
    fontWeight: '900',
    color: '#1E40AF',
    marginVertical: 3,
  },
  empCardSubBlue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },
  empCardValDark: {
    fontSize: 26,
    fontWeight: '900',
    color: '#111827',
    marginVertical: 3,
  },
  empCardSubGray: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  empCardValIndigo: {
    fontSize: 26,
    fontWeight: '900',
    color: '#4F46E5',
    marginVertical: 3,
  },
  empCardValAmber: {
    fontSize: 26,
    fontWeight: '900',
    color: '#D97706',
    marginVertical: 3,
  },
  empCardSubAmber: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D97706',
  },
  empIconBox: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
