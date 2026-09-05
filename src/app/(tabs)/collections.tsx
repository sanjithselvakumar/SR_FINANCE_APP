import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { useFinance } from '@/context/FinanceContext';
import { FontAwesome5, MaterialIcons } from '@expo/vector-icons';

const formatCurrency = (amount: number) => '₹' + Number(amount).toLocaleString('en-IN');

export default function CollectionsScreen() {
  const { collections, isLoading, refreshAllData } = useFinance();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCollections = collections.filter((c: any) => 
    c.customerId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.collectionId?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.collectionInfo}>
          <View style={styles.iconBox}>
            <MaterialIcons name="account-balance-wallet" size={20} color="#10B981" />
          </View>
          <View>
            <Text style={styles.customerName}>{item.customerName || item.customerId}</Text>
            <Text style={styles.collectionId}>{item.collectionId}</Text>
          </View>
        </View>
        <View style={{alignItems: 'flex-end'}}>
           <Text style={styles.amount}>{formatCurrency(item.amount)}</Text>
           <View style={styles.statusBadge}>
             <Text style={styles.statusText}>{item.paymentMethod || 'Cash'}</Text>
           </View>
        </View>
      </View>
      
      <View style={styles.divider} />
      
      <View style={styles.cardDetails}>
        <View style={styles.detailRow}>
          <MaterialIcons name="event" size={16} color="#6B7280" />
          <Text style={styles.detailText}>{item.collectionDate}</Text>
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
          placeholder="Search collections..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {isLoading && !collections.length ? (
        <ActivityIndicator size="large" color="#10B981" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={filteredCollections}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          onRefresh={refreshAllData}
          refreshing={isLoading}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialIcons name="receipt-long" size={48} color="#D1D5DB" />
              <Text style={styles.emptyText}>No collections found.</Text>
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
  collectionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  customerName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  collectionId: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10B981',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    marginTop: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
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
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#10B981',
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
