import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { useFinance } from '@/context/FinanceContext';
import { FontAwesome5, MaterialIcons } from '@expo/vector-icons';

const formatCurrency = (amount: number) => '₹' + Number(amount).toLocaleString('en-IN');

export default function LoansScreen() {
  const { loans, isLoading, refreshAllData } = useFinance();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLoans = loans.filter((l: any) => 
    l.customerId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.loanNumber?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.loanInfo}>
          <View style={styles.iconBox}>
            <FontAwesome5 name="hand-holding-usd" size={18} color="#F59E0B" />
          </View>
          <View>
            <Text style={styles.customerName}>{item.customerName || item.customerId}</Text>
            <Text style={styles.loanId}>{item.loanNumber}</Text>
          </View>
        </View>
        <View style={{alignItems: 'flex-end'}}>
           <Text style={styles.amount}>{formatCurrency(item.principalAmount)}</Text>
           <View style={[styles.statusBadge, item.status === 'Active' ? styles.statusActive : styles.statusInactive]}>
             <Text style={[styles.statusText, item.status === 'Active' ? styles.statusTextActive : styles.statusTextInactive]}>
               {item.status || 'Active'}
             </Text>
           </View>
        </View>
      </View>
      
      <View style={styles.divider} />
      
      <View style={styles.cardDetails}>
        <View style={styles.detailRow}>
          <MaterialIcons name="event" size={16} color="#6B7280" />
          <Text style={styles.detailText}>{item.loanDate}</Text>
        </View>
        <View style={styles.detailRow}>
          <MaterialIcons name="percent" size={16} color="#6B7280" />
          <Text style={styles.detailText}>{item.interestRate}%</Text>
        </View>
        <View style={styles.detailRow}>
          <FontAwesome5 name="building" size={14} color="#6B7280" style={{marginLeft: 2, marginRight: 2}} />
          <Text style={styles.detailText}>{item.division || 'DIV1'}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <MaterialIcons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search loans..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {isLoading && !loans.length ? (
        <ActivityIndicator size="large" color="#F59E0B" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={filteredLoans}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          onRefresh={refreshAllData}
          refreshing={isLoading}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <FontAwesome5 name="file-invoice-dollar" size={48} color="#D1D5DB" />
              <Text style={styles.emptyText}>No loans found.</Text>
            </View>
          }
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={() => { /* Open create modal */ }}>
        <MaterialIcons name="add" size={24} color="#FFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    margin: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 48,
    fontSize: 16,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 80,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  loanInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  customerName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  loanId: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F59E0B',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 4,
  },
  statusActive: {
    backgroundColor: '#D1FAE5',
  },
  statusInactive: {
    backgroundColor: '#F3F4F6',
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  statusTextActive: {
    color: '#065F46',
  },
  statusTextInactive: {
    color: '#4B5563',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 12,
  },
  cardDetails: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    fontSize: 12,
    color: '#4B5563',
    marginLeft: 6,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F59E0B',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 5,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
  },
  emptyText: {
    marginTop: 16,
    color: '#9CA3AF',
    fontSize: 16,
  }
});
