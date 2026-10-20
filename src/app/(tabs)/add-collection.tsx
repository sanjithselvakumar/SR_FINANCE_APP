import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, Alert, ScrollView, Platform } from 'react-native';
import { useFinance } from '@/context/FinanceContext';
import { useAuth } from '@/context/AuthContext';
import { Feather, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import { createCollectionApi } from '@/api/api';
import { Dropdown } from '@/components/Dropdown';
import { useRouter } from 'expo-router';
import ReceiptModal, { ReceiptData } from '@/components/ReceiptModal';

const formatCurrency = (amount: number) => '₹' + Number(amount || 0).toLocaleString('en-IN');

export default function AddCollectionScreen() {
  const { customers, loans, refreshAllData } = useFinance();
  const { user } = useAuth();
  const router = useRouter();

  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const userDivision = user?.divisionId ? `DIV${user.divisionId}` : (user?.division || 'DIV1');

  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [selectedLoan, setSelectedLoan] = useState<any>(null);

  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'GPay'>('Cash');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Receipt Modal State
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);
  const [isReceiptModalVisible, setIsReceiptModalVisible] = useState(false);

  // Filter customers by division (Employees only see their division)
  const accessibleCustomers = useMemo(() => {
    return (customers || []).filter((c: any) => {
      if (isAdmin) return true;
      const cDiv = c.division || (c.divisionId ? `DIV${c.divisionId}` : 'DIV1');
      return cDiv === userDivision;
    });
  }, [customers, isAdmin, userDivision]);

  // Search filtered customers
  const searchResults = useMemo(() => {
    if (!customerSearch.trim()) return [];
    const q = customerSearch.trim().toLowerCase();
    return accessibleCustomers.filter((c: any) => {
      const name = String(c.name || c.customerName || '').toLowerCase();
      const id = String(c.customerId || c.id || '').toLowerCase();
      const phone = String(c.phone || c.mobile || '');
      return name.includes(q) || id.includes(q) || phone.includes(q);
    }).slice(0, 8);
  }, [customerSearch, accessibleCustomers]);

  // Active loans for selected customer
  const customerActiveLoans = useMemo(() => {
    if (!selectedCustomer) return [];
    const custId = String(selectedCustomer.id || '');
    const custRawId = String(selectedCustomer.rawId || '');
    const custCode = String(selectedCustomer.customerId || '');

    return (loans || []).filter((l: any) => {
      const matchCust = 
        String(l.customerId) === custId ||
        String(l.customerId) === custRawId ||
        String(l.customerId) === custCode ||
        String(l.customerCode) === custId ||
        String(l.customerCode) === custCode ||
        String(l.customerCode) === custRawId;

      const isOngoing = (l.status === 'Active' || l.status === 'Overdue') && Number(l.remainingBalance || 0) > 0;
      return matchCust && isOngoing;
    });
  }, [selectedCustomer, loans]);

  // Auto-select loan when customer active loans change
  useEffect(() => {
    if (customerActiveLoans.length === 1) {
      const singleLoan = customerActiveLoans[0];
      setSelectedLoan(singleLoan);
      if (singleLoan.installmentAmount && Number(singleLoan.installmentAmount) > 0) {
        setAmount(String(singleLoan.installmentAmount));
      }
    } else if (customerActiveLoans.length === 0) {
      setSelectedLoan(null);
    } else {
      // Multiple loans: keep selected if still valid, else select first with highest balance
      if (!selectedLoan || !customerActiveLoans.some((l: any) => (l.rawId || l.id) === (selectedLoan.rawId || selectedLoan.id))) {
        const topLoan = customerActiveLoans[0];
        setSelectedLoan(topLoan);
        if (topLoan?.installmentAmount && Number(topLoan.installmentAmount) > 0) {
          setAmount(String(topLoan.installmentAmount));
        }
      }
    }
  }, [customerActiveLoans]);

  const handleSelectCustomer = (cust: any) => {
    setSelectedCustomer(cust);
    setCustomerSearch(`${cust.name} (${cust.customerId || cust.id})`);
  };

  const handleSelectLoan = (loan: any) => {
    setSelectedLoan(loan);
    if (loan.installmentAmount && Number(loan.installmentAmount) > 0) {
      setAmount(String(loan.installmentAmount));
    }
  };

  const handleClearSelection = () => {
    setSelectedCustomer(null);
    setSelectedLoan(null);
    setCustomerSearch('');
    setAmount('');
    setReferenceNumber('');
    setNotes('');
  };

  const handleSubmitCollection = async () => {
    if (!selectedCustomer) {
      Alert.alert('Validation Error', 'Please search and select a customer.');
      return;
    }

    if (!selectedLoan) {
      Alert.alert('No Loan Selected', 'This customer does not have an active loan to collect against.');
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid positive collection amount.');
      return;
    }

    const remainingBal = Number(selectedLoan.remainingBalance || 0);
    if (remainingBal > 0 && numAmount > remainingBal) {
      Alert.alert(
        'Excess Amount',
        `The entered amount (${formatCurrency(numAmount)}) exceeds the remaining loan balance (${formatCurrency(remainingBal)}). Do you want to proceed?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Proceed', onPress: () => processSubmission(numAmount) }
        ]
      );
      return;
    }

    await processSubmission(numAmount);
  };

  const processSubmission = async (numAmount: number) => {
    setIsSubmitting(true);
    try {
      const now = new Date();
      const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const formattedTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

      const payload = {
        customerId: selectedCustomer.customerId || selectedCustomer.id,
        loanId: selectedLoan.rawId || selectedLoan.id,
        amount: numAmount,
        paymentMethod,
        referenceNumber: referenceNumber.trim(),
        notes: notes.trim() || 'Daily Collection',
        collectionDate: formattedDate,
        collectionTime: formattedTime
      };

      const result = await createCollectionApi(payload);

      if (result?.success) {
        const respData = result.data || {};
        const savedReceipt: ReceiptData = {
          receiptNumber: respData.receiptNumber || `REC-${Date.now()}`,
          collectionId: respData.collectionId,
          customerName: selectedCustomer.name || respData.customerName,
          customerId: selectedCustomer.customerId || respData.customerCode || respData.customerId,
          loanNumber: respData.loanNumber || selectedLoan.loanNumber || `LN-${selectedLoan.id}`,
          loanId: selectedLoan.rawId || selectedLoan.id,
          amount: numAmount,
          paymentMethod,
          referenceNumber: referenceNumber.trim(),
          notes: notes.trim(),
          collectionDate: respData.collectionDate || formattedDate,
          collectionTime: respData.collectionTime || formattedTime,
          employeeName: user?.name || 'Collector',
          division: selectedCustomer.division || (selectedCustomer.divisionId ? `DIV${selectedCustomer.divisionId}` : userDivision)
        };

        setReceiptData(savedReceipt);
        setIsReceiptModalVisible(true);

        // Reset form for next entry
        handleClearSelection();
        await refreshAllData();
      } else {
        Alert.alert('Collection Failed', result?.message || 'Could not record collection.');
      }
    } catch (error: any) {
      console.error('Add collection error:', error);
      const errMsg = error.response?.data?.message || error.message || 'Failed to record collection.';
      Alert.alert('Error', errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Top Back Navigation Bar */}
        <View style={styles.topBackNavRow}>
          <TouchableOpacity 
            style={styles.backBtn}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/collections'))}
            activeOpacity={0.7}
          >
            <Feather name="arrow-left" size={16} color="#2563EB" style={{ marginRight: 6 }} />
            <Text style={styles.backBtnText}>Back to Collections</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <View style={styles.titleRow}>
            <View style={styles.iconCircle}>
              <MaterialIcons name="add-card" size={20} color="#2563EB" />
            </View>
            <View>
              <Text style={styles.title}>Daily Installment Collection</Text>
              <Text style={styles.subtitle}>Log authorized customer loan repayment</Text>
            </View>
          </View>

          {/* 1. SELECT CUSTOMER */}
          <View style={styles.section}>
            <View style={styles.labelRow}>
              <Text style={styles.formLabel}>Customer <Text style={styles.reqStar}>*</Text></Text>
              {selectedCustomer && (
                <TouchableOpacity onPress={handleClearSelection}>
                  <Text style={styles.changeLink}>Change Customer</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.searchBox}>
              <Feather name="search" size={16} color="#3B82F6" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                value={customerSearch}
                onChangeText={(text) => {
                  setCustomerSearch(text);
                  if (selectedCustomer) {
                    setSelectedCustomer(null);
                    setSelectedLoan(null);
                  }
                }}
                placeholder="Search by name, numeric ID, or phone..."
                placeholderTextColor="#9CA3AF"
              />
              {customerSearch.length > 0 && (
                <TouchableOpacity onPress={handleClearSelection}>
                  <Feather name="x-circle" size={16} color="#9CA3AF" />
                </TouchableOpacity>
              )}
            </View>

            {/* Suggestions list */}
            {searchResults.length > 0 && !selectedCustomer && (
              <View style={styles.suggestionsCard}>
                {searchResults.map((cust: any) => (
                  <TouchableOpacity
                    key={cust.id || cust.customerId}
                    style={styles.suggestionRow}
                    onPress={() => handleSelectCustomer(cust)}
                  >
                    <View>
                      <Text style={styles.sugName}>{cust.name}</Text>
                      <Text style={styles.sugMeta}>ID: {cust.customerId} • {cust.phone || 'No Phone'}</Text>
                    </View>
                    <View style={styles.sugDivBadge}>
                      <Text style={styles.sugDivText}>{cust.division || `DIV${cust.divisionId || 1}`}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Quick Dropdown Picker Fallback */}
            {!selectedCustomer && (
              <View style={styles.pickerWrapper}>
                <Dropdown
                  selectedValue={selectedCustomer?.customerId || ''}
                  onValueChange={(val: any) => {
                    const match = accessibleCustomers.find((c: any) => c.customerId === val || String(c.id) === String(val));
                    if (match) handleSelectCustomer(match);
                  }}
                  style={styles.picker}
                  items={[
                    { label: '-- Or Pick Customer from List --', value: '', color: '#6B7280' },
                    ...accessibleCustomers.map((c: any) => ({
                      label: `${c.name} (${c.customerId}) - ${c.phone || ''}`,
                      value: c.customerId,
                      color: '#1E293B'
                    }))
                  ]}
                />
              </View>
            )}
          </View>

          {/* 2. TARGET LOAN SELECTOR (Multi-loan support) */}
          {selectedCustomer && (
            <View style={styles.section}>
              <View style={styles.labelRow}>
                <Text style={styles.formLabel}>Target Loan <Text style={styles.reqStar}>*</Text></Text>
                {customerActiveLoans.length > 1 && (
                  <View style={styles.multiBadge}>
                    <Text style={styles.multiBadgeText}>{customerActiveLoans.length} Active Loans</Text>
                  </View>
                )}
              </View>

              {customerActiveLoans.length === 0 ? (
                <View style={styles.warningBox}>
                  <Feather name="alert-circle" size={16} color="#D97706" style={{ marginRight: 8 }} />
                  <Text style={styles.warningText}>No active loan with outstanding balance found for {selectedCustomer.name}.</Text>
                </View>
              ) : (
                <View style={styles.loansContainer}>
                  {customerActiveLoans.map((loan: any) => {
                    const isChosen = selectedLoan && (selectedLoan.rawId || selectedLoan.id) === (loan.rawId || loan.id);
                    return (
                      <TouchableOpacity
                        key={loan.rawId || loan.id || loan.loanNumber}
                        style={[styles.loanCard, isChosen && styles.loanCardSelected]}
                        onPress={() => handleSelectLoan(loan)}
                      >
                        <View style={styles.loanCardHeader}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <View style={[styles.radioCircle, isChosen && styles.radioCircleActive]}>
                              {isChosen && <View style={styles.radioDot} />}
                            </View>
                            <Text style={[styles.loanNumber, isChosen && styles.loanNumberActive]}>
                              Loan #{loan.loanNumber || `LN-${loan.id}`}
                            </Text>
                          </View>
                          <Text style={styles.installmentPill}>
                            {formatCurrency(loan.installmentAmount)}/{loan.collectionType || 'Daily'}
                          </Text>
                        </View>

                        <View style={styles.loanCardMetrics}>
                          <View>
                            <Text style={styles.metricLabel}>Total Payable</Text>
                            <Text style={styles.metricValue}>{formatCurrency(loan.totalPayable || loan.loanAmount)}</Text>
                          </View>
                          <View>
                            <Text style={styles.metricLabel}>Disbursed Cash</Text>
                            <Text style={styles.metricValue}>{formatCurrency(loan.disbursedAmount || loan.principalAmount)}</Text>
                          </View>
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={styles.metricLabel}>Remaining</Text>
                            <Text style={styles.metricBalance}>{formatCurrency(loan.remainingBalance)}</Text>
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          {/* 3. COLLECTION AMOUNT & PAYMENT METHOD */}
          {selectedLoan && (
            <>
              <View style={styles.section}>
                <Text style={styles.formLabel}>Collection Amount (₹) <Text style={styles.reqStar}>*</Text></Text>
                <TextInput
                  style={styles.amountInput}
                  value={amount}
                  onChangeText={setAmount}
                  placeholder="Enter amount"
                  placeholderTextColor="#93C5FD"
                  keyboardType="numeric"
                />
                <Text style={styles.fieldHint}>
                  Suggested daily installment: {formatCurrency(selectedLoan.installmentAmount)} • Remaining balance: {formatCurrency(selectedLoan.remainingBalance)}
                </Text>
              </View>

              <View style={styles.section}>
                <Text style={styles.formLabel}>Payment Method</Text>
                <View style={styles.methodRow}>
                  {(['Cash', 'GPay'] as const).map((method) => (
                    <TouchableOpacity
                      key={method}
                      style={[styles.methodBtn, paymentMethod === method && styles.methodBtnActive]}
                      onPress={() => setPaymentMethod(method)}
                    >
                      <Text style={[styles.methodBtnText, paymentMethod === method && styles.methodBtnTextActive]}>
                        {method}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {paymentMethod !== 'Cash' && (
                <View style={styles.section}>
                  <Text style={styles.formLabel}>Transaction Reference / UTR Number</Text>
                  <TextInput
                    style={styles.textInput}
                    value={referenceNumber}
                    onChangeText={setReferenceNumber}
                    placeholder="e.g. GPay Ref / 12-digit UTR"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
              )}

              <View style={styles.section}>
                <Text style={styles.formLabel}>Collection Remarks / Notes</Text>
                <TextInput
                  style={styles.textInput}
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="e.g. Field route installment collected"
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <TouchableOpacity 
                style={[styles.btnSubmit, isSubmitting && styles.btnDisabled]} 
                onPress={handleSubmitCollection} 
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <>
                    <Feather name="check-circle" size={18} color="#FFF" style={{ marginRight: 8 }} />
                    <Text style={styles.btnSubmitText}>Submit Collection & Generate Receipt</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}

        </View>
      </ScrollView>

      {/* Official Receipt Modal */}
      <ReceiptModal
        visible={isReceiptModalVisible}
        onClose={() => {
          setIsReceiptModalVisible(false);
          router.push('/(tabs)/collections');
        }}
        receipt={receiptData}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  topBackNavRow: {
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignSelf: 'flex-start',
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
  },
  section: {
    marginBottom: 18,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  reqStar: {
    color: '#EF4444',
  },
  changeLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '600',
  },
  suggestionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginTop: 6,
    overflow: 'hidden',
  },
  suggestionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  sugName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  sugMeta: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
  },
  sugDivBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  sugDivText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2563EB',
  },
  pickerWrapper: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
  },
  picker: {
    height: 44,
  },
  multiBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  multiBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1E40AF',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: 12,
    borderRadius: 12,
  },
  warningText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#B45309',
    flex: 1,
  },
  loansContainer: {
    gap: 10,
  },
  loanCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 14,
  },
  loanCardSelected: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  loanCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#94A3B8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleActive: {
    borderColor: '#2563EB',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#2563EB',
  },
  loanNumber: {
    fontSize: 14,
    fontWeight: '800',
    color: '#334155',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  loanNumberActive: {
    color: '#1D4ED8',
  },
  installmentPill: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  loanCardMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  metricValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 2,
  },
  metricBalance: {
    fontSize: 13,
    fontWeight: '900',
    color: '#BE123C',
    marginTop: 2,
  },
  amountInput: {
    backgroundColor: '#F0F9FF',
    borderWidth: 2,
    borderColor: '#3B82F6',
    borderRadius: 14,
    height: 52,
    fontSize: 22,
    fontWeight: '900',
    color: '#1E40AF',
    paddingHorizontal: 16,
  },
  fieldHint: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 5,
  },
  methodRow: {
    flexDirection: 'row',
    gap: 10,
  },
  methodBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  methodBtnActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  methodBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  methodBtnTextActive: {
    color: '#FFFFFF',
  },
  textInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    height: 44,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  btnSubmit: {
    backgroundColor: '#2563EB',
    borderRadius: 16,
    height: 50,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  btnSubmitText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
