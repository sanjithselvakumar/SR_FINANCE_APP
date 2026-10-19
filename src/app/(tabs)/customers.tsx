import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator, Platform, Modal, Alert, ScrollView } from 'react-native';
import { useFinance } from '@/context/FinanceContext';
import { useAuth } from '@/context/AuthContext';
import { FontAwesome5, MaterialIcons, Feather } from '@expo/vector-icons';
import { updateCustomerApi, createCustomerApi, deleteCustomerApi, createLoanApi } from '@/api/api';
import { Dropdown } from '@/components/Dropdown';

const formatCurrency = (amount: number) => '₹' + Number(amount).toLocaleString('en-IN');

export default function CustomersScreen() {
  const { user } = useAuth();
  const { customers, loans, employees, collections, refreshAllData } = useFinance();
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<string | null>(null);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedHistoryCustomer, setSelectedHistoryCustomer] = useState<any>(null);
  const [isHistoryModalVisible, setIsHistoryModalVisible] = useState(false);

  const handleCustomerPress = (customer: any) => {
    if (isAdmin) {
      setSelectedHistoryCustomer(customer);
      setIsHistoryModalVisible(true);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshAllData();
    setIsRefreshing(false);
  };

  const getCustomerLoanTotal = (customerId: string) => {
    if (!loans || loans.length === 0) return 0;
    const custLoans = loans.filter((loan: any) => loan.customerCode === customerId || String(loan.customerId) === String(customerId));
    if (custLoans.length === 0) return 0;
    return custLoans.reduce((sum: number, loan: any) => {
      if (loan.remainingBalance !== undefined) {
        return sum + Number(loan.remainingBalance);
      }
      const tot = Number(loan.totalPayable || loan.totalAmount || loan.amount || 0);
      if (tot > 0) return sum + tot;
      const p = Number(loan.principalAmount || loan.initialAmount || 0);
      const i = Number(loan.interestAmount || 0);
      return sum + p + i;
    }, 0);
  };

  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDivision, setEditDivision] = useState('DIV1');
  const [editAddress, setEditAddress] = useState('');
  const [editAssignedEmployeeId, setEditAssignedEmployeeId] = useState('');
  const [editLoanAmount, setEditLoanAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleEditDivisionChange = (div: string) => {
    setEditDivision(div);
    const currentEmp = employees?.find((e: any) => e.id === editAssignedEmployeeId);
    if (!currentEmp || currentEmp.division !== div) {
      const divEmp = employees?.find((e: any) => e.division === div);
      if (divEmp) {
        setEditAssignedEmployeeId(divEmp.id);
      } else {
        setEditAssignedEmployeeId('');
      }
    }
  };

  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [addCustomerId, setAddCustomerId] = useState('');
  const [addName, setAddName] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addDivision, setAddDivision] = useState('DIV1');
  const [addAddress, setAddAddress] = useState('');
  const [addAssignedEmployeeId, setAddAssignedEmployeeId] = useState('');
  const [addInitialAmount, setAddInitialAmount] = useState('');
  const [addInterestAmount, setAddInterestAmount] = useState('');
  const [addTotalAmount, setAddTotalAmount] = useState('');

  const handleAddInitialAmountChange = (val: string) => {
    setAddInitialAmount(val);
    const p = parseFloat(val) || 0;
    const i = parseFloat(addInterestAmount) || 0;
    if (val === '' && addInterestAmount === '') {
      setAddTotalAmount('');
    } else {
      setAddTotalAmount(String(p + i));
    }
  };

  const handleAddInterestAmountChange = (val: string) => {
    setAddInterestAmount(val);
    const p = parseFloat(addInitialAmount) || 0;
    const i = parseFloat(val) || 0;
    if (addInitialAmount === '' && val === '') {
      setAddTotalAmount('');
    } else {
      setAddTotalAmount(String(p + i));
    }
  };

  const handleAddTotalAmountChange = (val: string) => {
    setAddTotalAmount(val);
    const t = parseFloat(val) || 0;
    const p = parseFloat(addInitialAmount) || 0;
    if (val !== '' && p > 0 && t >= p) {
      setAddInterestAmount(String(t - p));
    }
  };

  // Auto-assign employee when Add division changes
  const handleAddDivisionChange = (div: string) => {
    setAddDivision(div);
    const divEmp = employees.find((e: any) => e.division === div);
    if (divEmp) {
      setAddAssignedEmployeeId(divEmp.id);
    } else {
      setAddAssignedEmployeeId('');
    }
  };

  const handleOpenAddModal = () => {
    setAddCustomerId('');
    setAddName('');
    setAddPhone('');
    setAddAddress('');
    setAddInitialAmount('');
    setAddInterestAmount('');
    setAddTotalAmount('');
    handleAddDivisionChange('DIV1'); // Set default division and auto-assign
    setIsAddModalVisible(true);
  };

  const handleAddCustomer = async () => {
    if (!addCustomerId || !addName || !addPhone) {
      Alert.alert('Validation Error', 'Customer ID, Name, and Phone number are required.');
      return;
    }
    setIsSubmitting(true);
    try {
      const finalTotal = addTotalAmount || addInitialAmount;
      const result = await createCustomerApi({
        action: 'create',
        customerId: addCustomerId,
        name: addName,
        customerName: addName,
        phone: addPhone,
        mobile: addPhone,
        address: addAddress,
        location: addAddress,
        loanAmount: finalTotal,
        initialAmount: addInitialAmount,
        interestAmount: addInterestAmount,
        totalAmount: finalTotal,
        assignedEmployeeId: addAssignedEmployeeId,
        divisionId: addDivision.replace('DIV', '')
      });
      if (result?.success) {
        if (finalTotal && !isNaN(Number(finalTotal)) && Number(finalTotal) > 0) {
          try {
            await createLoanApi({
              action: 'create',
              customerId: addCustomerId,
              amount: finalTotal,
              principalAmount: addInitialAmount || finalTotal,
              interestAmount: addInterestAmount || '0',
              totalAmount: finalTotal,
              divisionId: addDivision.replace('DIV', ''),
              assignedEmployeeId: addAssignedEmployeeId
            });
          } catch(e) {
            console.error("Failed to create loan", e);
          }
        }
        Alert.alert('Success', 'Customer added successfully');
        setIsAddModalVisible(false);
        refreshAllData();
      } else {
        Alert.alert('Error', result?.message || 'Failed to add customer');
      }
    } catch (error: any) {
      console.error(error);
      const errDetails = error.response?.data ? JSON.stringify(error.response.data) : error.message;
      Alert.alert('Error details', errDetails);
    } finally {
      setIsSubmitting(false);
    }
  };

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

  const handleEditPress = (item: any) => {
    setEditingCustomer(item);
    setEditName(item.name || item.customerName || '');
    setEditPhone(item.phone || item.mobile || '');
    setEditDivision(item.division || 'DIV1');
    setEditAddress(item.address || item.location || '');
    setEditAssignedEmployeeId(item.assignedEmployeeId || '');
    setEditLoanAmount(String(getCustomerLoanTotal(item.customerId) || ''));
    setIsEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!editName || !editPhone) {
      Alert.alert('Validation Error', 'Name and phone number are required.');
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await updateCustomerApi({
        id: editingCustomer.rawId || editingCustomer.id,
        customerId: editingCustomer.customerId,
        name: editName,
        phone: editPhone,
        address: editAddress,
        loanAmount: editLoanAmount,
        assignedEmployeeId: editAssignedEmployeeId,
        divisionId: editDivision.replace('DIV', '')
      });
      if (result?.success) {
        Alert.alert('Success', 'Customer updated successfully');
        setIsEditModalVisible(false);
        refreshAllData();
      } else {
        Alert.alert('Error', result?.message || 'Failed to update customer');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'An error occurred while updating.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredCustomers = customers.filter((c: any) => {
    const matchesSearch = 
      String(c.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
      String(c.customerId || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(c.phone || '').includes(searchQuery);
    const matchesDivision = !selectedDivision || 
      c.division === selectedDivision ||
      (selectedDivision === 'DIV1' && (c.division === 'Division 1' || String(c.divisionId) === '1')) ||
      (selectedDivision === 'DIV2' && (c.division === 'Division 2' || String(c.divisionId) === '2'));
    return matchesSearch && matchesDivision;
  });

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.card} 
      onPress={() => handleCustomerPress(item)}
      activeOpacity={isAdmin ? 0.7 : 1}
    >
      <View style={styles.cardTopRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.customerName}>{item.name}</Text>
          <Text style={styles.customerId}>{item.customerId}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 10, color: '#6B7280', fontWeight: '600', marginBottom: 2 }}>TOTAL LOAN</Text>
          <Text style={styles.amount}>
            {formatCurrency(
              getCustomerLoanTotal(item.customerId) || 
              Number(item.totalAmount || item.loanAmount || (Number(item.initialAmount || 0) + Number(item.interestAmount || 0))) || 
              0
            )}
          </Text>
        </View>
      </View>
      
      <View style={styles.phoneRow}>
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
          <Feather name="phone" size={14} color="#4B5563" style={{marginRight: 8}} />
          <Text style={styles.phoneText}>{item.phone || 'N/A'}</Text>
        </View>
        <View style={styles.divPill}>
          <Text style={styles.divPillText}>{item.division || 'Division 1'}</Text>
        </View>
      </View>

      <View style={styles.actionRow}>
        <View style={styles.agentPill}>
          <Feather name="user" size={12} color="#4B5563" style={{marginRight: 6}} />
          <Text style={styles.agentPillText}>Agent: <Text style={styles.boldText}>{item.assignedEmployeeName || 'Unassigned'}</Text></Text>
        </View>
        {isAdmin && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={styles.removeBtn} onPress={() => handleDeleteCustomer(item)}>
              <Feather name="trash-2" size={12} color="#EF4444" style={{marginRight: 4}} />
              <Text style={styles.removeBtnText}>Remove</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.editBtn} onPress={() => handleEditPress(item)}>
              <Feather name="edit-2" size={12} color="#374151" style={{marginRight: 4}} />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.locationRow}>
        <Feather name="map-pin" size={12} color="#9CA3AF" style={{marginRight: 6}} />
        <Text style={styles.locationText}>{item.address || item.location || 'N/A'}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <Text style={styles.pageTitle}>Customers</Text>
              {isAdmin && (
                <TouchableOpacity style={styles.addBtn} onPress={handleOpenAddModal}>
                  <Text style={styles.addBtnText}>+ ADD CUSTOMER</Text>
                </TouchableOpacity>
              )}
            </View>

            {isAdmin && (
              <View style={styles.divisionRow}>
                <TouchableOpacity 
                  style={[styles.divBtn, !selectedDivision && styles.divBtnActive]}
                  onPress={() => setSelectedDivision(null)}
                >
                  <Text style={[styles.divBtnText, !selectedDivision && styles.divBtnTextActive]}>All</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.divBtn, selectedDivision === 'DIV1' && styles.divBtnActive]}
                  onPress={() => setSelectedDivision('DIV1')}
                >
                  <Text style={[styles.divBtnText, selectedDivision === 'DIV1' && styles.divBtnTextActive]}>Division 1</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.divBtn, selectedDivision === 'DIV2' && styles.divBtnActive]}
                  onPress={() => setSelectedDivision('DIV2')}
                >
                  <Text style={[styles.divBtnText, selectedDivision === 'DIV2' && styles.divBtnTextActive]}>Division 2</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.searchContainer}>
              <Feather name="search" size={18} color="#9CA3AF" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search customer name or ID (e.g. CUS001)"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>
          </>
        }
        data={filteredCustomers}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.listContainer}
        onRefresh={handleRefresh}
        refreshing={isRefreshing}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No customers found.</Text>
          </View>
        }
      />

      <Modal visible={isEditModalVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Customer</Text>
            
            <Text style={styles.formLabel}>Customer Name <Text style={styles.reqStar}>*</Text></Text>
            <TextInput
              style={styles.modalInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="e.g. John Doe"
            />
            
            <Text style={styles.formLabel}>Phone Number <Text style={styles.reqStar}>*</Text></Text>
            <TextInput
              style={styles.modalInput}
              value={editPhone}
              onChangeText={setEditPhone}
              placeholder="e.g. 9876543210"
              keyboardType="phone-pad"
            />

            <Text style={styles.formLabel}>Address / Location</Text>
            <TextInput
              style={styles.modalInput}
              value={editAddress}
              onChangeText={setEditAddress}
              placeholder="e.g. Kumbakonam, Thanjavur"
            />

            <Text style={styles.formLabel}>Loan Amount</Text>
            <TextInput
              style={styles.modalInput}
              value={editLoanAmount}
              onChangeText={setEditLoanAmount}
              placeholder="e.g. 10000"
              keyboardType="numeric"
            />

            <Text style={styles.formLabel}>Assigned Agent</Text>
            <View style={styles.pickerWrapper}>
              <Dropdown
                selectedValue={editAssignedEmployeeId}
                onValueChange={(val: any) => setEditAssignedEmployeeId(val)}
                style={styles.picker}
                items={[
                  { label: '-- Unassigned --', value: '', color: '#6B7280' },
                  ...(employees || []).filter((e: any) => e.division === editDivision).map((emp: any) => ({
                    label: `${emp.name} (${emp.employeeId || emp.id})`,
                    value: emp.id,
                    color: '#1E293B'
                  }))
                ]}
              />
            </View>

            <Text style={styles.formLabel}>Division</Text>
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

      {/* ADD CUSTOMER MODAL */}
      <Modal visible={isAddModalVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 20 }} style={{ width: '100%' }}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Customer</Text>
            
            <Text style={styles.formLabel}>Customer ID <Text style={styles.reqStar}>*</Text></Text>
            <TextInput
              style={styles.modalInput}
              value={addCustomerId}
              onChangeText={setAddCustomerId}
              placeholder="e.g. CUS001"
            />
            
            <Text style={styles.formLabel}>Customer Name <Text style={styles.reqStar}>*</Text></Text>
            <TextInput
              style={styles.modalInput}
              value={addName}
              onChangeText={setAddName}
              placeholder="e.g. John Doe"
            />
            
            <Text style={styles.formLabel}>Phone Number <Text style={styles.reqStar}>*</Text></Text>
            <TextInput
              style={styles.modalInput}
              value={addPhone}
              onChangeText={setAddPhone}
              placeholder="e.g. 9876543210"
              keyboardType="phone-pad"
            />

            <Text style={styles.formLabel}>Address / Location</Text>
            <TextInput
              style={styles.modalInput}
              value={addAddress}
              onChangeText={setAddAddress}
              placeholder="e.g. Kumbakonam, Thanjavur"
            />

            <Text style={styles.formLabel}>Division</Text>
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

            <View style={styles.loanBox}>
              <Text style={styles.loanBoxTitle}>Loan Details (Optional)</Text>
              
              <Text style={styles.formLabel}>Initial Amount (₹)</Text>
              <TextInput
                style={styles.modalInput}
                value={addInitialAmount}
                onChangeText={handleAddInitialAmountChange}
                placeholder="e.g. 10000"
                keyboardType="numeric"
              />

              <Text style={styles.formLabel}>Interest Amount (₹)</Text>
              <TextInput
                style={styles.modalInput}
                value={addInterestAmount}
                onChangeText={handleAddInterestAmountChange}
                placeholder="e.g. 1000"
                keyboardType="numeric"
              />

              <Text style={styles.formLabel}>Total Amount (₹)</Text>
              <TextInput
                style={styles.modalInputHighlight}
                value={addTotalAmount}
                onChangeText={handleAddTotalAmountChange}
                placeholder="Auto-calculated (e.g. 11000)"
                keyboardType="numeric"
              />
            </View>

            <Text style={styles.formLabel}>Assigned Agent</Text>
            <View style={styles.pickerWrapper}>
              <Dropdown
                selectedValue={addAssignedEmployeeId}
                onValueChange={(val: any) => setAddAssignedEmployeeId(val)}
                style={styles.picker}
                items={[
                  { label: '-- Unassigned --', value: '', color: '#6B7280' },
                  ...(employees || []).filter((e: any) => e.division === addDivision).map((emp: any) => ({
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
                    <Feather name="save" size={16} color="#FFF" style={{marginRight: 6}} />
                    <Text style={styles.btnSaveText}>Save</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
          </ScrollView>
        </View>
      </Modal>

      {/* HISTORY MODAL */}
      <Modal visible={isHistoryModalVisible} transparent={true} animationType="slide">
        <View style={styles.historyModalOverlay}>
          <View style={styles.historyModalContent}>
            <View style={styles.historyModalHeader}>
              <Text style={styles.historyModalTitle}>Payment History</Text>
              <TouchableOpacity onPress={() => setIsHistoryModalVisible(false)}>
                <Feather name="x" size={24} color="#4B5563" />
              </TouchableOpacity>
            </View>
            <Text style={styles.historyCustomerName}>
              {selectedHistoryCustomer?.name} ({selectedHistoryCustomer?.customerId})
            </Text>
            
            <View style={styles.tableHeader}>
              <Text style={[styles.tableCell, styles.tableHeaderCell, { flex: 2 }]}>Date</Text>
              <Text style={[styles.tableCell, styles.tableHeaderCell, { flex: 2 }]}>Method</Text>
              <Text style={[styles.tableCell, styles.tableHeaderCell, { flex: 2 }]}>Agent</Text>
              <Text style={[styles.tableCell, styles.tableHeaderCell, { flex: 2, textAlign: 'right' }]}>Amount</Text>
            </View>
            
            <FlatList
              data={collections?.filter((c: any) => c.customerId === selectedHistoryCustomer?.customerId || String(c.customerId) === String(selectedHistoryCustomer?.id)).sort((a: any, b: any) => new Date(b.collectionDate).getTime() - new Date(a.collectionDate).getTime()) || []}
              keyExtractor={(item: any, index) => item.id?.toString() || index.toString()}
              renderItem={({ item }) => (
                <View style={styles.tableRow}>
                  <Text style={[styles.tableCell, { flex: 2 }]}>{item.collectionDate}</Text>
                  <Text style={[styles.tableCell, { flex: 2 }]}>{item.paymentMethod || 'Cash'}</Text>
                  <Text style={[styles.tableCell, { flex: 2 }]}>{item.employeeName || 'Unknown'}</Text>
                  <Text style={[styles.tableCell, styles.amountCell, { flex: 2, textAlign: 'right' }]}>{formatCurrency(item.amount)}</Text>
                </View>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyHistoryText}>No payments recorded yet.</Text>
              }
            />
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  addBtn: {
    backgroundColor: '#3B82F6',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  addBtnText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 12,
  },
  divisionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 10,
  },
  divBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#374151',
    backgroundColor: '#FFF',
  },
  divBtnActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  divBtnText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  divBtnTextActive: {
    color: '#FFF',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    marginHorizontal: 20,
    paddingHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    marginBottom: 24,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 44,
    fontSize: 14,
  },
  listContainer: {
    paddingBottom: 80,
  },
  card: {
    backgroundColor: '#FFF',
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  customerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  customerId: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B82F6',
  },
  amount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#059669',
    marginBottom: 0,
  },
  divPill: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  divPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#059669',
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  phoneText: {
    fontSize: 13,
    color: '#4B5563',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  agentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  agentPillText: {
    fontSize: 12,
    color: '#4B5563',
  },
  boldText: {
    fontWeight: '600',
    color: '#111827',
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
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
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
  },
  editBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#374151',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    fontSize: 12,
    color: '#9CA3AF',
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFF',
    width: '85%',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 20,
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
  modalInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#F9FAFB',
    marginBottom: 16,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    overflow: 'hidden',
    marginBottom: 16,
  },
  picker: {
    height: 44,
    width: '100%',
    color: '#0F172A',
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  divisionSelectRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  divSelectBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
  },
  divSelectBtnActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#4F46E5',
  },
  divSelectBtnText: {
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '500',
  },
  divSelectBtnTextActive: {
    color: '#4F46E5',
    fontWeight: '700',
  },
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  btnCancel: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFF',
  },
  btnCancelText: {
    color: '#374151',
    fontWeight: '600',
  },
  btnSave: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  btnSaveText: {
    color: '#FFF',
    fontWeight: '600',
  },
  loanBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  loanBoxTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 12,
  },
  modalInputHighlight: {
    borderWidth: 1,
    borderColor: '#3B82F6',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    fontWeight: '700',
    color: '#1D4ED8',
    backgroundColor: '#EFF6FF',
    marginBottom: 16,
  },
  historyModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  historyModalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  historyModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  historyModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  historyCustomerName: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  tableHeaderCell: {
    fontWeight: '700',
    color: '#374151',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tableCell: {
    fontSize: 12,
    color: '#4B5563',
  },
  amountCell: {
    fontWeight: '700',
    color: '#059669',
  }
});
