import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  TextInput, 
  ActivityIndicator, 
  Platform, 
  Alert, 
  Modal, 
  ScrollView,
  Image 
} from 'react-native';
import { useFinance } from '@/context/FinanceContext';
import { useAuth } from '@/context/AuthContext';
import { FontAwesome5, MaterialIcons, Feather } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { createEmployeeApi, updateEmployeeApi, deleteEmployeeApi, toggleEmployeeStatusApi } from '@/api/api';

export default function EmployeesScreen() {
  const { user } = useAuth();
  const { employees, refreshAllData } = useFinance();
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const params = useLocalSearchParams<{ division?: string }>();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<string | null>(null);

  useEffect(() => {
    if (params.division) {
      if (params.division === 'All') {
        setSelectedDivision(null);
      } else {
        setSelectedDivision(params.division);
      }
    }
  }, [params.division]);

  useEffect(() => {
    refreshAllData();
  }, []);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshAllData();
    setIsRefreshing(false);
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset Password State
  const [isResetPasswordVisible, setIsResetPasswordVisible] = useState(false);
  const [resetTargetEmployee, setResetTargetEmployee] = useState<any>(null);
  const [newPassword, setNewPassword] = useState('');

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

  const handleOpenResetPassword = (item: any) => {
    setResetTargetEmployee(item);
    setNewPassword('');
    setIsResetPasswordVisible(true);
  };

  const handleSaveResetPassword = async () => {
    if (!newPassword || newPassword.length < 4) {
      Alert.alert('Validation Error', 'Please enter a password with at least 4 characters.');
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await updateEmployeeApi({
        id: resetTargetEmployee.rawId || resetTargetEmployee.id,
        employeeId: resetTargetEmployee.employeeId,
        name: resetTargetEmployee.employeeName || resetTargetEmployee.name,
        email: resetTargetEmployee.email,
        phone: resetTargetEmployee.phone || resetTargetEmployee.mobile,
        password: newPassword,
        divisionId: String(resetTargetEmployee.division || 'DIV1').replace('DIV', '').replace('Division ', '')
      });
      if (result?.success) {
        Alert.alert('Success', `Password for ${resetTargetEmployee.employeeName || resetTargetEmployee.name} reset successfully!`);
        setIsResetPasswordVisible(false);
        refreshAllData();
      } else {
        Alert.alert('Error', result?.message || 'Failed to reset password');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'An error occurred while resetting password.');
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
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q ||
      String(e.employeeName || e.name || '').toLowerCase().includes(q) || 
      String(e.employeeId || e.id || '').toLowerCase().includes(q) ||
      String(e.email || '').toLowerCase().includes(q) ||
      String(e.phone || e.mobile || '').includes(q);
    const matchesDivision = !selectedDivision || 
      selectedDivision === 'All' ||
      e.division === selectedDivision ||
      (String(selectedDivision).includes('1') && (e.division === 'Division 1' || String(e.divisionId) === '1' || e.division === 'DIV1')) ||
      (String(selectedDivision).includes('2') && (e.division === 'Division 2' || String(e.divisionId) === '2' || e.division === 'DIV2'));
    return matchesSearch && matchesDivision;
  });

  const renderItem = ({ item }: { item: any }) => {
    const empId = item.employeeId || `EMP${item.id}`;
    const divStr = item.division || (item.divisionId === 2 ? 'DIV2' : 'DIV1');
    const divBadge = divStr.toUpperCase().includes('2') ? 'DIV2' : 'DIV1';
    const email = item.email || (item.name || item.employeeName ? `${String(item.name || item.employeeName).toLowerCase().replace(/\s+/g, '')}@srfinance.com` : 'employee@srfinance.com');
    const phone = item.phone || item.mobile || '';
    const avatarUri = item.photo || item.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100';
    const isActive = (item.status || 'Active').toLowerCase() === 'active';

    return (
      <View style={styles.card}>
        {/* Top Header: Avatar + Name & Subtitle (Left), Status Badge (Right) */}
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardHeaderLeft}>
            <View style={styles.avatarBorder}>
              <Image 
                source={{ uri: avatarUri }}
                style={styles.avatarImg}
              />
            </View>
            <View style={styles.nameBlock}>
              <Text style={styles.employeeName}>{item.employeeName || item.name || 'Unknown Employee'}</Text>
              <Text style={styles.employeeSub}>{empId}  •  {divBadge}</Text>
            </View>
          </View>

          <View style={[styles.statusBadge, isActive ? styles.statusActive : styles.statusInactive]}>
            <Text style={[styles.statusBadgeText, isActive ? styles.statusTextActive : styles.statusTextInactive]}>
              {item.status || 'Active'}
            </Text>
          </View>
        </View>

        {/* Info Grid */}
        <View style={styles.infoGrid}>
          {/* Email Row */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Email:</Text>
            <Text style={styles.infoValueEmail} numberOfLines={1}>{email}</Text>
          </View>

          {/* Phone Row */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Phone:</Text>
            <Text style={styles.infoValuePhone}>{phone}</Text>
          </View>
        </View>

        {/* Actions Row: Reset Pass, Edit, Delete */}
        {isAdmin && (
          <View style={styles.actionBtnRow}>
            <TouchableOpacity 
              style={styles.resetPassBtn}
              onPress={() => handleOpenResetPassword(item)}
              activeOpacity={0.8}
            >
              <Feather name="key" size={13} color="#D97706" style={{ marginRight: 6 }} />
              <Text style={styles.resetPassBtnText}>Reset Pass</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.editBtn}
              onPress={() => handleEditPress(item)}
              activeOpacity={0.8}
            >
              <Feather name="edit" size={13} color="#4F46E5" style={{ marginRight: 6 }} />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.deleteBtn}
              onPress={() => handleDeleteEmployee(item)}
              activeOpacity={0.8}
            >
              <Feather name="trash-2" size={13} color="#EF4444" style={{ marginRight: 6 }} />
              <Text style={styles.deleteBtnText}>Delete</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            {/* Top Search & Stats Card */}
            <View style={styles.topFilterCard}>
              <View style={styles.searchBar}>
                <Feather name="search" size={16} color="#2563EB" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search employee name or ID..."
                  placeholderTextColor="#9CA3AF"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Feather name="x" size={16} color="#9CA3AF" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Division Filter Row */}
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

              <View style={styles.totalStaffRow}>
                <Feather name="users" size={15} color="#2563EB" style={{ marginRight: 6 }} />
                <Text style={styles.totalStaffLabel}>
                  Total Staff: <Text style={styles.totalStaffCount}>{filteredEmployees.length}</Text>
                </Text>
              </View>
            </View>
          </View>
        }
        data={filteredEmployees}
        keyExtractor={(item) => (item.rawId || item.id || item.employeeId || Math.random()).toString()}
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

      {isAdmin && (
        <TouchableOpacity 
          style={styles.fab} 
          onPress={handleOpenAddModal}
          activeOpacity={0.85}
        >
          <Feather name="plus" size={24} color="#FFF" />
        </TouchableOpacity>
      )}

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

      {/* RESET PASSWORD MODAL */}
      <Modal visible={isResetPasswordVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }} style={{ width: '100%' }}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Reset Password</Text>
              <Text style={{ fontSize: 13, color: '#6B7280', marginBottom: 16 }}>
                Enter a new password for <Text style={{ fontWeight: '700', color: '#111827' }}>{resetTargetEmployee?.employeeName || resetTargetEmployee?.name}</Text>:
              </Text>

              <Text style={styles.formLabel}>New Password <Text style={styles.reqStar}>*</Text></Text>
              <TextInput 
                style={styles.modalInput} 
                value={newPassword} 
                onChangeText={setNewPassword} 
                placeholder="Enter new password (min 4 chars)" 
                secureTextEntry 
              />

              <View style={styles.modalActionRow}>
                <TouchableOpacity style={styles.btnCancel} onPress={() => setIsResetPasswordVisible(false)} disabled={isSubmitting}>
                  <Text style={styles.btnCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnSave} onPress={handleSaveResetPassword} disabled={isSubmitting}>
                  {isSubmitting ? <ActivityIndicator color="#FFF" size="small" /> : (
                    <>
                      <Feather name="key" size={16} color="#FFF" style={{ marginRight: 6 }} />
                      <Text style={styles.btnSaveText}>Reset</Text>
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
    backgroundColor: '#F8FAFC',
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingTop: 14,
    marginBottom: 6,
  },
  topFilterCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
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
    marginBottom: 10,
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
  totalStaffRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 2,
  },
  totalStaffLabel: {
    fontSize: 13,
    color: '#4B5563',
    fontWeight: '500',
  },
  totalStaffCount: {
    fontSize: 13,
    fontWeight: '800',
    color: '#111827',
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
    fontSize: 13,
    marginTop: 8,
  },
  card: {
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
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  avatarBorder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#2563EB',
    overflow: 'hidden',
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  nameBlock: {
    flex: 1,
  },
  employeeName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  employeeSub: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  statusInactive: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusTextActive: {
    color: '#059669',
  },
  statusTextInactive: {
    color: '#EF4444',
  },
  infoGrid: {
    backgroundColor: 'transparent',
    gap: 6,
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
    width: 70,
  },
  infoValueEmail: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    textAlign: 'right',
  },
  infoValuePhone: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    textAlign: 'right',
  },
  actionBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  resetPassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  resetPassBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  deleteBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EF4444',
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
