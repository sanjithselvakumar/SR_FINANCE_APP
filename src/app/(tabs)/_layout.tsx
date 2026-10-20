import { Tabs, router } from 'expo-router';
import { MaterialIcons, FontAwesome5, Feather } from '@expo/vector-icons';
import { View, Image, Text, Platform, TouchableOpacity, Alert, Modal, FlatList, ActivityIndicator, StyleSheet } from 'react-native';
import { useFinance } from '@/context/FinanceContext';
import { useAuth } from '@/context/AuthContext';
import { approveChangeRequestApi, rejectChangeRequestApi } from '@/api/api';
import React, { useState } from 'react';

export default function TabLayout() {
  const { changeRequests, refreshAllData } = useFinance();
  const { user, logoutSession } = useAuth();
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const pendingRequests = changeRequests?.filter((cr: any) => cr.status === 'pending') || [];
  const pendingRequestsCount = pendingRequests.length;

  const [isRequestsModalVisible, setIsRequestsModalVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleBellPress = () => {
    setIsRequestsModalVisible(true);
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

  const renderHeader = () => (
    <View style={{
      height: Platform.OS === 'web' ? 70 : 100,
      paddingTop: Platform.OS === 'web' ? 10 : 45,
      paddingHorizontal: 16,
      paddingBottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: '#FFF',
      borderBottomWidth: 1,
      borderBottomColor: '#E5E7EB'
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Image source={require('../../../assets/images/sr-logo.png')} style={{ width: 40, height: 40, marginRight: 8 }} resizeMode="contain" />
        <Text style={{ fontSize: 16, fontWeight: '800', color: '#1F2937' }}>SR FINANCE</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <TouchableOpacity onPress={handleBellPress} style={{ position: 'relative', width: 38, height: 38, borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF' }}>
           <Feather name="bell" size={17} color="#4B5563" />
           {pendingRequestsCount > 0 && (
             <View style={{ position: 'absolute', top: -3, right: -3, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: '#EF4444', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
               <Text style={{ color: '#FFF', fontSize: 9, fontWeight: 'bold' }}>{pendingRequestsCount}</Text>
             </View>
           )}
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => router.push('/(tabs)/profile')} 
          style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: '#3B82F6', overflow: 'hidden' }}
          activeOpacity={0.8}
        >
           <Image source={{ uri: user?.avatar || user?.photo || 'https://i.pravatar.cc/100?img=11' }} style={{ width: 34, height: 34, borderRadius: 17 }} />
        </TouchableOpacity>
        <TouchableOpacity onPress={handleLogout} style={{ width: 38, height: 38, borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF' }}>
           <Feather name="log-out" size={16} color="#6B7280" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <>
    <Tabs
      screenOptions={{
        headerShown: true,
        header: renderHeader,
        tabBarActiveTintColor: '#2563EB',
        tabBarInactiveTintColor: '#6B7280',
        tabBarStyle: { 
          height: Platform.select({ ios: 85, default: 70 }), 
          paddingBottom: Platform.select({ ios: 25, default: 10 }), 
          paddingTop: 5, 
          backgroundColor: '#FFF' 
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => <Feather name="grid" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="collections"
        options={{
          title: 'Collections',
          tabBarIcon: ({ color }) => <MaterialIcons name="receipt-long" size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="add-collection"
        options={{
          title: '',
          tabBarLabel: () => null,
          tabBarButton: () => (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Add Collection"
              style={{
                top: Platform.OS === 'ios' ? -14 : -10,
                justifyContent: 'center',
                alignItems: 'center',
                flex: 1,
              }}
              activeOpacity={0.85}
              onPress={() => router.push('/(tabs)/add-collection')}
            >
              <View style={{
                width: 50,
                height: 50,
                borderRadius: 25,
                backgroundColor: '#2563EB',
                justifyContent: 'center',
                alignItems: 'center',
                shadowColor: '#2563EB',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.35,
                shadowRadius: 6,
                elevation: 6,
                borderWidth: 3,
                borderColor: '#FFFFFF',
              }}>
                <Feather name="plus" size={26} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          ),
        }}
      />
      <Tabs.Screen
        name="customers"
        options={{
          title: 'Customers',
          tabBarIcon: ({ color }) => <Feather name="users" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="employees"
        options={{
          href: isAdmin ? '/(tabs)/employees' : null,
          title: 'Employees',
          tabBarIcon: ({ color }) => <Feather name="user-check" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="requests"
        options={{
          href: !isAdmin ? '/(tabs)/requests' : null,
          title: 'Requests',
          tabBarIcon: ({ color }) => <Feather name="file-text" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          href: null,
          title: 'Profile',
        }}
      />
    </Tabs>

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
                  <Text style={styles.requestTitle}>{item.employeeName || 'Employee'} - {item.requestType || 'Change Request'}</Text>
                  <Text style={styles.requestSubtitle}>Customer: {item.customerName || item.customerId || 'N/A'}</Text>
                  {item.details && <Text style={styles.requestDetails}>{item.details}</Text>}
                  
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
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  requestCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  requestTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  requestSubtitle: {
    fontSize: 13,
    color: '#4B5563',
    marginBottom: 8,
  },
  requestDetails: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  rejectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  rejectText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#EF4444',
  },
  approveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#6EE7B7',
  },
  approveText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    color: '#9CA3AF',
  },
  processingOverlay: {
    ...(StyleSheet.absoluteFill as any),
    backgroundColor: 'rgba(255,255,255,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
  }
});
