import React, { useState, useEffect } from 'react';
import { router } from 'expo-router';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView, 
  Alert, 
  Platform, 
  Image, 
  Modal, 
  TextInput, 
  ActivityIndicator 
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useFinance } from '@/context/FinanceContext';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { updateProfileApi, changePasswordApi } from '@/api/api';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';

const DEFAULT_AVATAR = 'https://i.pravatar.cc/150?img=11';

export default function ProfileScreen() {
  const { user, logoutSession, updateUser } = useAuth();
  const finance = useFinance();
  const settings = finance?.settings;
  const updateSettings = finance?.updateSettings;
  const refreshAllData = finance?.refreshAllData;
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';

  const [avatarUri, setAvatarUri] = useState<string>(
    user?.avatar || user?.photo || DEFAULT_AVATAR
  );

  useEffect(() => {
    if (user?.avatar || user?.photo) {
      setAvatarUri(user?.avatar || user?.photo);
    }
  }, [user?.avatar, user?.photo]);

  // Edit Profile Modal State
  const [isEditProfileVisible, setIsEditProfileVisible] = useState(false);
  const [editName, setEditName] = useState(user?.name || 'SR Finance Admin');
  const [editEmail, setEditEmail] = useState(user?.email || 'admin@gmail.com');
  const [editPhone, setEditPhone] = useState(user?.phone || user?.mobile || '');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Change Password Modal State
  const [isPasswordModalVisible, setIsPasswordModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Avatar Modal State
  const [isAvatarModalVisible, setIsAvatarModalVisible] = useState(false);
  const [customAvatarInput, setCustomAvatarInput] = useState('');

  // Handle Edit Profile Save
  const handleOpenEditProfile = () => {
    setEditName(user?.name || 'SR Finance Admin');
    setEditEmail(user?.email || 'admin@gmail.com');
    setEditPhone(user?.phone || user?.mobile || '');
    setIsEditProfileVisible(true);
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('Validation Error', 'Full Name is required.');
      return;
    }
    if (!editEmail.trim()) {
      Alert.alert('Validation Error', 'Email Address is required.');
      return;
    }

    setIsUpdatingProfile(true);
    try {
      const res = await updateProfileApi({
        name: editName.trim(),
        email: editEmail.trim(),
        phone: editPhone.trim(),
      });

      if (res?.success) {
        await updateUser({
          name: editName.trim(),
          email: editEmail.trim(),
          phone: editPhone.trim(),
          mobile: editPhone.trim(),
        });
        setIsEditProfileVisible(false);
        Alert.alert('Success', 'Profile updated successfully!');
      } else {
        Alert.alert('Error', res?.message || 'Failed to update profile.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  // Handle Change Password Save
  const handleOpenPasswordModal = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setIsPasswordModalVisible(true);
  };

  const handleSavePassword = async () => {
    if (!currentPassword.trim()) {
      Alert.alert('Validation Error', 'Please enter your current password.');
      return;
    }
    if (!newPassword || newPassword.length < 4) {
      Alert.alert('Validation Error', 'New password must be at least 4 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Validation Error', 'New password and confirmation password do not match.');
      return;
    }
    if (currentPassword === newPassword) {
      Alert.alert('Validation Error', 'New password cannot be the same as current password.');
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await changePasswordApi({
        currentPassword: currentPassword.trim(),
        newPassword: newPassword.trim(),
        confirmPassword: confirmPassword.trim(),
        identifier: user?.email || user?.employeeId || 'admin@gmail.com',
        userId: user?.id,
      });

      if (res?.success) {
        setIsPasswordModalVisible(false);
        Alert.alert('Success', res?.message || 'Password changed successfully!');
      } else {
        Alert.alert('Error', res?.message || 'Failed to update password. Please check your current password.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to update password. Please check your current password.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Handle Logo Actions
  const handleRemoveLogo = () => {
    Alert.alert('Remove Logo', 'Are you sure you want to remove the custom company logo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          updateSettings({ companyLogo: null });
          Alert.alert('Success', 'Company logo reset to default.');
        },
      },
    ]);
  };

  const handleChangeLogo = () => {
    Alert.alert(
      'Company Logo',
      'The official SR FINANCE logo is currently active. Would you like to reset to standard or keep existing?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Reset to Default', 
          onPress: () => {
            updateSettings({ companyLogo: null });
            Alert.alert('Success', 'Official SR Finance logo set as default.');
          } 
        }
      ]
    );
  };

  const [isPickingImage, setIsPickingImage] = useState(false);
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);

  // Save Avatar (both to Backend Database & AuthContext)
  const saveAvatar = async (newUri: string) => {
    setIsSavingAvatar(true);
    try {
      const res = await updateProfileApi({ avatar: newUri });
      if (res && res.success) {
        const savedAvatar = res.data?.avatar || res.data?.photo || newUri;
        setAvatarUri(savedAvatar);
        await updateUser({ avatar: savedAvatar, photo: savedAvatar });
        if (typeof refreshAllData === 'function') {
          refreshAllData();
        }
        Alert.alert('Success', 'Profile photo updated and saved permanently to database!');
      } else {
        throw new Error(res?.message || 'Failed to update profile in database.');
      }
    } catch (err: any) {
      console.error('Profile avatar update error:', err);
      setAvatarUri(user?.avatar || user?.photo || DEFAULT_AVATAR);
      Alert.alert(
        'Upload Failed',
        err.response?.data?.message || err?.message || 'Failed to save profile photo to database. Please check your network connection and try again.'
      );
    } finally {
      setIsSavingAvatar(false);
    }
  };

  // Pick Image from Mobile Gallery
  const handlePickFromGallery = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Please allow gallery access to choose a profile picture from your device.');
        return;
      }

      setIsPickingImage(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        let base64String = asset.base64;
        if (!base64String && asset.uri) {
          try {
            base64String = await FileSystem.readAsStringAsync(asset.uri, {
              encoding: FileSystem.EncodingType.Base64,
            });
          } catch (fsErr) {
            console.warn('Could not read file as base64:', fsErr);
          }
        }

        if (!base64String) {
          Alert.alert('Error', 'Unable to process the selected photo. Please choose another image.');
          return;
        }

        const avatarData = `data:image/jpeg;base64,${base64String}`;
        setIsAvatarModalVisible(false);
        await saveAvatar(avatarData);
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to select image from device.');
    } finally {
      setIsPickingImage(false);
    }
  };

  // Capture Image with Mobile Camera
  const handleTakePhoto = async () => {
    try {
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Please allow camera access to take a profile picture.');
        return;
      }

      setIsPickingImage(true);
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        let base64String = asset.base64;
        if (!base64String && asset.uri) {
          try {
            base64String = await FileSystem.readAsStringAsync(asset.uri, {
              encoding: FileSystem.EncodingType.Base64,
            });
          } catch (fsErr) {
            console.warn('Could not read captured camera photo as base64:', fsErr);
          }
        }

        if (!base64String) {
          Alert.alert('Error', 'Unable to process the captured photo. Please try again.');
          return;
        }

        const avatarData = `data:image/jpeg;base64,${base64String}`;
        setIsAvatarModalVisible(false);
        await saveAvatar(avatarData);
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to capture photo with camera.');
    } finally {
      setIsPickingImage(false);
    }
  };

  const handleSelectAvatarPreset = async (presetUri: string) => {
    setIsAvatarModalVisible(false);
    await saveAvatar(presetUri);
  };

  const handleCustomAvatarSave = async () => {
    if (!customAvatarInput.trim()) return;
    setIsAvatarModalVisible(false);
    await saveAvatar(customAvatarInput.trim());
  };

  // Handle Logout
  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout from SR FINANCE?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logoutSession },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
      {/* Top Back Navigation Bar */}
      <View style={styles.topBackNavRow}>
        <TouchableOpacity 
          style={styles.backBtn}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={16} color="#2563EB" style={{ marginRight: 6 }} />
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>
      </View>

      {/* ========================================================================= */}
      {/* 1. HERO PROFILE BANNER CARD                                               */}
      {/* ========================================================================= */}
      <View style={styles.heroCard}>
        {/* Large Avatar Container */}
        <TouchableOpacity 
          style={styles.avatarWrapper}
          onPress={() => setIsAvatarModalVisible(true)}
          activeOpacity={0.85}
          disabled={isSavingAvatar}
        >
          <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
          {isSavingAvatar ? (
            <View style={[styles.cameraBtn, { backgroundColor: '#FFFFFF' }]}>
              <ActivityIndicator size="small" color="#2563EB" />
            </View>
          ) : (
            <View style={styles.cameraBtn}>
              <Feather name="camera" size={15} color="#2563EB" />
            </View>
          )}
        </TouchableOpacity>

        {/* Upload Photo Button Pill */}
        <TouchableOpacity 
          style={[styles.changePhotoPill, isSavingAvatar && { opacity: 0.75 }]}
          onPress={() => setIsAvatarModalVisible(true)}
          activeOpacity={0.8}
          disabled={isSavingAvatar}
        >
          {isSavingAvatar ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.changePhotoPillText}>Saving to Database...</Text>
            </>
          ) : (
            <>
              <Feather name="upload" size={12} color="#FFFFFF" style={{ marginRight: 5 }} />
              <Text style={styles.changePhotoPillText}>Upload Photo</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Profile Subtitle */}
        <Text style={styles.heroSubtitle}>
          {isAdmin ? 'ADMINISTRATOR PROFILE' : 'EMPLOYEE PROFILE'}
        </Text>

        {/* User Name */}
        <Text style={styles.heroName}>
          {user?.name || (isAdmin ? 'SR Finance Admin' : 'Employee')}
        </Text>

        {/* User Email */}
        <View style={styles.heroEmailRow}>
          <Feather name="mail" size={13} color="rgba(255, 255, 255, 0.85)" style={{ marginRight: 6 }} />
          <Text style={styles.heroEmail}>
            {user?.email || (isAdmin ? 'admin@gmail.com' : 'employee@srfinance.com')}
          </Text>
        </View>

        {/* Badges Row 1 */}
        <View style={styles.heroBadgesRow}>
          <View style={styles.heroPillWhite}>
            <Feather name="shield" size={12} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.heroPillWhiteText}>
              {isAdmin ? 'ADMINISTRATOR' : 'COLLECTION AGENT'}
            </Text>
          </View>

          <View style={styles.heroPillActive}>
            <View style={styles.heroGreenDot} />
            <Text style={styles.heroPillActiveText}>Active</Text>
          </View>
        </View>

        {/* Badges Row 2 (Company Name) */}
        <View style={styles.heroCompanyPill}>
          <FontAwesome5 name="building" size={11} color="#FFFFFF" style={{ marginRight: 6 }} />
          <Text style={styles.heroCompanyPillText}>
            {settings?.companyName || 'SR FINANCE'}
          </Text>
        </View>
      </View>

      {/* ========================================================================= */}
      {/* 2. ACCOUNT INFORMATION CARD                                               */}
      {/* ========================================================================= */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <Feather name="user" size={18} color="#2563EB" style={{ marginRight: 8 }} />
            <Text style={styles.cardTitle}>Account Information</Text>
          </View>
          <TouchableOpacity 
            style={styles.editProfileBtn}
            onPress={handleOpenEditProfile}
            activeOpacity={0.8}
          >
            <Feather name="edit" size={12} color="#2563EB" style={{ marginRight: 4 }} />
            <Text style={styles.editProfileBtnText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Details Rows */}
        <View style={styles.infoRowsContainer}>
          {/* Row 1: Full Name */}
          <View style={styles.infoRow}>
            <View style={styles.infoLabelGroup}>
              <Feather name="user" size={14} color="#9CA3AF" style={styles.infoIcon} />
              <Text style={styles.infoLabel}>Full Name</Text>
            </View>
            <Text style={styles.infoValue}>
              {user?.name || (isAdmin ? 'SR Finance Admin' : 'Employee')}
            </Text>
          </View>

          {/* Row 2: Email Address */}
          <View style={styles.infoRow}>
            <View style={styles.infoLabelGroup}>
              <Feather name="mail" size={14} color="#9CA3AF" style={styles.infoIcon} />
              <Text style={styles.infoLabel}>Email Address</Text>
            </View>
            <Text style={styles.infoValue}>
              {user?.email || (isAdmin ? 'admin@gmail.com' : 'employee@srfinance.com')}
            </Text>
          </View>

          {/* Row 3: Role & Designation */}
          <View style={styles.infoRow}>
            <View style={styles.infoLabelGroup}>
              <Feather name="shield" size={14} color="#9CA3AF" style={styles.infoIcon} />
              <Text style={styles.infoLabel}>Role & Designation</Text>
            </View>
            <Text style={styles.infoValue}>
              {isAdmin ? 'ADMINISTRATOR' : 'COLLECTION AGENT'}
            </Text>
          </View>

          {/* Row 4: Company Name */}
          <View style={styles.infoRow}>
            <View style={styles.infoLabelGroup}>
              <FontAwesome5 name="building" size={13} color="#9CA3AF" style={styles.infoIcon} />
              <Text style={styles.infoLabel}>Company Name</Text>
            </View>
            <Text style={styles.infoValue}>
              {settings?.companyName || 'SR FINANCE'}
            </Text>
          </View>

          {/* Row: Profile Photo */}
          <View style={styles.infoRow}>
            <View style={styles.infoLabelGroup}>
              <Feather name="image" size={14} color="#9CA3AF" style={styles.infoIcon} />
              <Text style={styles.infoLabel}>Profile Photo</Text>
            </View>
            <TouchableOpacity 
              onPress={() => setIsAvatarModalVisible(true)}
              style={{ flexDirection: 'row', alignItems: 'center' }}
              activeOpacity={0.7}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#2563EB', marginRight: 4 }}>
                Upload from Device
              </Text>
              <Feather name="upload" size={13} color="#2563EB" />
            </TouchableOpacity>
          </View>

          {/* Row 5: Account Status */}
          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <View style={styles.infoLabelGroup}>
              <View style={styles.greenStatusDot} />
              <Text style={styles.infoLabel}>Account Status</Text>
            </View>
            <View style={styles.activeValueGroup}>
              <View style={styles.greenStatusDotSmall} />
              <Text style={styles.activeValueText}>Active</Text>
            </View>
          </View>
        </View>
      </View>

      {/* ========================================================================= */}
      {/* 3. CHANGE PASSWORD CARD (Admin Only)                                      */}
      {/* ========================================================================= */}
      {isAdmin && (
        <View style={styles.card}>
          <View style={styles.changePasswordHeader}>
            <Feather name="key" size={18} color="#D97706" style={{ marginRight: 10, marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Change Password</Text>
              <Text style={styles.cardSubtitle}>Update your login credentials securely</Text>
            </View>
          </View>

          <TouchableOpacity 
            style={styles.changePasswordBtn}
            onPress={handleOpenPasswordModal}
            activeOpacity={0.8}
          >
            <Text style={styles.changePasswordBtnText}>Change Password</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ========================================================================= */}
      {/* 4. COMPANY LOGO CARD                                                      */}
      {/* ========================================================================= */}
      {isAdmin && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <FontAwesome5 name="building" size={16} color="#4F46E5" style={{ marginRight: 8 }} />
              <Text style={styles.cardTitle}>Company Logo</Text>
            </View>
          </View>

          {/* Logo Display Box */}
          <View style={styles.logoDisplayContainer}>
            <View style={styles.logoBox}>
              <Image 
                source={require('../../../assets/images/sr-logo.png')}
                style={styles.logoImg}
                resizeMode="contain"
              />
              <TouchableOpacity 
                style={styles.logoDeleteBadge}
                onPress={handleRemoveLogo}
                activeOpacity={0.85}
              >
                <Feather name="trash-2" size={11} color="#FFF" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Logo Title & Subtitle */}
          <Text style={styles.logoTitle}>{settings?.companyName || 'SR FINANCE'}</Text>
          <Text style={styles.logoSubtitle}>
            Upload a logo to show in the menu and reports.
          </Text>

          {/* Logo Action Buttons */}
          <View style={styles.logoBtnRow}>
            <TouchableOpacity 
              style={styles.logoRemoveBtn}
              onPress={handleRemoveLogo}
              activeOpacity={0.8}
            >
              <Feather name="trash-2" size={13} color="#EF4444" style={{ marginRight: 6 }} />
              <Text style={styles.logoRemoveBtnText}>Remove</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.logoChangeBtn}
              onPress={handleChangeLogo}
              activeOpacity={0.8}
            >
              <Text style={styles.logoChangeBtnText}>Change</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ========================================================================= */}
      {/* 5. LOGOUT BUTTON                                                          */}
      {/* ========================================================================= */}
      <TouchableOpacity 
        style={styles.logoutBtn}
        onPress={handleLogout}
        activeOpacity={0.85}
      >
        <Feather name="log-out" size={18} color="#FFF" style={{ marginRight: 8 }} />
        <Text style={styles.logoutBtnText}>Logout</Text>
      </TouchableOpacity>

      {/* ========================================================================= */}
      {/* MODAL: EDIT PROFILE                                                       */}
      {/* ========================================================================= */}
      <Modal visible={isEditProfileVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScrollContent}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Edit Profile</Text>
                <TouchableOpacity onPress={() => setIsEditProfileVisible(false)}>
                  <Feather name="x" size={20} color="#6B7280" />
                </TouchableOpacity>
              </View>

              {/* Photo Preview & Change in Edit Modal */}
              <View style={{ alignItems: 'center', marginBottom: 16 }}>
                <TouchableOpacity 
                  onPress={() => {
                    setIsEditProfileVisible(false);
                    setTimeout(() => setIsAvatarModalVisible(true), 250);
                  }}
                  style={{ position: 'relative' }}
                  activeOpacity={0.8}
                >
                  <Image source={{ uri: avatarUri }} style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 2, borderColor: '#2563EB' }} />
                  <View style={{ position: 'absolute', bottom: 0, right: 0, backgroundColor: '#2563EB', borderRadius: 12, padding: 5, borderWidth: 1.5, borderColor: '#FFF' }}>
                    <Feather name="camera" size={12} color="#FFF" />
                  </View>
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={() => {
                    setIsEditProfileVisible(false);
                    setTimeout(() => setIsAvatarModalVisible(true), 250);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={{ fontSize: 12, color: '#2563EB', fontWeight: '700', marginTop: 6 }}>
                    Change Photo from Device
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Full Name *</Text>
              <TextInput 
                style={styles.inputField}
                value={editName}
                onChangeText={setEditName}
                placeholder="Full Name"
              />

              <Text style={styles.inputLabel}>Email Address *</Text>
              <TextInput 
                style={styles.inputField}
                value={editEmail}
                onChangeText={setEditEmail}
                placeholder="Email Address"
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Text style={styles.inputLabel}>Mobile / Phone Number</Text>
              <TextInput 
                style={styles.inputField}
                value={editPhone}
                onChangeText={setEditPhone}
                placeholder="Mobile Number"
                keyboardType="phone-pad"
              />

              <View style={styles.modalActionRow}>
                <TouchableOpacity 
                  style={styles.modalCancelBtn}
                  onPress={() => setIsEditProfileVisible(false)}
                >
                  <Text style={styles.modalCancelBtnText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.modalSaveBtn}
                  onPress={handleSaveProfile}
                  disabled={isUpdatingProfile}
                >
                  {isUpdatingProfile ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <Text style={styles.modalSaveBtnText}>Save Changes</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: CHANGE PASSWORD                                                    */}
      {/* ========================================================================= */}
      <Modal visible={isPasswordModalVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScrollContent}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Change Password</Text>
                <TouchableOpacity onPress={() => setIsPasswordModalVisible(false)}>
                  <Feather name="x" size={20} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Current Password *</Text>
              <View style={styles.passwordFieldWrapper}>
                <TextInput 
                  style={styles.passwordInput}
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  placeholder="Enter current password"
                  secureTextEntry={!showCurrentPass}
                />
                <TouchableOpacity onPress={() => setShowCurrentPass(!showCurrentPass)} style={styles.eyeBtn}>
                  <Feather name={showCurrentPass ? "eye" : "eye-off"} size={16} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>New Password *</Text>
              <View style={styles.passwordFieldWrapper}>
                <TextInput 
                  style={styles.passwordInput}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Enter new password (min 4 chars)"
                  secureTextEntry={!showNewPass}
                />
                <TouchableOpacity onPress={() => setShowNewPass(!showNewPass)} style={styles.eyeBtn}>
                  <Feather name={showNewPass ? "eye" : "eye-off"} size={16} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Confirm New Password *</Text>
              <View style={styles.passwordFieldWrapper}>
                <TextInput 
                  style={styles.passwordInput}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Re-enter new password"
                  secureTextEntry={!showConfirmPass}
                />
                <TouchableOpacity onPress={() => setShowConfirmPass(!showConfirmPass)} style={styles.eyeBtn}>
                  <Feather name={showConfirmPass ? "eye" : "eye-off"} size={16} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <View style={styles.modalActionRow}>
                <TouchableOpacity 
                  style={styles.modalCancelBtn}
                  onPress={() => setIsPasswordModalVisible(false)}
                >
                  <Text style={styles.modalCancelBtnText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.modalSaveBtn}
                  onPress={handleSavePassword}
                  disabled={isChangingPassword}
                >
                  {isChangingPassword ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <Text style={styles.modalSaveBtnText}>Update Password</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: CHANGE AVATAR                                                      */}
      {/* ========================================================================= */}
      <Modal visible={isAvatarModalVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Profile Photo</Text>
              <TouchableOpacity onPress={() => setIsAvatarModalVisible(false)}>
                <Feather name="x" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {isPickingImage ? (
              <View style={{ paddingVertical: 30, alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#2563EB" />
                <Text style={{ marginTop: 12, fontSize: 13, color: '#4B5563', fontWeight: '600' }}>Loading image...</Text>
              </View>
            ) : (
              <>
                <Text style={[styles.inputLabel, { marginBottom: 12, marginTop: 0 }]}>
                  Upload from your mobile device:
                </Text>

                {/* Option 1: Gallery */}
                <TouchableOpacity 
                  style={styles.deviceUploadBtn}
                  onPress={handlePickFromGallery}
                  activeOpacity={0.8}
                >
                  <View style={styles.deviceUploadIconWrap}>
                    <Feather name="image" size={20} color="#2563EB" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.deviceUploadTitle}>Choose from Gallery</Text>
                    <Text style={styles.deviceUploadSubtitle}>Select a photo from device storage</Text>
                  </View>
                  <Feather name="chevron-right" size={18} color="#9CA3AF" />
                </TouchableOpacity>

                {/* Option 2: Camera */}
                <TouchableOpacity 
                  style={[styles.deviceUploadBtn, { marginTop: 10 }]}
                  onPress={handleTakePhoto}
                  activeOpacity={0.8}
                >
                  <View style={[styles.deviceUploadIconWrap, { backgroundColor: '#ECFDF5' }]}>
                    <Feather name="camera" size={20} color="#059669" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.deviceUploadTitle}>Take Photo with Camera</Text>
                    <Text style={styles.deviceUploadSubtitle}>Snap a new picture right now</Text>
                  </View>
                  <Feather name="chevron-right" size={18} color="#9CA3AF" />
                </TouchableOpacity>

                {/* Separator */}
                <View style={styles.modalDividerRow}>
                  <View style={styles.modalDividerLine} />
                  <Text style={styles.modalDividerText}>OR CHOOSE PRESET</Text>
                  <View style={styles.modalDividerLine} />
                </View>

                {/* Presets */}
                <View style={styles.presetAvatarRow}>
                  {[11, 12, 13, 14, 15].map((num) => {
                    const uri = `https://i.pravatar.cc/150?img=${num}`;
                    return (
                      <TouchableOpacity 
                        key={num} 
                        style={[styles.presetAvatarBox, avatarUri === uri && styles.presetAvatarSelected]}
                        onPress={() => handleSelectAvatarPreset(uri)}
                      >
                        <Image source={{ uri }} style={styles.presetAvatarImg} />
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.modalActionRow}>
                  <TouchableOpacity 
                    style={styles.modalCancelBtn}
                    onPress={() => setIsAvatarModalVisible(false)}
                  >
                    <Text style={styles.modalCancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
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
  /* HERO CARD */
  heroCard: {
    backgroundColor: '#3B82F6',
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  avatarWrapper: {
    position: 'relative',
    width: 110,
    height: 110,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    overflow: 'visible',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 26,
  },
  cameraBtn: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  heroSubtitle: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.75)',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  heroName: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 4,
    textAlign: 'center',
  },
  heroEmailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  heroEmail: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  heroBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  heroPillWhite: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  heroPillWhiteText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroPillActive: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.45)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  heroGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
    marginRight: 6,
  },
  heroPillActiveText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6EE7B7',
  },
  heroCompanyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 5,
    marginTop: 8,
  },
  heroCompanyPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  /* STANDARD CARDS */
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  editProfileBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },

  /* INFO ROWS */
  infoRowsContainer: {
    marginTop: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIcon: {
    marginRight: 8,
    width: 16,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'right',
  },
  greenStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
    marginRight: 8,
  },
  activeValueGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  greenStatusDotSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#059669',
    marginRight: 5,
  },
  activeValueText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#059669',
  },

  /* CHANGE PASSWORD CARD */
  changePasswordHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  cardSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    marginTop: 2,
  },
  changePasswordBtn: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  changePasswordBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E40AF',
  },

  /* COMPANY LOGO CARD */
  logoDisplayContainer: {
    alignItems: 'flex-start',
    marginTop: 6,
  },
  logoBox: {
    position: 'relative',
    width: 84,
    height: 84,
    borderRadius: 16,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  logoDeleteBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  logoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
    marginTop: 12,
  },
  logoSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  logoBtnRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  logoRemoveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FEE2E2',
    borderRadius: 12,
    paddingVertical: 10,
  },
  logoRemoveBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#EF4444',
  },
  logoChangeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 10,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 2,
  },
  logoChangeBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  /* LOGOUT BUTTON */
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DC2626',
    borderRadius: 16,
    paddingVertical: 14,
    marginBottom: 30,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  logoutBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  /* MODALS */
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
    padding: 24,
    width: '90%',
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
    fontSize: 17,
    fontWeight: '800',
    color: '#111827',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
    marginTop: 8,
  },
  inputField: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    backgroundColor: '#F9FAFB',
    color: '#111827',
  },
  passwordFieldWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 12,
    marginBottom: 4,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 9,
    fontSize: 14,
    color: '#111827',
  },
  eyeBtn: {
    padding: 6,
  },
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 20,
  },
  modalCancelBtn: {
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
  },
  modalSaveBtn: {
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  presetAvatarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 6,
  },
  presetAvatarBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  presetAvatarSelected: {
    borderColor: '#2563EB',
  },
  presetAvatarImg: {
    width: '100%',
    height: '100%',
  },
  changePhotoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    marginBottom: 10,
  },
  changePhotoPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  deviceUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 12,
  },
  deviceUploadIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  deviceUploadTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 2,
  },
  deviceUploadSubtitle: {
    fontSize: 11,
    color: '#64748B',
  },
  modalDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 14,
  },
  modalDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  modalDividerText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94A3B8',
    paddingHorizontal: 10,
    letterSpacing: 0.5,
  },
});
