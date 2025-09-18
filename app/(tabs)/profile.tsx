import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Switch,
  Alert,
} from 'react-native';
import {
  User,
  Settings,
  Bell,
  Shield,
  Heart,
  FileText,
  HelpCircle,
  LogOut,
  ChevronRight,
  Moon,
  Smartphone,
  Database,
  Lock,
  Info,
} from 'lucide-react-native';

export default function ProfileScreen() {
  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [biometricAuth, setBiometricAuth] = useState(false);
  const [dataSync, setDataSync] = useState(true);

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: () => console.log('Logged out') }
      ]
    );
  };

  const renderMenuItem = (
    icon: React.ReactNode,
    title: string,
    subtitle?: string,
    onPress?: () => void,
    showArrow: boolean = true,
    rightElement?: React.ReactNode
  ) => (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      <View style={styles.menuItemLeft}>
        {icon}
        <View style={styles.menuItemText}>
          <Text style={styles.menuItemTitle}>{title}</Text>
          {subtitle && <Text style={styles.menuItemSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <View style={styles.menuItemRight}>
        {rightElement}
        {showArrow && <ChevronRight size={20} color="#94A3B8" />}
      </View>
    </TouchableOpacity>
  );

  const renderSectionHeader = (title: string) => (
    <Text style={styles.sectionHeader}>{title}</Text>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Profile Info */}
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            <User size={32} color="#2563EB" />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>John Doe</Text>
            <Text style={styles.profileEmail}>john.doe@email.com</Text>
          </View>
          <TouchableOpacity style={styles.editProfileButton}>
            <Text style={styles.editProfileText}>Edit</Text>
          </TouchableOpacity>
        </View>

        {/* Health Overview */}
        <View style={styles.healthOverview}>
          <Text style={styles.overviewTitle}>Health Overview</Text>
          <View style={styles.healthStats}>
            <View style={styles.healthStat}>
              <Text style={styles.healthStatNumber}>12</Text>
              <Text style={styles.healthStatLabel}>Medicines</Text>
            </View>
            <View style={styles.healthStat}>
              <Text style={[styles.healthStatNumber, { color: '#059669' }]}>89%</Text>
              <Text style={styles.healthStatLabel}>Adherence</Text>
            </View>
            <View style={styles.healthStat}>
              <Text style={[styles.healthStatNumber, { color: '#DC2626' }]}>2</Text>
              <Text style={styles.healthStatLabel}>Expiring</Text>
            </View>
          </View>
        </View>

        {/* Preferences */}
        {renderSectionHeader('Preferences')}
        <View style={styles.menuSection}>
          {renderMenuItem(
            <Bell size={24} color="#2563EB" />,
            'Notifications',
            'Reminder alerts and updates',
            undefined,
            false,
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ false: '#E2E8F0', true: '#BFDBFE' }}
              thumbColor={notifications ? '#2563EB' : '#94A3B8'}
            />
          )}
          {renderMenuItem(
            <Moon size={24} color="#2563EB" />,
            'Dark Mode',
            'Switch to dark theme',
            undefined,
            false,
            <Switch
              value={darkMode}
              onValueChange={setDarkMode}
              trackColor={{ false: '#E2E8F0', true: '#BFDBFE' }}
              thumbColor={darkMode ? '#2563EB' : '#94A3B8'}
            />
          )}
          {renderMenuItem(
            <Smartphone size={24} color="#2563EB" />,
            'App Language',
            'English',
            () => console.log('Language settings')
          )}
        </View>

        {/* Privacy & Security */}
        {renderSectionHeader('Privacy & Security')}
        <View style={styles.menuSection}>
          {renderMenuItem(
            <Lock size={24} color="#2563EB" />,
            'Biometric Authentication',
            'Use fingerprint or Face ID',
            undefined,
            false,
            <Switch
              value={biometricAuth}
              onValueChange={setBiometricAuth}
              trackColor={{ false: '#E2E8F0', true: '#BFDBFE' }}
              thumbColor={biometricAuth ? '#2563EB' : '#94A3B8'}
            />
          )}
          {renderMenuItem(
            <Shield size={24} color="#2563EB" />,
            'Privacy Settings',
            'Manage your data and privacy',
            () => console.log('Privacy settings')
          )}
          {renderMenuItem(
            <Database size={24} color="#2563EB" />,
            'Data Sync',
            'Sync data across devices',
            undefined,
            false,
            <Switch
              value={dataSync}
              onValueChange={setDataSync}
              trackColor={{ false: '#E2E8F0', true: '#BFDBFE' }}
              thumbColor={dataSync ? '#2563EB' : '#94A3B8'}
            />
          )}
        </View>

        {/* Health Data */}
        {renderSectionHeader('Health Data')}
        <View style={styles.menuSection}>
          {renderMenuItem(
            <Heart size={24} color="#DC2626" />,
            'Health Records',
            'View your health information',
            () => console.log('Health records')
          )}
          {renderMenuItem(
            <FileText size={24} color="#2563EB" />,
            'Export Data',
            'Download your medicine data',
            () => console.log('Export data')
          )}
          {renderMenuItem(
            <Settings size={24} color="#2563EB" />,
            'Data Management',
            'Backup and restore options',
            () => console.log('Data management')
          )}
        </View>

        {/* Support */}
        {renderSectionHeader('Support')}
        <View style={styles.menuSection}>
          {renderMenuItem(
            <HelpCircle size={24} color="#2563EB" />,
            'Help Center',
            'Get help and support',
            () => console.log('Help center')
          )}
          {renderMenuItem(
            <Info size={24} color="#2563EB" />,
            'About AR Pharma Lens+',
            'Version 1.0.0',
            () => console.log('About app')
          )}
          {renderMenuItem(
            <FileText size={24} color="#2563EB" />,
            'Terms & Privacy Policy',
            'Legal information',
            () => console.log('Legal')
          )}
        </View>

        {/* Sign Out */}
        <View style={styles.signOutSection}>
          <TouchableOpacity style={styles.signOutButton} onPress={handleLogout}>
            <LogOut size={20} color="#DC2626" />
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: 24,
    color: '#1E293B',
  },
  scrollView: {
    flex: 1,
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
    marginBottom: 20,
  },
  avatarContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EBF4FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontFamily: 'Inter-Bold',
    fontSize: 20,
    color: '#1E293B',
    marginBottom: 4,
  },
  profileEmail: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#64748B',
  },
  editProfileButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2563EB',
  },
  editProfileText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 14,
    color: '#2563EB',
  },
  healthOverview: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginBottom: 20,
  },
  overviewTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    color: '#1E293B',
    marginBottom: 16,
  },
  healthStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  healthStat: {
    alignItems: 'center',
  },
  healthStatNumber: {
    fontFamily: 'Inter-Bold',
    fontSize: 24,
    color: '#2563EB',
    marginBottom: 4,
  },
  healthStatLabel: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#64748B',
  },
  sectionHeader: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#374151',
    marginLeft: 20,
    marginBottom: 8,
    marginTop: 16,
  },
  menuSection: {
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuItemText: {
    marginLeft: 12,
    flex: 1,
  },
  menuItemTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#1E293B',
  },
  menuItemSubtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#64748B',
    marginTop: 2,
  },
  menuItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  signOutSection: {
    backgroundColor: '#FFFFFF',
    marginTop: 20,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  signOutText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#DC2626',
  },
  bottomSpacer: {
    height: 20,
  },
});