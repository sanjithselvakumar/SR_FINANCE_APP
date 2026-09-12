import { Tabs, router } from 'expo-router';
import { MaterialIcons, FontAwesome5, Feather } from '@expo/vector-icons';
import { View, Image, Text, Platform, TouchableOpacity, Alert } from 'react-native';
import { useFinance } from '@/context/FinanceContext';

export default function TabLayout() {
  const { changeRequests } = useFinance();
  const pendingRequestsCount = changeRequests?.filter((cr: any) => cr.status === 'pending').length || 0;

  const handleBellPress = () => {
    if (pendingRequestsCount === 0) {
      Platform.OS === 'web' ? window.alert('No pending requests.') : Alert.alert('Notifications', 'No pending requests.');
    } else {
      const pendingList = changeRequests.filter((cr: any) => cr.status === 'pending');
      const messages = pendingList.map((cr: any) => `- ${cr.employeeName || 'Employee'}: ${cr.requestType || 'Change Request'}`).join('\n');
      const text = `Pending Requests (${pendingRequestsCount}):\n\n${messages}`;
      Platform.OS === 'web' ? window.alert(text) : Alert.alert('Pending Requests', messages);
    }
  };

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        tabBarActiveTintColor: '#2563EB',
        tabBarInactiveTintColor: '#6B7280',
        tabBarStyle: { 
          height: Platform.select({ ios: 85, default: 70 }), 
          paddingBottom: Platform.select({ ios: 25, default: 10 }), 
          paddingTop: 5, 
          backgroundColor: '#FFF' 
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          header: () => (
            <View style={{
              height: Platform.OS === 'web' ? 70 : 100,
              paddingTop: Platform.OS === 'web' ? 10 : 45,
              paddingHorizontal: 20,
              paddingBottom: 10,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#FFF',
              borderBottomWidth: 1,
              borderBottomColor: '#E5E7EB'
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Image source={require('../../../assets/images/sr-logo.png')} style={{ width: 44, height: 44, marginRight: 8 }} resizeMode="contain" />
                <Text style={{ fontSize: 16, fontWeight: '800', color: '#1F2937' }}>SR FINANCE</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                <TouchableOpacity onPress={handleBellPress} style={{ position: 'relative', width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: '#1F2937', alignItems: 'center', justifyContent: 'center' }}>
                   <Feather name="bell" size={18} color="#1F2937" />
                   {pendingRequestsCount > 0 && (
                     <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#EF4444', borderWidth: 1, borderColor: '#FFF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                       <Text style={{ color: '#FFF', fontSize: 10, fontWeight: 'bold' }}>{pendingRequestsCount}</Text>
                     </View>
                   )}
                </TouchableOpacity>
                <TouchableOpacity onPress={() => router.push('/(tabs)/profile')} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                   <Image source={{uri: 'https://i.pravatar.cc/100?img=11'}} style={{width: 40, height: 40}} />
                </TouchableOpacity>
              </View>
            </View>
          ),
          tabBarIcon: ({ color }) => <FontAwesome5 name="home" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="collections"
        options={{
          title: 'Collections',
          headerTitle: 'Collections',
          tabBarIcon: ({ color }) => <MaterialIcons name="receipt-long" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="customers"
        options={{
          title: 'Customers',
          headerTitle: 'Customers',
          tabBarIcon: ({ color }) => <FontAwesome5 name="store" size={18} color={color} />,
        }}
      />
      <Tabs.Screen
        name="loans"
        options={{
          title: 'Employees', // Renaming Loans to Employees in UI to match screenshot tabs visually without breaking route mapping
          headerTitle: 'Employees',
          tabBarIcon: ({ color }) => <FontAwesome5 name="users" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          headerTitle: 'Profile',
          tabBarIcon: ({ color }) => <Feather name="user" size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}
