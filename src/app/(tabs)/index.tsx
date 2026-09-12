import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Platform, Alert } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { MaterialIcons, FontAwesome5, Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const formatCurrency = (amount: number) => {
  return '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

export default function DashboardScreen() {
  const { user, logoutSession } = useAuth();
  const { customers, collections, employees, changeRequests, refreshAllData, isLoading } = useFinance();
  const router = useRouter();
  
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDivision, setSelectedDivision] = useState<string | null>(null);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAllData();
    setRefreshing(false);
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const todaysCollectionTotal = collections
    .filter((col: any) => col.collectionDate === todayStr && (!selectedDivision || col.division === selectedDivision))
    .reduce((sum: number, col: any) => sum + Number(col.amount || 0), 0);

  const totalCustomersCount = customers.filter((c: any) => !selectedDivision || c.division === selectedDivision).length;
  const activeEmployeesCount = employees.filter((e: any) => e.status === 'Active' && (!selectedDivision || e.division === selectedDivision)).length;
  const pendingRequestsCount = changeRequests.filter((cr: any) => cr.status === 'pending' && (!selectedDivision || cr.division === selectedDivision)).length;

  const isAdmin = user?.role === 'ADMIN';

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Welcome Section */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.greeting}>Welcome Admin 👋</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logoutSession}>
          <Feather name="log-out" size={16} color="#E11D48" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
      
      <View style={styles.divider} />



      {/* Summary Cards Grid */}
      <View style={styles.gridContainer}>
        {/* Today's Collection */}
        <TouchableOpacity style={styles.gridCard} onPress={() => router.push('/(tabs)/collections')}>
          <View style={styles.cardTopRow}>
            <Text style={styles.cardLabel}>Today's Collection</Text>
            <View style={[styles.iconContainer, { backgroundColor: '#D1FAE5' }]}>
              <FontAwesome5 name="money-bill-wave" size={12} color="#10B981" />
            </View>
          </View>
          <Text style={styles.cardValue}>{formatCurrency(todaysCollectionTotal)}</Text>
        </TouchableOpacity>

        {/* Employees */}
        {isAdmin && (
          <TouchableOpacity style={styles.gridCard} onPress={() => router.push('/(tabs)/loans')}>
            <View style={styles.cardTopRow}>
              <Text style={styles.cardLabel}>Employees</Text>
              <View style={[styles.iconContainer, { backgroundColor: '#E0E7FF' }]}>
                <FontAwesome5 name="users" size={12} color="#4F46E5" />
              </View>
            </View>
            <Text style={styles.cardValue}>{activeEmployeesCount}</Text>
          </TouchableOpacity>
        )}

        {/* Customers */}
        <TouchableOpacity style={styles.gridCard} onPress={() => router.push('/(tabs)/customers')}>
          <View style={styles.cardTopRow}>
            <Text style={styles.cardLabel}>Customers</Text>
            <View style={[styles.iconContainer, { backgroundColor: '#EFF6FF' }]}>
              <FontAwesome5 name="store" size={12} color="#3B82F6" />
            </View>
          </View>
          <Text style={styles.cardValue}>{totalCustomersCount}</Text>
        </TouchableOpacity>

        {/* Pending Requests */}
        {isAdmin && (
          <TouchableOpacity style={styles.gridCard} onPress={() => Platform.OS === 'web' ? window.alert('This feature is coming soon!') : Alert.alert('Pending Requests', 'This feature is coming soon!')}>
            <View style={styles.cardTopRow}>
              <Text style={styles.cardLabel}>Pending Requests</Text>
              <View style={[styles.iconContainer, { backgroundColor: '#FEF3C7' }]}>
                <Feather name="alert-circle" size={14} color="#D97706" />
              </View>
            </View>
            <Text style={styles.cardValue}>{pendingRequestsCount}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Alert Banner */}
      {isAdmin && (
        <View style={styles.alertBanner}>
          <View style={styles.alertIconCircle}>
            <MaterialIcons name="notifications-active" size={18} color="#FFF" />
          </View>
          <View style={styles.alertContent}>
            <Text style={styles.alertTitle}>{pendingRequestsCount} Pending Customer Change Requests (All)</Text>
            <Text style={styles.alertSubtitle}>Tap to review, approve, or reject employee requests</Text>
            <TouchableOpacity onPress={() => Platform.OS === 'web' ? window.alert('This feature is coming soon!') : Alert.alert('Pending Requests', 'This feature is coming soon!')}>
              <Text style={styles.alertLink}>Review ➔</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 16,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 4,
  },
  logoutText: {
    color: '#E11D48',
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 6,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    width: '100%',
  },
  filterSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  filterLabel: {
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '500',
    marginRight: 12,
  },
  filterPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#374151',
  },
  pillActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  pillText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  pillTextActive: {
    color: '#FFF',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
    justifyContent: 'space-between',
  },
  gridCard: {
    width: '48%',
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#4B5563',
    flex: 1,
    marginRight: 8,
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  alertBanner: {
    flexDirection: 'row',
    backgroundColor: '#FFFBEB',
    marginHorizontal: 14,
    marginTop: 8,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  alertIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#92400E',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#92400E',
    marginBottom: 4,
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
});
