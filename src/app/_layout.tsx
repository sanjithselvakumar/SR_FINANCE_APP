import { Stack, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { useEffect } from 'react';
import { View, ActivityIndicator, Image, Text, Platform } from 'react-native';

function RootLayoutNav() {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      // Redirect to the login page
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      // Redirect to the tabs page
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading, segments]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' }}>
        <View style={{
          ...Platform.select({
            web: { boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.1)' },
            default: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 }
          }),
          backgroundColor: '#FFFFFF',
          borderRadius: 35,
          width: 160,
          height: 160,
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <Image 
            source={require('../../assets/images/sr-logo.png')} 
            style={{ width: 130, height: 130 }}
            resizeMode="contain"
          />
        </View>
        <Text style={{ marginTop: 30, fontSize: 22, fontWeight: '700', color: '#000000', letterSpacing: 0.5 }}>
          SR FINANCE
        </Text>
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}

import { FinanceProvider } from '@/context/FinanceContext';

export default function RootLayout() {
  return (
    <AuthProvider>
      <FinanceProvider>
        <RootLayoutNav />
      </FinanceProvider>
    </AuthProvider>
  );
}
