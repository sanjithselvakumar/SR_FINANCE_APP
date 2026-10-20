import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Share, Platform, Image } from 'react-native';
import { Feather, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';

export interface ReceiptData {
  receiptNumber: string;
  collectionId?: string;
  customerName: string;
  customerId: string | number;
  loanNumber?: string;
  loanId?: number | string | null;
  amount: number;
  paymentMethod: string;
  referenceNumber?: string;
  notes?: string;
  collectionDate: string;
  collectionTime?: string;
  employeeName?: string;
  employeeCode?: string;
  division?: string;
  divisionName?: string;
}

interface ReceiptModalProps {
  visible: boolean;
  onClose: () => void;
  receipt: ReceiptData | null;
}

const formatCurrency = (amount: number) => '₹' + Number(amount || 0).toLocaleString('en-IN');

export const formatReceiptDate = (dateStr?: string) => {
  if (!dateStr || dateStr === '0000-00-00' || String(dateStr).includes('NaN')) {
    const now = new Date();
    return now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  const cleanStr = String(dateStr).split('T')[0].trim();
  const parts = cleanStr.split('-');
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
      const d = new Date(year, month, day);
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }
  }
  return dateStr;
};

export const formatReceiptTime = (timeStr?: string) => {
  if (!timeStr || String(timeStr).includes('NaN')) return '';
  const clean = String(timeStr).trim();
  if (clean.toLowerCase().includes('am') || clean.toLowerCase().includes('pm')) {
    return clean;
  }
  const parts = clean.split(':');
  if (parts.length >= 2) {
    let hour = parseInt(parts[0], 10);
    const minute = parts[1].padStart(2, '0');
    if (!isNaN(hour)) {
      const ampm = hour >= 12 ? 'PM' : 'AM';
      hour = hour % 12;
      hour = hour ? hour : 12;
      return `${String(hour).padStart(2, '0')}:${minute} ${ampm}`;
    }
  }
  return clean;
};

export const formatReceiptDateTime = (dateStr?: string, timeStr?: string) => {
  const d = formatReceiptDate(dateStr);
  const t = formatReceiptTime(timeStr);
  if (d && t) return `${d} • ${t}`;
  return d || t || 'N/A';
};

