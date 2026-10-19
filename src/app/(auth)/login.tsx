import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { loginApi, API_BASE_URL } from '@/api/api';
import { Feather, MaterialIcons } from '@expo/vector-icons';

export default function LoginScreen() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { loginSession } = useAuth();

  const handleLogin = async () => {
    if (!identifier || !password) {
      Alert.alert('Error', 'Please enter both identifier and password.');
      return;
    }

    setLoading(true);
    try {
      const response = await loginApi(identifier, password);
      if (response?.success && response?.data?.sessionId) {
        await loginSession(response.data.sessionId, response.data.user || {});
      } else {
        Alert.alert('Login Failed', response?.message || 'Invalid credentials');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      let message = 'An error occurred during login. Please try again.';
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error' || !error.response) {
        message = `Cannot reach backend server at ${API_BASE_URL}.\n\nPlease ensure your device is on the same Wi-Fi network and Apache/XAMPP server is active.`;
      } else if (error.response?.data?.message) {
        message = error.response.data.message;
      }
      Alert.alert('Network / Connection Error', message);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminDemo = () => {
    setIdentifier('ADMIN001');
    setPassword('admin123');
  };

  const handleEmployeeDemo = () => {
    setIdentifier('EMP1');
    setPassword('password123');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.content}>
          {/* Header Section */}
          <View style={styles.header}>
            <Image 
              source={require('../../../assets/images/sr-logo.png')} 
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.title}>SR FINANCE</Text>
            <Text style={styles.subtitle}>GROW YOUR BUSINESS</Text>
          </View>

          {/* Login Card */}
          <View style={styles.card}>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email / Employee ID</Text>
              <View style={styles.inputContainer}>
                <Feather name="user" size={18} color="#8E8E93" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={identifier}
                  onChangeText={setIdentifier}
                  placeholder="Enter email or employee ID"
                  placeholderTextColor="#C7C7CC"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.inputContainer}>
                <Feather name="lock" size={18} color="#8E8E93" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter password"
                  placeholderTextColor="#C7C7CC"
                  secureTextEntry={!showPassword}
                  editable={!loading}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                  <Feather name={showPassword ? "eye-off" : "eye"} size={18} color="#8E8E93" />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>LOGIN</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Demo Credentials */}
          <View style={styles.demoSection}>
            <Text style={styles.demoTitle}>QUICK DEMO CREDENTIALS:</Text>
            <View style={styles.demoButtonsContainer}>
              <TouchableOpacity style={styles.demoButton} onPress={handleAdminDemo}>
                <MaterialIcons name="security" size={14} color="#2A52BE" />
                <Text style={styles.demoButtonText}>Admin Login</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.demoButton} onPress={handleEmployeeDemo}>
                <Feather name="user" size={14} color="#2A52BE" />
                <Text style={styles.demoButtonText}>Employee Login</Text>
              </TouchableOpacity>
            </View>
          </View>

        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FCFCFC',
  },
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logo: {
    width: 100,
    height: 100,
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A1A',
    letterSpacing: 1,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 10,
    fontWeight: '600',
    color: '#777777',
    letterSpacing: 1.5,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    ...Platform.select({
      web: {
        boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.05)',
      },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
      }
    }),
    marginBottom: 32,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 12,
    height: 50,
    backgroundColor: '#FFFFFF',
  },
  inputIcon: {
    paddingLeft: 16,
    paddingRight: 10,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: '#1A1A1A',
  },
  eyeIcon: {
    paddingHorizontal: 16,
    height: '100%',
    justifyContent: 'center',
  },
  button: {
    backgroundColor: '#3465D9',
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    backgroundColor: '#8FAEF5',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  demoSection: {
    alignItems: 'center',
  },
  demoTitle: {
    fontSize: 10,
    fontWeight: '600',
    color: '#8E8E93',
    letterSpacing: 1,
    marginBottom: 12,
  },
  demoButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  demoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    gap: 6,
  },
  demoButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1A1A1A',
  },
});
