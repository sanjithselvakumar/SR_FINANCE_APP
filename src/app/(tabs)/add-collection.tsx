import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { useFinance } from '@/context/FinanceContext';
import { useAuth } from '@/context/AuthContext';
import { Feather } from '@expo/vector-icons';
import { createCollectionApi } from '@/api/api';
import { Dropdown } from '@/components/Dropdown';
import { useRouter } from 'expo-router';

export default function AddCollectionScreen() {
  const { customers, refreshAllData } = useFinance();
  const { user } = useAuth();
  const router = useRouter();

  const [customerSearch, setCustomerSearch] = useState('');
  const [newCustomerId, setNewCustomerId] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newPaymentMethod, setNewPaymentMethod] = useState('Cash');
  const [newDivision, setNewDivision] = useState('DIV1');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredCustomers = customers.filter((c: any) => {
    const nameStr = c.name || c.customerName || '';
    const idStr = c.customerId || '';
    const phoneStr = c.phone || c.mobile || '';
    return (
      nameStr.toLowerCase().includes(customerSearch.toLowerCase()) ||
      idStr.toLowerCase().includes(customerSearch.toLowerCase()) ||
      phoneStr.includes(customerSearch)
    );
  });

  const handleAddCollection = async () => {
    if (!newCustomerId || !newAmount) {
      Alert.alert('Error', 'Please fill in all required fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      const nowIST = new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
      const istDate = new Date(nowIST);
      const formattedDate = istDate.getFullYear() + '-' + String(istDate.getMonth() + 1).padStart(2, '0') + '-' + String(istDate.getDate()).padStart(2, '0');
      const formattedTime = String(istDate.getHours()).padStart(2, '0') + ':' + String(istDate.getMinutes()).padStart(2, '0') + ':' + String(istDate.getSeconds()).padStart(2, '0');

      const result = await createCollectionApi({
        customerId: newCustomerId,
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
        setNewCustomerId('');
        setNewAmount('');
        await refreshAllData();
        router.push('/(tabs)/collections');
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

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.title}>New Collection</Text>

          <Text style={styles.formLabel}>Select Customer <Text style={styles.reqStar}>*</Text></Text>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color="#3B82F6" style={{marginRight: 8}} />
            <TextInput
              style={styles.searchInput}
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
                ...filteredCustomers.map((c: any) => ({
                  label: `${c.name || c.customerName || 'Unknown Customer'} (${c.customerId})`,
                  value: c.customerId,
                  color: '#1E293B'
                }))
              ]}
            />
          </View>
          
          <Text style={styles.formLabel}>Collection Amount (₹) <Text style={styles.reqStar}>*</Text></Text>
          <TextInput
            style={styles.amountInput}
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
                { label: 'GPay', value: 'GPay', color: '#1E293B' },
                { label: 'Daily Collection', value: 'Daily Collection', color: '#1E293B' }
              ]}
            />
          </View>

          <TouchableOpacity style={styles.btnSave} onPress={handleAddCollection} disabled={isSubmitting}>
            {isSubmitting ? <ActivityIndicator color="#FFF" size="small" /> : (
              <>
                <Feather name="save" size={18} color="#FFF" style={{marginRight: 8}} />
                <Text style={styles.btnSaveText}>Save Collection</Text>
              </>
            )}
          </TouchableOpacity>

        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 24,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  reqStar: {
    color: '#EF4444',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
    backgroundColor: '#F9FAFB',
    height: 44,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: '#111827',
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    marginBottom: 20,
    overflow: 'hidden',
  },
  pickerWrapperActive: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    marginBottom: 24,
    overflow: 'hidden',
  },
  picker: {
    height: 44,
    width: '100%',
  },
  amountInput: {
    borderWidth: 1,
    borderColor: '#C7D2FE',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    fontWeight: '600',
    backgroundColor: '#EEF2FF',
    color: '#4F46E5',
    marginBottom: 20,
  },
  btnSave: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 8,
  },
  btnSaveText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 16,
  },
});
