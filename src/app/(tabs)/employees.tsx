import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator, Platform, Alert, Modal, ScrollView } from 'react-native';
import { useFinance } from '@/context/FinanceContext';
import { useAuth } from '@/context/AuthContext';
import { FontAwesome5, MaterialIcons, Feather } from '@expo/vector-icons';
import { createEmployeeApi, updateEmployeeApi, deleteEmployeeApi, toggleEmployeeStatusApi } from '@/api/api';

export default function LoansScreen() {
  const { user } = useAuth();
  const { employees, refreshAllData } = useFinance();
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<string | null>(null);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshAllData();
    setIsRefreshing(false);
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Add Employee State
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [addEmployeeId, setAddEmployeeId] = useState('');
  const [addName, setAddName] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addDivision, setAddDivision] = useState('DIV1');
  const [addPassword, setAddPassword] = useState('');

  // Edit Employee State
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<any>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDivision, setEditDivision] = useState('DIV1');
  const [editPassword, setEditPassword] = useState('');

  const handleOpenAddModal = () => {
    setAddEmployeeId('');
    setAddName('');
    setAddEmail('');
    setAddPhone('');
    setAddDivision('DIV1');
    setAddPassword('');
    setIsAddModalVisible(true);
  };

  const handleAddEmployee = async () => {
    if (!addEmployeeId || !addName || !addPhone || !addPassword) {
      Alert.alert('Validation Error', 'Employee ID, Name, Phone, and Password are required.');
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await createEmployeeApi({
        action: 'create',
        employeeId: addEmployeeId,
        name: addName,
        employeeName: addName,
        email: addEmail,
        phone: addPhone,
        mobile: addPhone,
        password: addPassword,
        divisionId: addDivision.replace('DIV', '')
      });
      if (result?.success) {
        Alert.alert('Success', 'Employee added successfully');
        setIsAddModalVisible(false);
        refreshAllData();
      } else {
        Alert.alert('Error', result?.message || 'Failed to add employee');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'An error occurred while adding.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditPress = (item: any) => {
    setEditingEmployee(item);
    setEditName(item.employeeName || item.name || '');
    setEditEmail(item.email || '');
    setEditPhone(item.phone || item.mobile || '');
    setEditDivision(item.division || 'DIV1');
    setEditPassword('');
    setIsEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!editName || !editPhone) {
      Alert.alert('Validation Error', 'Name and Phone are required.');
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await updateEmployeeApi({
        id: editingEmployee.rawId || editingEmployee.id,
        employeeId: editingEmployee.employeeId,
        name: editName,
        employeeName: editName,
        email: editEmail,
        phone: editPhone,
        mobile: editPhone,
        password: editPassword,
        divisionId: editDivision.replace('DIV', '')
      });
      if (result?.success) {
        Alert.alert('Success', 'Employee updated successfully');
        setIsEditModalVisible(false);
        refreshAllData();
      } else {
        Alert.alert('Error', result?.message || 'Failed to update employee');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'An error occurred while updating.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteEmployee = (item: any) => {
    Alert.alert(
      'Remove Employee',
      `Are you sure you want to remove ${item.employeeName || item.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await deleteEmployeeApi(item.rawId || item.id, item.employeeId);
              if (result?.success) {
                Alert.alert('Success', 'Employee removed successfully');
                refreshAllData();
              } else {
                Alert.alert('Error', result?.message || 'Failed to remove employee');
              }
            } catch (error: any) {
              Alert.alert('Error', error.response?.data?.message || 'An error occurred while removing.');
            }
          }
        }
      ]
    );
  };

  const handleToggleStatus = (item: any) => {
    const actionName = item.status === 'Active' ? 'Block' : 'Activate';
    Alert.alert(
      `${actionName} Employee`,
      `Are you sure you want to ${actionName.toLowerCase()} ${item.employeeName || item.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: actionName, 
          style: item.status === 'Active' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              const result = await toggleEmployeeStatusApi(item.rawId || item.id, item.employeeId);
              if (result?.success) {
                Alert.alert('Success', `Employee ${actionName.toLowerCase()}d successfully`);
                refreshAllData();
              } else {
                Alert.alert('Error', result?.message || `Failed to ${actionName.toLowerCase()} employee`);
              }
            } catch (error: any) {
              Alert.alert('Error', error.response?.data?.message || `An error occurred while ${actionName.toLowerCase()}ing.`);
            }
          }
        }
      ]
    );
  };

  const filteredEmployees = employees.filter((e: any) => {
    const matchesSearch = 
      String(e.employeeName || e.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
      String(e.employeeId || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(e.email || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDivision = !selectedDivision || 
      e.division === selectedDivision ||
      (selectedDivision === 'DIV1' && (e.division === 'Division 1' || String(e.divisionId) === '1')) ||
      (selectedDivision === 'DIV2' && (e.division === 'Division 2' || String(e.divisionId) === '2'));
    return matchesSearch && matchesDivision;
  });

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardTopRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.employeeName}>{item.employeeName || item.name || 'Unknown Employee'}</Text>
          <Text style={styles.employeeId}>{item.employeeId || 'EMP000'}</Text>
          <Text style={styles.emailText}>{item.email || 'employee@srfinance.com'}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <View style={styles.divPill}>
            <Text style={styles.divPillText}>{item.division || 'Division 1'}</Text>
          </View>
          <View style={[styles.statusPill, item.status === 'Active' ? styles.statusActive : styles.statusInactive]}>
            <Text style={[styles.statusPillText, item.status === 'Active' ? styles.statusTextActive : styles.statusTextInactive]}>
              {item.status || 'Active'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actionRow}>
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity 
            style={[styles.editBtn, { borderColor: item.status === 'Active' ? '#FCA5A5' : '#A7F3D0', backgroundColor: item.status === 'Active' ? '#FEF2F2' : '#ECFDF5' }]} 
            onPress={() => handleToggleStatus(item)}
          >
            <Feather name={item.status === 'Active' ? 'slash' : 'check-circle'} size={12} color={item.status === 'Active' ? '#EF4444' : '#059669'} style={{marginRight: 4}} />
            <Text style={[styles.editBtnText, { color: item.status === 'Active' ? '#EF4444' : '#059669' }]}>
              {item.status === 'Active' ? 'Block' : 'Activate'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.removeBtn} onPress={() => handleDeleteEmployee(item)}>
            <Feather name="trash-2" size={12} color="#EF4444" style={{marginRight: 4}} />
            <Text style={styles.removeBtnText}>Remove</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.editBtn} onPress={() => handleEditPress(item)}>
            <Feather name="edit-2" size={12} color="#374151" style={{marginRight: 4}} />
            <Text style={styles.editBtnText}>Edit</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <Text style={styles.pageTitle}>Employees</Text>
              <TouchableOpacity style={styles.addBtn} onPress={handleOpenAddModal}>
                <Text style={styles.addBtnText}>+ ADD EMPLOYEE</Text>
              </TouchableOpacity>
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
                placeholder="Search employee name or ID"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>
          </>
        }
        data={filteredEmployees}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.listContainer}
        onRefresh={handleRefresh}
        refreshing={isRefreshing}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No employees found.</Text>
          </View>
        }
      />

      {/* ADD MODAL */}
      <Modal visible={isAddModalVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }} style={{ width: '100%' }}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Employee</Text>
            
            <Text style={styles.formLabel}>Employee ID <Text style={styles.reqStar}>*</Text></Text>
            <TextInput style={styles.modalInput} value={addEmployeeId} onChangeText={setAddEmployeeId} placeholder="e.g. EMP001" />
            
            <Text style={styles.formLabel}>Name <Text style={styles.reqStar}>*</Text></Text>
            <TextInput style={styles.modalInput} value={addName} onChangeText={setAddName} placeholder="e.g. John Doe" />
            
            <Text style={styles.formLabel}>Email</Text>
            <TextInput style={styles.modalInput} value={addEmail} onChangeText={setAddEmail} placeholder="e.g. john@example.com" keyboardType="email-address" autoCapitalize="none" />

            <Text style={styles.formLabel}>Phone <Text style={styles.reqStar}>*</Text></Text>
            <TextInput style={styles.modalInput} value={addPhone} onChangeText={setAddPhone} placeholder="e.g. 9876543210" keyboardType="phone-pad" />

            <Text style={styles.formLabel}>Password <Text style={styles.reqStar}>*</Text></Text>
            <TextInput style={styles.modalInput} value={addPassword} onChangeText={setAddPassword} placeholder="Enter password" secureTextEntry />

            <Text style={styles.formLabel}>Division</Text>
            <View style={styles.divisionSelectRow}>
              {['DIV1', 'DIV2'].map(div => (
                <TouchableOpacity key={div} style={[styles.divSelectBtn, addDivision === div && styles.divSelectBtnActive]} onPress={() => setAddDivision(div)}>
                  <Text style={[styles.divSelectBtnText, addDivision === div && styles.divSelectBtnTextActive]}>
                    {div === 'DIV1' ? 'Division 1' : 'Division 2'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActionRow}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setIsAddModalVisible(false)} disabled={isSubmitting}>
                <Text style={styles.btnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnSave} onPress={handleAddEmployee} disabled={isSubmitting}>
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

      {/* EDIT MODAL */}
      <Modal visible={isEditModalVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }} style={{ width: '100%' }}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Employee</Text>
            
            <Text style={styles.formLabel}>Name <Text style={styles.reqStar}>*</Text></Text>
            <TextInput style={styles.modalInput} value={editName} onChangeText={setEditName} placeholder="e.g. John Doe" />
            
            <Text style={styles.formLabel}>Email</Text>
            <TextInput style={styles.modalInput} value={editEmail} onChangeText={setEditEmail} placeholder="e.g. john@example.com" keyboardType="email-address" autoCapitalize="none" />

            <Text style={styles.formLabel}>Phone <Text style={styles.reqStar}>*</Text></Text>
            <TextInput style={styles.modalInput} value={editPhone} onChangeText={setEditPhone} placeholder="e.g. 9876543210" keyboardType="phone-pad" />

            <Text style={styles.formLabel}>Password (Leave empty to keep current)</Text>
            <TextInput style={styles.modalInput} value={editPassword} onChangeText={setEditPassword} placeholder="Enter new password" secureTextEntry />

            <Text style={styles.formLabel}>Division</Text>
            <View style={styles.divisionSelectRow}>
              {['DIV1', 'DIV2'].map(div => (
                <TouchableOpacity key={div} style={[styles.divSelectBtn, editDivision === div && styles.divSelectBtnActive]} onPress={() => setEditDivision(div)}>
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
          </ScrollView>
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
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  employeeName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  employeeId: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B82F6',
    marginBottom: 6,
  },
  emailText: {
    fontSize: 13,
    color: '#6B7280',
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
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  statusInactive: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statusTextActive: {
    color: '#059669',
  },
  statusTextInactive: {
    color: '#EF4444',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
  },
  removeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EF4444',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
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
    alignSelf: 'center',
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
  }
});
