import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  RefreshControl, 
  ActivityIndicator, 
  Modal, 
  TextInput, 
  Alert, 
  ScrollView 
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { Feather } from '@expo/vector-icons';
import { createChangeRequestApi } from '@/api/api';

export default function RequestsScreen() {
  const { user } = useAuth();
  const { changeRequests, refreshAllData, customers, isLoading } = useFinance();
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');

  // New Request Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedField, setSelectedField] = useState('phone');
  const [oldValue, setOldValue] = useState('');
  const [newValue, setNewValue] = useState('');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAllData();
    setRefreshing(false);
  };

  // Filter requests for current employee
  const myRequests = changeRequests.filter((cr: any) => {
    const isMine = 
      String(cr.requestedBy) === String(user?.id) || 
      cr.requestedByCode === user?.employeeId ||
      !cr.requestedBy;
    if (!isMine) return false;

    if (statusFilter === 'ALL') return true;
    return String(cr.status).toLowerCase() === statusFilter.toLowerCase();
  });

  const pendingCount = changeRequests.filter((cr: any) => {
    const isMine = 
      String(cr.requestedBy) === String(user?.id) || 
      cr.requestedByCode === user?.employeeId;
    return isMine && String(cr.status).toLowerCase() === 'pending';
  }).length;

  const handleOpenModal = () => {
    setSelectedCustomerId(customers[0]?.rawId || customers[0]?.id || '');
    setSelectedField('phone');
    const cust = customers[0];
    setOldValue(cust?.phone || cust?.mobile || '');
    setNewValue('');
    setReason('');
    setIsModalOpen(true);
  };

  const handleCustomerChange = (custId: string) => {
    setSelectedCustomerId(custId);
    const cust = customers.find((c: any) => String(c.rawId || c.id) === String(custId));
    if (cust) {
      if (selectedField === 'phone') setOldValue(cust.phone || cust.mobile || '');
      else if (selectedField === 'address') setOldValue(cust.address || '');
      else if (selectedField === 'name') setOldValue(cust.name || '');
    }
  };

  const handleFieldChange = (field: string) => {
    setSelectedField(field);
    const cust = customers.find((c: any) => String(c.rawId || c.id) === String(selectedCustomerId));
    if (cust) {
      if (field === 'phone') setOldValue(cust.phone || cust.mobile || '');
      else if (field === 'address') setOldValue(cust.address || '');
      else if (field === 'name') setOldValue(cust.name || '');
    }
  };

  const handleSubmitRequest = async () => {
    if (!selectedCustomerId) {
      Alert.alert('Validation Error', 'Please select a customer.');
      return;
    }
    if (!newValue.trim()) {
      Alert.alert('Validation Error', 'Please enter the requested new value.');
      return;
    }
    if (!reason.trim()) {
      Alert.alert('Validation Error', 'Please state the reason for this update request.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createChangeRequestApi({
        customerId: selectedCustomerId,
        field: selectedField,
        fieldName: selectedField,
        oldValue: oldValue.trim(),
        newValue: newValue.trim(),
        reason: reason.trim()
      });

      if (res?.success) {
        Alert.alert('Success', 'Change request submitted to Admin for review.');
        setIsModalOpen(false);
        refreshAllData();
      } else {
        Alert.alert('Error', res?.message || 'Failed to submit request.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to submit change request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const status = String(item.status || 'pending').toLowerCase();
    const isPending = status === 'pending';
    const isApproved = status === 'approved';
    const isRejected = status === 'rejected';

    return (
      <View style={styles.requestCard}>
        <View style={styles.requestCardHeader}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={styles.customerName}>{item.customerName || 'Customer'}</Text>
            <Text style={styles.customerCode}>{item.customerCode ? `ID: ${item.customerCode}` : ''}</Text>
          </View>

          <View style={[
            styles.statusBadge,
            isApproved ? styles.statusApproved : isRejected ? styles.statusRejected : styles.statusPending
          ]}>
            <Text style={[
              styles.statusText,
              isApproved ? styles.statusTextApproved : isRejected ? styles.statusTextRejected : styles.statusTextPending
            ]}>
              {status.toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.changeDetailsBox}>
          <Text style={styles.fieldLabel}>Requested Field: <Text style={styles.fieldValue}>{item.fieldName || item.field}</Text></Text>
          <View style={styles.valuesRow}>
            <Text style={styles.oldValText} numberOfLines={1}>Old: {item.oldValue || '—'}</Text>
            <Feather name="arrow-right" size={13} color="#9CA3AF" style={{ marginHorizontal: 6 }} />
            <Text style={styles.newValText} numberOfLines={1}>New: {item.newValue || '—'}</Text>
          </View>
        </View>

        {item.reason ? (
          <Text style={styles.reasonText}>Reason: {item.reason}</Text>
        ) : null}

        {item.reviewedByName ? (
          <Text style={styles.reviewerText}>Reviewed by: {item.reviewedByName}</Text>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Top Filter Card */}
        <View style={styles.topFilterCard}>
          <View style={styles.filterHeaderRow}>
            <View style={styles.filterTitleGroup}>
              <Feather name="filter" size={13} color="#2563EB" style={{ marginRight: 6 }} />
              <Text style={styles.filterTitleText}>Filter by Status:</Text>
            </View>
            <View style={styles.statusCountBadge}>
              <Text style={styles.statusCountText}>
                {myRequests.length} {myRequests.length === 1 ? 'Request' : 'Requests'}
              </Text>
            </View>
          </View>

          <View style={styles.filterPillsRow}>
            {['ALL', 'pending', 'approved', 'rejected'].map((st) => {
              const active = statusFilter.toLowerCase() === st.toLowerCase();
              const label = st === 'ALL' ? 'All' : st.charAt(0).toUpperCase() + st.slice(1);
              return (
                <TouchableOpacity
                  key={st}
                  style={[styles.filterPill, active && styles.filterPillActive]}
                  onPress={() => setStatusFilter(st)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Content Section (Screenshot 4) */}
        <View style={styles.outerContainerCard}>
          {myRequests.length === 0 ? (
            <View style={styles.emptyWhiteCard}>
              <View style={styles.emptyIconBox}>
                <Feather name="file-text" size={26} color="#2563EB" />
              </View>
              <Text style={styles.emptyMainTitle}>No Change Requests Found</Text>
              <Text style={styles.emptySubText}>
                There are no pending or history customer change requests at this time.
              </Text>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {myRequests.map((item: any) => (
                <View key={String(item.id)}>{renderItem({ item })}</View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Floating Action Button to submit request */}
      <TouchableOpacity 
        style={styles.fab}
        onPress={handleOpenModal}
        activeOpacity={0.85}
      >
        <Feather name="plus" size={24} color="#FFF" />
      </TouchableOpacity>

      {/* Submit Change Request Modal */}
      <Modal visible={isModalOpen} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScrollContent}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Request Customer Update</Text>
                <TouchableOpacity onPress={() => setIsModalOpen(false)}>
                  <Feather name="x" size={20} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Select Customer *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {customers.map((c: any) => {
                    const id = String(c.rawId || c.id);
                    const selected = selectedCustomerId === id;
                    return (
                      <TouchableOpacity
                        key={id}
                        style={[styles.customerChip, selected && styles.customerChipSelected]}
                        onPress={() => handleCustomerChange(id)}
                      >
                        <Text style={[styles.customerChipText, selected && styles.customerChipTextSelected]}>
                          {c.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              <Text style={styles.inputLabel}>Field to Update *</Text>
              <View style={styles.fieldSelectorRow}>
                {['phone', 'address', 'name'].map((f) => {
                  const selected = selectedField === f;
                  return (
                    <TouchableOpacity
                      key={f}
                      style={[styles.fieldSelectBtn, selected && styles.fieldSelectBtnActive]}
                      onPress={() => handleFieldChange(f)}
                    >
                      <Text style={[styles.fieldSelectBtnText, selected && styles.fieldSelectBtnTextActive]}>
                        {f.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Current Value</Text>
              <TextInput
                style={[styles.inputField, { backgroundColor: '#F3F4F6' }]}
                value={oldValue}
                editable={false}
              />

              <Text style={styles.inputLabel}>New Requested Value *</Text>
              <TextInput
                style={styles.inputField}
                value={newValue}
                onChangeText={setNewValue}
                placeholder="Enter new corrected value"
              />

              <Text style={styles.inputLabel}>Reason for Change *</Text>
              <TextInput
                style={[styles.inputField, { height: 60, textAlignVertical: 'top' }]}
                value={reason}
                onChangeText={setReason}
                placeholder="e.g. Customer provided updated phone number"
                multiline
              />

              <View style={styles.modalActionRow}>
                <TouchableOpacity 
                  style={styles.modalCancelBtn}
                  onPress={() => setIsModalOpen(false)}
                >
                  <Text style={styles.modalCancelBtnText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.modalSaveBtn}
                  onPress={handleSubmitRequest}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <Text style={styles.modalSaveBtnText}>Submit Request</Text>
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
  scrollContent: {
    paddingBottom: 40,
  },
  topFilterCard: {
    backgroundColor: '#F1F5F9',
    borderRadius: 18,
    padding: 14,
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  filterHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  filterTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterTitleText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1E293B',
    letterSpacing: 0.3,
  },
  statusCountBadge: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
  },
  filterPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterPill: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  filterPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#475569',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  outerContainerCard: {
    backgroundColor: '#F1F5F9',
    borderRadius: 24,
    marginHorizontal: 16,
    padding: 14,
    marginBottom: 20,
  },
  emptyWhiteCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 56,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconBox: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyMainTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubText: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 240,
  },
  requestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  requestCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  customerName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  customerCode: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPending: {
    backgroundColor: '#FEF3C7',
  },
  statusApproved: {
    backgroundColor: '#ECFDF5',
  },
  statusRejected: {
    backgroundColor: '#FEF2F2',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  statusTextPending: {
    color: '#B45309',
  },
  statusTextApproved: {
    color: '#059669',
  },
  statusTextRejected: {
    color: '#EF4444',
  },
  changeDetailsBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 10,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  fieldLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  fieldValue: {
    color: '#2563EB',
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  valuesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  oldValText: {
    fontSize: 12,
    color: '#6B7280',
    flex: 1,
  },
  newValText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#111827',
    flex: 1,
  },
  reasonText: {
    fontSize: 11,
    color: '#6B7280',
    fontStyle: 'italic',
    marginTop: 4,
  },
  reviewerText: {
    fontSize: 11,
    color: '#059669',
    fontWeight: '700',
    marginTop: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    color: '#9CA3AF',
    fontSize: 13,
    marginTop: 8,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    width: '92%',
    maxWidth: 420,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 6,
    marginTop: 8,
  },
  customerChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  customerChipSelected: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  customerChipText: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '600',
  },
  customerChipTextSelected: {
    color: '#2563EB',
    fontWeight: '800',
  },
  fieldSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  fieldSelectBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
  },
  fieldSelectBtnActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  fieldSelectBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7280',
  },
  fieldSelectBtnTextActive: {
    color: '#2563EB',
  },
  inputField: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    backgroundColor: '#F9FAFB',
    color: '#111827',
  },
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 20,
  },
  modalCancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  modalCancelBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  modalSaveBtn: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
