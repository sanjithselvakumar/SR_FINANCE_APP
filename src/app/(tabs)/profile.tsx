import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Platform, Image, Modal, TextInput } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function ProfileScreen() {
  const { user, logoutSession } = useAuth();
  const { settings, setSettings, customers, employees, collections, loans } = useFinance();
  const router = useRouter();

  const [isSettingsModalVisible, setIsSettingsModalVisible] = useState(false);
  const [editCompanyName, setEditCompanyName] = useState(settings?.companyName || 'SR Finance');
  const [editBaseLocation, setEditBaseLocation] = useState(settings?.baseLocation || 'Kumbakonam');
  const [editInterestRate, setEditInterestRate] = useState(String(settings?.defaultInterestRate || 10));

  const handleSaveSettings = () => {
    setSettings({
      ...settings,
      companyName: editCompanyName,
      baseLocation: editBaseLocation,
      defaultInterestRate: Number(editInterestRate) || 10
    });
    setIsSettingsModalVisible(false);
    Alert.alert('Success', 'Company settings updated successfully!');
  };

  const handleExportData = async () => {
    try {
      const data = {
        settings,
        customers,
        employees,
        collections,
        loans,
        exportDate: new Date().toISOString()
      };
      const jsonString = JSON.stringify(data, null, 2);
      
      if (Platform.OS === 'web') {
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `SR_Finance_Backup_${new Date().getTime()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        Alert.alert('Success', 'Backup downloaded successfully.');
      } else {
        const fileName = `SR_Finance_Backup_${new Date().getTime()}.json`;
        const filePath = `${FileSystem.documentDirectory}${fileName}`;
        await FileSystem.writeAsStringAsync(filePath, jsonString, {
          encoding: FileSystem.EncodingType.UTF8
        });
        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(filePath, {
            mimeType: 'application/json',
            dialogTitle: 'Export Backup',
          });
        } else {
          Alert.alert('Sharing Unavailable', 'Sharing is not available on this device. File saved to documents.');
        }
      }
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Error', 'Failed to generate backup.');
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logoutSession }
    ]);
  };


  return (
    <ScrollView style={styles.container}>
      <View style={styles.headerCard}>
        <View style={styles.avatarContainer}>
           <Image source={{uri: 'https://i.pravatar.cc/150?img=11'}} style={styles.avatarImage} />
        </View>
        <Text style={styles.name}>{user?.name || 'SR Finance Admin'}</Text>
        <Text style={styles.email}>{user?.email || 'admin@srfinance.com'}</Text>
        
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>👑 {user?.role || 'ADMINISTRATOR'}</Text>
        </View>
      </View>

      <View style={styles.menuCard}>
        {/* Admin Features */}
        {user?.role === 'ADMIN' && (
          <>
            <TouchableOpacity style={styles.menuRow} onPress={() => {
              setEditCompanyName(settings?.companyName || 'SR Finance');
              setEditBaseLocation(settings?.baseLocation || 'Kumbakonam');
              setEditInterestRate(String(settings?.defaultInterestRate || 10));
              setIsSettingsModalVisible(true);
            }}>
              <Feather name="settings" size={20} color="#3B82F6" style={styles.menuIcon} />
              <Text style={styles.menuText}>Company Settings</Text>
              <Feather name="chevron-right" size={20} color="#9CA3AF" />
            </TouchableOpacity>
            <View style={styles.divider} />
            
            <TouchableOpacity style={styles.menuRow} onPress={handleExportData}>
              <Feather name="download-cloud" size={20} color="#10B981" style={styles.menuIcon} />
              <Text style={styles.menuText}>Export Data (Backup)</Text>
              <Feather name="chevron-right" size={20} color="#9CA3AF" />
            </TouchableOpacity>
            <View style={styles.divider} />
          </>
        )}

        <TouchableOpacity style={styles.menuRow} onPress={handleLogout}>
          <Feather name="log-out" size={20} color="#EF4444" style={styles.menuIcon} />
          <Text style={[styles.menuText, { color: '#EF4444' }]}>Logout Session</Text>
          <Feather name="chevron-right" size={20} color="#EF4444" />
        </TouchableOpacity>
      </View>

      {/* SETTINGS MODAL */}
      <Modal visible={isSettingsModalVisible} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Company Settings</Text>
            
            <Text style={styles.formLabel}>Company Name</Text>
            <TextInput
              style={styles.modalInput}
              value={editCompanyName}
              onChangeText={setEditCompanyName}
            />
            
            <Text style={styles.formLabel}>Base Location</Text>
            <TextInput
              style={styles.modalInput}
              value={editBaseLocation}
              onChangeText={setEditBaseLocation}
            />

            <Text style={styles.formLabel}>Default Interest Rate (%)</Text>
            <TextInput
              style={styles.modalInput}
              value={editInterestRate}
              onChangeText={setEditInterestRate}
              keyboardType="numeric"
            />

            <View style={styles.modalActionRow}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setIsSettingsModalVisible(false)}>
                <Text style={styles.btnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnSave} onPress={handleSaveSettings}>
                <Feather name="save" size={16} color="#FFF" style={{marginRight: 6}} />
                <Text style={styles.btnSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
    padding: 20,
  },
  headerCard: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 4,
    borderColor: '#EFF6FF',
  },
  avatarImage: {
    width: 92,
    height: 92,
    borderRadius: 46,
  },
  name: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  roleBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  roleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
    textTransform: 'uppercase',
  },
  menuCard: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 40,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 24,
  },
  menuIcon: {
    marginRight: 16,
    width: 24,
    textAlign: 'center',
  },
  menuText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginHorizontal: 24,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
    marginBottom: 8,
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
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 10,
  },
  btnCancel: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  btnCancelText: {
    color: '#6B7280',
    fontWeight: '600',
  },
  btnSave: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3B82F6',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  btnSaveText: {
    color: '#FFF',
    fontWeight: '600',
  }
});
