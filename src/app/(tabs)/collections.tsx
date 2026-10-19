import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator, Platform, Modal, Alert } from 'react-native';
import { useFinance } from '@/context/FinanceContext';
import { useAuth } from '@/context/AuthContext';
import { FontAwesome5, MaterialIcons, Feather } from '@expo/vector-icons';
import { createCollectionApi, updateCollectionApi, deleteCollectionApi } from '@/api/api';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Dropdown } from '@/components/Dropdown';

const formatCurrency = (amount: number) => '₹' + Number(amount).toLocaleString('en-IN');

export default function CollectionsScreen() {
  const { collections, customers, refreshAllData } = useFinance();
  const { user } = useAuth();
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  
  const [isRefreshing, setIsRefreshing] = useState(false);
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshAllData();
    setIsRefreshing(false);
  };
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<'Today' | 'Yesterday' | 'Custom'>('Today');
  const [customDate, setCustomDate] = useState(new Date().toISOString().split('T')[0]);
  const [isDatePickerVisible, setDatePickerVisible] = useState(false);
  const [currentMonthDate, setCurrentMonthDate] = useState(new Date());

  // Add Collection State
  const [isAddModalVisible, setAddModalVisible] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [newCustomerId, setNewCustomerId] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newPaymentMethod, setNewPaymentMethod] = useState('Cash');
  const [newDivision, setNewDivision] = useState('DIV1');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit Collection State
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editingCollection, setEditingCollection] = useState<any>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState('Cash');

  const handleDeleteCollection = (item: any) => {
    Alert.alert(
      'Delete Collection',
      `Are you sure you want to delete this collection of ${formatCurrency(item.amount)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await deleteCollectionApi(item.rawId || item.id, item.collectionId);
              if (result?.success) {
                Alert.alert('Success', 'Collection deleted successfully');
                refreshAllData();
              } else {
                Alert.alert('Error', result?.message || 'Failed to delete collection');
              }
            } catch (error: any) {
              Alert.alert('Error', error.response?.data?.message || 'An error occurred while deleting.');
            }
          }
        }
      ]
    );
  };

  const handleEditPress = (item: any) => {
    setEditingCollection(item);
    setEditAmount(String(item.amount || ''));
    setEditPaymentMethod(item.paymentMethod || 'Cash');
    setIsEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!editAmount) {
      Alert.alert('Validation Error', 'Amount is required.');
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await updateCollectionApi({
        id: editingCollection.rawId || editingCollection.id,
        collectionId: editingCollection.collectionId,
        amount: editAmount,
        paymentMethod: editPaymentMethod
      });
      if (result?.success) {
        Alert.alert('Success', 'Collection updated successfully');
        setIsEditModalVisible(false);
        refreshAllData();
      } else {
        Alert.alert('Error', result?.message || 'Failed to update collection');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'An error occurred while updating.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredModalCustomers = customers.filter((c: any) => {
    const nameStr = c.name || c.customerName || '';
    const idStr = c.customerId || '';
    const phoneStr = c.phone || c.mobile || '';
    return (
      nameStr.toLowerCase().includes(customerSearch.toLowerCase()) ||
      idStr.toLowerCase().includes(customerSearch.toLowerCase()) ||
      phoneStr.includes(customerSearch)
    );
  });

  const handleDayPress = (day: number) => {
    const d = new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth(), day);
    const offset = d.getTimezoneOffset() * 60000;
    const localDate = new Date(d.getTime() - offset);
    setCustomDate(localDate.toISOString().split('T')[0]);
    setDateFilter('Custom');
    setDatePickerVisible(false);
  };

  const nextMonth = () => setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() + 1, 1));
  const prevMonth = () => setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() - 1, 1));
  
  const nextYear = () => setCurrentMonthDate(new Date(currentMonthDate.getFullYear() + 1, currentMonthDate.getMonth(), 1));
  const prevYear = () => setCurrentMonthDate(new Date(currentMonthDate.getFullYear() - 1, currentMonthDate.getMonth(), 1));

  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const daysInMonth = getDaysInMonth(currentMonthDate.getFullYear(), currentMonthDate.getMonth());
  const firstDay = getFirstDayOfMonth(currentMonthDate.getFullYear(), currentMonthDate.getMonth());
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDay }, (_, i) => i);
  const monthName = currentMonthDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const getSelectedDateString = () => {
    if (dateFilter === 'Custom') return customDate;
    const d = new Date();
    if (dateFilter === 'Yesterday') d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  };

  const getDisplayDateString = () => {
    if (dateFilter === 'Custom') return customDate;
    const d = new Date();
    if (dateFilter === 'Yesterday') d.setDate(d.getDate() - 1);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const selectedDateStr = getSelectedDateString();
  const displayDateStr = getDisplayDateString();

  const filteredCollections = collections.filter((c: any) => {
    const matchesSearch = 
      String(c.customerId || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(c.customerName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(c.collectionId || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(c.employeeName || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesDivision = !selectedDivision || 
      c.division === selectedDivision ||
      (selectedDivision === 'DIV1' && (c.division === 'Division 1' || String(c.divisionId) === '1')) ||
      (selectedDivision === 'DIV2' && (c.division === 'Division 2' || String(c.divisionId) === '2'));
    const matchesDate = c.collectionDate === selectedDateStr;
    
    return matchesSearch && matchesDivision && matchesDate;
  });

  const totalAmount = filteredCollections.reduce((sum: number, c: any) => sum + Number(c.amount || 0), 0);
  const collectionCount = filteredCollections.length;

  const handleExport = async () => {
    if (filteredCollections.length === 0) {
      Alert.alert('No Data', 'There are no collections to export for the selected date.');
      return;
    }

    try {
      let csvContent = 'Collection ID,Customer ID,Customer Name,Division,Amount,Payment Method,Employee Name,Employee ID,Date\n';
      filteredCollections.forEach((c: any) => {
        const row = [
          c.collectionId || '',
          c.customerId || '',
          c.customerName || '',
          c.division || '',
          c.amount || 0,
          c.paymentMethod || '',
          c.employeeName || '',
          c.employeeId || '',
          c.collectionDate || ''
        ].map(val => `"${val}"`).join(',');
        csvContent += row + '\n';
      });

      const fileName = `Collections_${selectedDateStr}.csv`;
      if (Platform.OS === 'web') {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const filePath = `${(FileSystem as any).documentDirectory || ''}${fileName}`;

        await FileSystem.writeAsStringAsync(filePath, csvContent, {
          encoding: FileSystem.EncodingType.UTF8
        });

        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(filePath, {
            mimeType: 'text/csv',
            dialogTitle: 'Export Collections',
            UTI: 'public.comma-separated-values-text'
          });
        } else {
          Alert.alert('Sharing Unavailable', 'Sharing is not available on this device.');
        }
      }
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Export Failed', 'An error occurred while exporting collections.');
    }
  };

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
        setAddModalVisible(false);
        setNewCustomerId('');
        setNewAmount('');
        refreshAllData();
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

  const formatTime = (item: any) => {
    const ts = item.createdAt || item.created_at || item.timestamp;
    if (ts) {
      try {
        const d = new Date(ts);
        if (!isNaN(d.getTime())) {
          return d.toLocaleTimeString('en-IN', { 
            hour: 'numeric', 
            minute: '2-digit', 
            hour12: true,
            timeZone: 'Asia/Kolkata'
          });
        }
      } catch (e) {}
    }
    
    if (item.collectionTime) {
      const parts = item.collectionTime.split(':');
      if (parts.length >= 2) {
        let hour = parseInt(parts[0], 10);
        const minute = parts[1];
        const ampm = hour >= 12 ? 'PM' : 'AM';
        hour = hour % 12;
        hour = hour ? hour : 12;
        return `${hour}:${minute} ${ampm}`;
      }
      return item.collectionTime;
    }
    return null;
  };

  const renderItem = ({ item }: { item: any }) => {
    const timeStr = formatTime(item);
    return (
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.customerName}>{item.customerName || item.customerId}</Text>
            <View style={styles.pillRow}>
              <View style={styles.idPill}>
                <Text style={styles.idPillText}>{item.customerId}</Text>
              </View>
              <View style={styles.divPill}>
                <Text style={styles.divPillText}>{item.division || 'Division 1'}</Text>
              </View>
            </View>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.amount}>{formatCurrency(item.amount)}</Text>
            <View style={styles.paymentPill}>
              <Text style={styles.paymentPillText}>{item.paymentMethod || 'UPI'}</Text>
            </View>
          </View>
        </View>
        
        <View style={styles.cardDivider} />
        
        <View style={styles.cardBottomRow}>
          <View>
            <Text style={styles.collectedBy}>Collected by <Text style={styles.boldText}>{item.employeeName || 'Unknown Agent'}</Text></Text>
            <Text style={styles.empId}>{item.employeeId || 'EMP001'}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            {timeStr ? (
              <View style={styles.timeRow}>
                <Feather name="clock" size={12} color="#EF4444" style={{marginRight: 4}} />
                <Text style={styles.timeText}>{timeStr}</Text>
              </View>
            ) : null}
            <Text style={styles.dateText}>{item.collectionDate}</Text>
          </View>
        </View>

        {isAdmin && (
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12, gap: 8 }}>
            <TouchableOpacity style={styles.removeBtn} onPress={() => handleDeleteCollection(item)}>
              <Feather name="trash-2" size={12} color="#EF4444" style={{marginRight: 4}} />
              <Text style={styles.removeBtnText}>Delete</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.editBtn} onPress={() => handleEditPress(item)}>
              <Feather name="edit-2" size={12} color="#374151" style={{marginRight: 4}} />
              <Text style={styles.editBtnText}>Edit</Text>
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
          <>
            <View style={styles.header}>
              <Text style={styles.pageTitle}>Collections</Text>
              <Text style={styles.pageSubtitle}>View and monitor customer collections.</Text>
            </View>

            <View style={styles.dateFilters}>
              <TouchableOpacity style={[styles.dateBtn, dateFilter === 'Today' && styles.dateBtnActive]} onPress={() => setDateFilter('Today')}>
                <Text style={[styles.dateBtnText, dateFilter === 'Today' && styles.dateBtnTextActive]}>Today</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.dateBtn, dateFilter === 'Yesterday' && styles.dateBtnActive]} onPress={() => setDateFilter('Yesterday')}>
                <Text style={[styles.dateBtnText, dateFilter === 'Yesterday' && styles.dateBtnTextActive]}>Yesterday</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.dateBtn, dateFilter === 'Custom' && styles.dateBtnActive]} onPress={() => setDatePickerVisible(true)}>
                <Text style={[styles.dateBtnText, dateFilter === 'Custom' && styles.dateBtnTextActive]}>Select Date</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.viewingDateRow}>
              <Feather name="calendar" size={14} color="#3B82F6" />
              <Text style={styles.viewingDateText}>Viewing collections for: <Text style={styles.boldDateText}>{displayDateStr}</Text></Text>
              
              <View style={{flex: 1}} />
              {user?.role === 'admin' && (
                <TouchableOpacity style={styles.exportBtn} onPress={handleExport}>
                  <Feather name="download" size={14} color="#059669" style={{marginRight: 4}} />
                  <Text style={styles.exportBtnText}>Export</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.summaryCard}>
              <View style={styles.summaryTopRow}>
                <View>
                  <Text style={styles.summaryLabel}>
                    {dateFilter === 'Today' ? "TODAY'S COLLECTION" : dateFilter === 'Yesterday' ? "YESTERDAY'S COLLECTION" : "TOTAL COLLECTION"}
                  </Text>
                  <Text style={styles.summaryValue}>{formatCurrency(totalAmount)}</Text>
                </View>
                <TouchableOpacity style={styles.collectionsBtn}>
                  <MaterialIcons name="receipt-long" size={16} color="#3B82F6" style={{marginRight: 6}} />
                  <Text style={styles.collectionsBtnText}>Collections <Text style={styles.collectionsBtnCount}>{collectionCount}</Text></Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.searchContainer}>
              <Feather name="search" size={18} color="#9CA3AF" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search customer or employee"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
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

            <Text style={styles.dateHeader}>{displayDateStr.toUpperCase()}</Text>
          </>
        }
        data={filteredCollections}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.listContainer}
        onRefresh={handleRefresh}
        refreshing={isRefreshing}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No collections found.</Text>
          </View>
        }
      />

      <TouchableOpacity 
        style={styles.fab} 
        onPress={() => setAddModalVisible(true)}
      >
        <Feather name="plus" size={24} color="#FFF" />
      </TouchableOpacity>

      <Modal visible={isEditModalVisible} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.addModalContent}>
            <Text style={{fontSize: 18, fontWeight: 'bold', marginBottom: 16}}>Edit Collection</Text>
            
            <Text style={styles.formLabel}>Amount (₹) <Text style={styles.reqStar}>*</Text></Text>
            <TextInput
              style={styles.modalAmountInput}
              value={editAmount}
              onChangeText={setEditAmount}
              keyboardType="numeric"
            />

            <Text style={styles.formLabel}>Payment Method</Text>
            <View style={styles.pickerWrapperActive}>
              <Dropdown
                selectedValue={editPaymentMethod}
                onValueChange={(val: any) => setEditPaymentMethod(val)}
                style={styles.picker}
                items={[
                  { label: 'Cash', value: 'Cash', color: '#1E293B' },
                  { label: 'GPay', value: 'GPay', color: '#1E293B' },
                  { label: 'Daily Collection', value: 'Daily Collection', color: '#1E293B' }
                ]}
              />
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

      <Modal visible={isAddModalVisible} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.addModalContent}>
            
            <Text style={styles.formLabel}>Select Customer <Text style={styles.reqStar}>*</Text></Text>
            <View style={styles.modalSearchBox}>
              <Feather name="search" size={16} color="#3B82F6" style={{marginRight: 8}} />
              <TextInput
                style={styles.modalSearchInput}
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
                  ...filteredModalCustomers.map((c: any) => ({
                    label: `${c.name || c.customerName || 'Unknown Customer'} (${c.customerId})`,
                    value: c.customerId,
                    color: '#1E293B'
                  }))
                ]}
              />
            </View>
            
            <Text style={styles.formLabel}>Collection Amount (₹) <Text style={styles.reqStar}>*</Text></Text>
            <TextInput
              style={styles.modalAmountInput}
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

            <View style={styles.modalActionRow}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setAddModalVisible(false)} disabled={isSubmitting}>
                <Text style={styles.btnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnSave} onPress={handleAddCollection} disabled={isSubmitting}>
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

      <Modal visible={isDatePickerVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.calTopBar}>
              <Text style={styles.calModalTitle}>Select Date</Text>
              <TouchableOpacity onPress={() => setDatePickerVisible(false)} style={styles.calCloseBtn}>
                <Feather name="x" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <View style={styles.calHeader}>
              <TouchableOpacity onPress={prevYear} style={{padding: 4}}><Feather name="chevrons-left" size={20} color="#6B7280" /></TouchableOpacity>
              <TouchableOpacity onPress={prevMonth} style={{padding: 4}}><Feather name="chevron-left" size={24} color="#374151" /></TouchableOpacity>
              
              <Text style={styles.calMonthText}>{monthName}</Text>
              
              <TouchableOpacity onPress={nextMonth} style={{padding: 4}}><Feather name="chevron-right" size={24} color="#374151" /></TouchableOpacity>
              <TouchableOpacity onPress={nextYear} style={{padding: 4}}><Feather name="chevrons-right" size={20} color="#6B7280" /></TouchableOpacity>
            </View>
            <View style={styles.calDaysHeader}>
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => <Text key={day} style={styles.calDayName}>{day}</Text>)}
            </View>
            <View style={styles.calGrid}>
              {blanks.map(b => <View key={`blank-${b}`} style={styles.calDayBox} />)}
              {daysArray.map(day => (
                <TouchableOpacity key={day} style={styles.calDayBox} onPress={() => handleDayPress(day)}>
                  <Text style={styles.calDayText}>{day}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={styles.calCancelBtn} onPress={() => setDatePickerVisible(false)}>
              <Text style={styles.calCancelText}>Cancel</Text>
            </TouchableOpacity>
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
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  pageSubtitle: {
    fontSize: 14,
    color: '#4B5563',
    marginTop: 4,
  },
  dateFilters: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 16,
  },
  dateBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#374151',
    backgroundColor: '#FFF',
  },
  dateBtnActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  dateBtnText: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '500',
  },
  dateBtnTextActive: {
    color: '#FFF',
  },
  viewingDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  viewingDateText: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 8,
  },
  boldDateText: {
    fontWeight: '700',
    color: '#3B82F6',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#34D399',
  },
  exportBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  summaryCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 20,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#059669',
  },
  collectionsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  collectionsBtnText: {
    fontSize: 12,
    color: '#1E3A8A',
    fontWeight: '600',
  },
  collectionsBtnCount: {
    color: '#2563EB',
    fontWeight: 'bold',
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
    marginBottom: 20,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 44,
    fontSize: 14,
  },
  divisionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 24,
    gap: 10,
  },
  divisionLabel: {
    fontSize: 13,
    color: '#4B5563',
    fontWeight: '500',
  },
  divBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFF',
  },
  divBtnActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  divBtnText: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '500',
  },
  divBtnTextActive: {
    color: '#FFF',
  },
  dateHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    paddingHorizontal: 20,
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  listContainer: {
    paddingBottom: 80,
  },
  card: {
    backgroundColor: '#FFF',
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginBottom: 16,
  },
  customerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  idPill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  idPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  divPill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  divPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  amount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#059669',
    marginBottom: 8,
  },
  paymentPill: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  paymentPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#059669',
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  collectedBy: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  boldText: {
    fontWeight: '700',
    color: '#374151',
  },
  empId: {
    fontSize: 10,
    color: '#9CA3AF',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  timeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#374151',
  },
  dateText: {
    fontSize: 10,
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
    borderRadius: 16,
    padding: 16,
    width: '85%',
    maxWidth: 340,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 24,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalBtnCancel: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  modalBtnCancelText: {
    color: '#4B5563',
    fontWeight: '600',
  },
  modalBtnApply: {
    backgroundColor: '#3B82F6',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  modalBtnApplyText: {
    color: '#FFF',
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.27,
    shadowRadius: 4.65,
  },
  addModalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    width: '100%',
    position: 'absolute',
    bottom: 0,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  radioRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  radioBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
  },
  radioBtnActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  radioBtnText: {
    fontSize: 12,
    color: '#4B5563',
  },
  radioBtnTextActive: {
    color: '#1D4ED8',
    fontWeight: '600',
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
    marginTop: 16,
  },
  reqStar: {
    color: '#EF4444',
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 12,
    backgroundColor: '#F8FAFC',
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 14,
    color: '#334155',
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
  },
  pickerWrapperActive: {
    borderWidth: 2,
    borderColor: '#3B82F6',
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
  },
  picker: {
    height: 44,
    width: '100%',
    color: '#0F172A',
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  modalAmountInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    fontWeight: '600',
    color: '#4F46E5',
    backgroundColor: '#F1F5F9',
  },
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 32,
    gap: 12,
  },
  btnCancel: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFF',
  },
  btnCancelText: {
    color: '#1E293B',
    fontWeight: '700',
    fontSize: 14,
  },
  btnSave: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3730A3',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  btnSaveText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 14,
  },
  calTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  calModalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  calCloseBtn: {
    padding: 4,
  },
  calHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  calMonthText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
  },
  calDaysHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  calDayName: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calDayBox: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  calDayText: {
    fontSize: 14,
    color: '#374151',
  },
  calCancelBtn: {
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  calCancelText: {
    fontSize: 14,
    color: '#EF4444',
    fontWeight: '600',
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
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
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
  },
  editBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#374151',
  }
});
