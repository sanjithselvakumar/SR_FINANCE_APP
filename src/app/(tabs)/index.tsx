import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const formatCurrency = (amount: number) => {
  return '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

export default function DashboardScreen() {
  const { user, logoutSession } = useAuth();
  const { customers, collections, employees, changeRequests, refreshAllData, isLoading } = useFinance();
  const router = useRouter();
  
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAllData();
    setRefreshing(false);
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const todaysCollectionTotal = collections
    .filter((col: any) => col.collectionDate === todayStr)
    .reduce((sum: number, col: any) => sum + Number(col.amount || 0), 0);

  const totalCustomersCount = customers.length;
  const activeEmployeesCount = employees.filter((e: any) => e.status === 'Active').length;
  const pendingRequestsCount = changeRequests.filter((cr: any) => cr.status === 'pending').length;

  const div1CollectionTotal = collections
    .filter((col: any) => col.division === 'DIV1')
    .reduce((sum: number, col: any) => sum + Number(col.amount || 0), 0);

  const div2CollectionTotal = collections
    .filter((col: any) => col.division === 'DIV2')
    .reduce((sum: number, col: any) => sum + Number(col.amount || 0), 0);

  const isAdmin = user?.role === 'ADMIN';

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing || isLoading} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome {user?.name || (isAdmin ? 'Admin' : 'Employee')} 👋</Text>
          <Text style={styles.subtitle}>Business Overview & Dashboard Control</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logoutSession}>
          <MaterialIcons name="logout" size={20} color="#E11D48" />
        </TouchableOpacity>
      </View>

      <View style={styles.cardsContainer}>
        {/* Today's Collection */}
        <TouchableOpacity style={[styles.card, { borderLeftColor: '#10B981', borderLeftWidth: 4 }]} onPress={() => router.push('/(tabs)/collections')}>
          <View>
            <Text style={styles.cardLabel}>TODAY'S COLLECTION</Text>
            <Text style={[styles.cardValue, { color: '#10B981' }]}>{formatCurrency(todaysCollectionTotal)}</Text>
            <Text style={styles.cardSubtext}>Live Daily Total</Text>
          </View>
          <View style={[styles.iconContainer, { backgroundColor: '#D1FAE5' }]}>
            <MaterialIcons name="event-available" size={28} color="#10B981" />
          </View>
        </TouchableOpacity>

        {/* Customers */}
        <TouchableOpacity style={[styles.card, { borderLeftColor: '#3B82F6', borderLeftWidth: 4 }]} onPress={() => router.push('/(tabs)/customers')}>
          <View>
            <Text style={styles.cardLabel}>CUSTOMERS</Text>
            <Text style={styles.cardValue}>{totalCustomersCount}</Text>
            <Text style={[styles.cardSubtext, { color: '#3B82F6' }]}>Active Portfolio</Text>
          </View>
          <View style={[styles.iconContainer, { backgroundColor: '#DBEAFE' }]}>
            <FontAwesome5 name="users" size={22} color="#3B82F6" />
          </View>
        </TouchableOpacity>

        {/* Employees */}
        {isAdmin && (
          <TouchableOpacity style={[styles.card, { borderLeftColor: '#6366F1', borderLeftWidth: 4 }]} onPress={() => {}}>
            <View>
              <Text style={styles.cardLabel}>EMPLOYEES</Text>
              <Text style={styles.cardValue}>{activeEmployeesCount}</Text>
              <Text style={styles.cardSubtext}>Staff assigned</Text>
            </View>
            <View style={[styles.iconContainer, { backgroundColor: '#E0E7FF' }]}>
              <FontAwesome5 name="user-check" size={20} color="#6366F1" />
            </View>
          </TouchableOpacity>
        )}

        {/* Pending Requests */}
        {isAdmin && (
          <TouchableOpacity style={[styles.card, { borderLeftColor: '#F59E0B', borderLeftWidth: 4 }]} onPress={() => {}}>
            <View>
              <Text style={styles.cardLabel}>PENDING REQUESTS</Text>
              <Text style={[styles.cardValue, { color: '#F59E0B' }]}>{pendingRequestsCount}</Text>
              <Text style={styles.cardSubtext}>Requires Review</Text>
            </View>
            <View style={[styles.iconContainer, { backgroundColor: '#FEF3C7' }]}>
              <MaterialIcons name="edit-document" size={28} color="#F59E0B" />
            </View>
          </TouchableOpacity>
        )}
      </View>

      {isAdmin && (
        <View style={styles.divisionContainer}>
          <View style={styles.divCard}>
            <View style={styles.divHeader}>
              <View style={[styles.divIcon, { backgroundColor: '#DBEAFE' }]}>
                <FontAwesome5 name="building" size={16} color="#3B82F6" />
              </View>
              <Text style={styles.divBadge}>Division 1</Text>
            </View>
            <Text style={styles.divLabel}>DIV 1 COLLECTION</Text>
            <Text style={styles.divValue}>{formatCurrency(div1CollectionTotal)}</Text>
          </View>

          <View style={styles.divCard}>
            <View style={styles.divHeader}>
              <View style={[styles.divIcon, { backgroundColor: '#E0E7FF' }]}>
                <FontAwesome5 name="building" size={16} color="#6366F1" />
              </View>
              <Text style={[styles.divBadge, { backgroundColor: '#E0E7FF', color: '#4338CA', borderColor: '#C7D2FE' }]}>Division 2</Text>
            </View>
            <Text style={styles.divLabel}>DIV 2 COLLECTION</Text>
            <Text style={styles.divValue}>{formatCurrency(div2CollectionTotal)}</Text>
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
    backgroundColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 20,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  greeting: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    fontWeight: '600',
  },
  logoutBtn: {
    padding: 10,
    backgroundColor: '#FFE4E6',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  cardsContainer: {
    padding: 16,
    gap: 12,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 0.5,
  },
  cardValue: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 4,
  },
  cardSubtext: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
    marginTop: 4,
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divisionContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
  },
  divCard: {
    flex: 1,
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  divHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  divIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divBadge: {
    fontSize: 10,
    fontWeight: 'bold',
    backgroundColor: '#DBEAFE',
    color: '#1D4ED8',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    overflow: 'hidden',
  },
  divLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 0.5,
  },
  divValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 4,
  }
});
