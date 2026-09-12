import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';

export function Dropdown({ selectedValue, onValueChange, items, style, itemStyle }: any) {
  const [modalVisible, setModalVisible] = useState(false);

  const selectedItem = items.find((item: any) => item.value === selectedValue);
  const label = selectedItem ? selectedItem.label : 'Select...';

  return (
    <>
      <TouchableOpacity 
        style={[styles.container, style]} 
        onPress={() => setModalVisible(true)}
      >
        <Text style={[styles.selectedText, itemStyle]}>{label}</Text>
        <Feather name="chevron-down" size={20} color="#6B7280" />
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent={true} animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setModalVisible(false)}>
          <View style={styles.dropdownMenu}>
            <FlatList
              data={items}
              keyExtractor={(item, index) => item.value ? item.value.toString() : index.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.dropdownItem}
                  onPress={() => {
                    onValueChange(item.value);
                    setModalVisible(false);
                  }}
                >
                  <Text style={[styles.itemText, { color: item.color || '#1E293B' }, selectedValue === item.value && styles.activeItemText]}>
                    {item.label}
                  </Text>
                  {selectedValue === item.value && (
                    <Feather name="check" size={16} color="#3B82F6" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  selectedText: {
    fontSize: 14,
    color: '#0F172A',
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownMenu: {
    backgroundColor: '#FFF',
    width: '80%',
    maxHeight: '50%',
    borderRadius: 12,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  itemText: {
    fontSize: 14,
  },
  activeItemText: {
    fontWeight: 'bold',
    color: '#3B82F6',
  }
});