export default function ReceiptModal({ visible, onClose, receipt }: ReceiptModalProps) {
  if (!receipt) return null;

  const formattedDateTime = formatReceiptDateTime(receipt.collectionDate, receipt.collectionTime);

  const handleShare = async () => {
    try {
      const shareText = 
`================================
   SR FINANCE - PAYMENT RECEIPT   
================================
Receipt No  : ${receipt.receiptNumber || receipt.collectionId || 'N/A'}
Date & Time : ${formattedDateTime}
--------------------------------
Customer    : ${receipt.customerName} (ID: ${receipt.customerId})
Loan Number : ${receipt.loanNumber || 'N/A'}
Amount Paid : ${formatCurrency(receipt.amount)}
Payment Mode: ${receipt.paymentMethod || 'Cash'}${receipt.referenceNumber ? `\nRef Number  : ${receipt.referenceNumber}` : ''}${receipt.notes ? `\nNotes       : ${receipt.notes}` : ''}
--------------------------------
Collected By: ${receipt.employeeName || 'Authorized Collector'}
Division    : ${receipt.division || receipt.divisionName || 'Division 1'}
================================
Thank you for your timely payment!`;

      await Share.share({
        title: `SR Finance Receipt - ${receipt.receiptNumber}`,
        message: shareText,
      });
    } catch (error) {
      console.error('Error sharing receipt:', error);
    }
  };

  return (
    <Modal visible={visible} transparent={true} animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={styles.badgeSuccess}>
                <Feather name="check" size={16} color="#059669" />
              </View>
              <Text style={styles.headerTitle}>Official Payment Receipt</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Feather name="x" size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent}>
            {/* Branding */}
            <View style={styles.brandRow}>
              <Image 
                source={require('../../assets/images/sr-logo.png')} 
                style={styles.logo} 
                resizeMode="contain" 
              />
              <View>
                <Text style={styles.companyName}>SR FINANCE</Text>
                <Text style={styles.companyTagline}>GROW YOUR BUSINESS</Text>
              </View>
            </View>

            {/* Receipt Number & Date Box */}
            <View style={styles.metaBox}>
              <View style={{ flex: 1 }}>
                <Text style={styles.metaLabel}>RECEIPT NUMBER</Text>
                <Text style={styles.metaValueHighlight}>{receipt.receiptNumber || receipt.collectionId || 'N/A'}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.metaLabel}>DATE & TIME</Text>
                <Text style={styles.metaValueDate}>
                  {formattedDateTime}
                </Text>
              </View>
            </View>

            {/* Amount Box */}
            <View style={styles.amountBox}>
              <Text style={styles.amountLabel}>AMOUNT COLLECTED</Text>
              <Text style={styles.amountValue}>{formatCurrency(receipt.amount)}</Text>
              <View style={styles.paymentMethodPill}>
                <MaterialIcons 
                  name={receipt.paymentMethod?.toLowerCase().includes('cash') ? 'payments' : 'account-balance'} 
                  size={14} 
                  color="#1E40AF" 
                  style={{ marginRight: 4 }}
                />
                <Text style={styles.paymentMethodText}>{receipt.paymentMethod || 'Cash'}</Text>
                {receipt.referenceNumber ? (
                  <Text style={styles.referenceText}> • Ref: {receipt.referenceNumber}</Text>
                ) : null}
              </View>
            </View>

            {/* Details Table */}
            <View style={styles.detailsTable}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Customer Name</Text>
                <Text style={styles.detailValueBold}>{receipt.customerName}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Customer ID</Text>
                <Text style={styles.detailValueCode}>{receipt.customerId}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Target Loan ID</Text>
                <View style={styles.loanBadge}>
                  <Text style={styles.loanBadgeText}>{receipt.loanNumber || (receipt.loanId ? `LN-${receipt.loanId}` : 'Primary Loan')}</Text>
                </View>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Division</Text>
                <Text style={styles.detailValue}>{receipt.division || receipt.divisionName || 'Division 1'}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Collector / Agent</Text>
                <Text style={styles.detailValue}>{receipt.employeeName || 'Authorized Collector'}</Text>
              </View>
              {receipt.notes ? (
                <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                  <Text style={styles.detailLabel}>Remarks</Text>
                  <Text style={[styles.detailValue, { flex: 1, textAlign: 'right' }]}>{receipt.notes}</Text>
                </View>
              ) : null}
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.footerRow}>
            <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
              <Feather name="share-2" size={16} color="#FFF" style={{ marginRight: 8 }} />
              <Text style={styles.shareBtnText}>Share Receipt</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.doneBtn} onPress={onClose}>
              <Text style={styles.doneBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    maxWidth: 480,
    borderRadius: 24,
    overflow: 'hidden',
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    backgroundColor: '#F9FAFB',
  },
  badgeSuccess: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
  },
  scrollContent: {
    padding: 20,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  logo: {
    width: 44,
    height: 44,
  },
  companyName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E3A8A',
    letterSpacing: 0.5,
  },
  companyTagline: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
    letterSpacing: 1,
  },
  metaBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 3,
  },
  metaValueHighlight: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  metaValueDate: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  amountBox: {
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: 18,
  },
  amountLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  amountValue: {
    fontSize: 32,
    fontWeight: '900',
    color: '#1E3A8A',
    marginBottom: 8,
  },
  paymentMethodPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  paymentMethodText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E40AF',
  },
  referenceText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#3B82F6',
  },
  detailsTable: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  detailLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 13,
    color: '#1F2937',
    fontWeight: '600',
  },
  detailValueBold: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '800',
  },
  detailValueCode: {
    fontSize: 13,
    color: '#2563EB',
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  loanBadge: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  loanBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1D4ED8',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  footerRow: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    backgroundColor: '#F9FAFB',
  },
  shareBtn: {
    flex: 2,
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  shareBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  doneBtn: {
    flex: 1,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
  },
  doneBtnText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '700',
  },
});
