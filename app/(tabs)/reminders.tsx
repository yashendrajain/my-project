import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Switch,
  Modal,
} from 'react-native';
import {
  Bell,
  Plus,
  Clock,
  Calendar,
  Pill,
  CheckCircle,
  X,
  Edit,
  Trash2,
  AlarmClock,
} from 'lucide-react-native';

interface Reminder {
  id: string;
  medicineName: string;
  dosage: string;
  time: string;
  frequency: 'daily' | 'weekly' | 'as-needed';
  days?: string[];
  isActive: boolean;
  nextDose: Date;
  adherenceScore: number;
}

export default function RemindersScreen() {
  const [selectedReminder, setSelectedReminder] = useState<Reminder | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const reminders: Reminder[] = [
    {
      id: '1',
      medicineName: 'Lisinopril',
      dosage: '10mg',
      time: '08:00',
      frequency: 'daily',
      isActive: true,
      nextDose: new Date(2025, 0, 20, 8, 0),
      adherenceScore: 92,
    },
    {
      id: '2',
      medicineName: 'Vitamin D3',
      dosage: '1000 IU',
      time: '09:00',
      frequency: 'daily',
      isActive: true,
      nextDose: new Date(2025, 0, 20, 9, 0),
      adherenceScore: 88,
    },
    {
      id: '3',
      medicineName: 'Aspirin',
      dosage: '81mg',
      time: '20:00',
      frequency: 'daily',
      isActive: false,
      nextDose: new Date(2025, 0, 20, 20, 0),
      adherenceScore: 75,
    },
    {
      id: '4',
      medicineName: 'Ibuprofen',
      dosage: '200mg',
      time: '12:00',
      frequency: 'as-needed',
      isActive: true,
      nextDose: new Date(2025, 0, 20, 12, 0),
      adherenceScore: 0, // As-needed medications don't have adherence scores
    },
  ];

  const [reminderStates, setReminderStates] = useState(
    reminders.reduce((acc, reminder) => {
      acc[reminder.id] = reminder.isActive;
      return acc;
    }, {} as Record<string, boolean>)
  );

  const toggleReminder = (id: string) => {
    setReminderStates(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const getAdherenceColor = (score: number) => {
    if (score >= 90) return '#059669';
    if (score >= 75) return '#F59E0B';
    return '#DC2626';
  };

  const getAdherenceLabel = (score: number) => {
    if (score >= 90) return 'Excellent';
    if (score >= 75) return 'Good';
    return 'Needs Improvement';
  };

  const formatNextDose = (date: Date) => {
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    if (diffHours < 1) {
      return `in ${diffMinutes} minutes`;
    } else if (diffHours < 24) {
      return `in ${diffHours} hours`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const renderReminderCard = (reminder: Reminder) => {
    const isActive = reminderStates[reminder.id];
    
    return (
      <TouchableOpacity
        key={reminder.id}
        style={[styles.reminderCard, !isActive && styles.inactiveCard]}
        onPress={() => setSelectedReminder(reminder)}
      >
        <View style={styles.reminderHeader}>
          <View style={styles.medicineInfo}>
            <Text style={[styles.medicineName, !isActive && styles.inactiveMedicineName]}>
              {reminder.medicineName}
            </Text>
            <Text style={[styles.medicineDosage, !isActive && styles.inactiveDosage]}>
              {reminder.dosage}
            </Text>
          </View>
          <Switch
            value={isActive}
            onValueChange={() => toggleReminder(reminder.id)}
            trackColor={{ false: '#E2E8F0', true: '#BFDBFE' }}
            thumbColor={isActive ? '#2563EB' : '#94A3B8'}
          />
        </View>

        <View style={styles.reminderDetails}>
          <View style={styles.detailRow}>
            <Clock size={16} color={isActive ? '#64748B' : '#94A3B8'} />
            <Text style={[styles.detailText, !isActive && styles.inactiveText]}>
              {reminder.time} • {reminder.frequency}
            </Text>
          </View>

          {isActive && (
            <View style={styles.detailRow}>
              <AlarmClock size={16} color="#64748B" />
              <Text style={styles.detailText}>
                Next dose: {formatNextDose(reminder.nextDose)}
              </Text>
            </View>
          )}

          {reminder.frequency !== 'as-needed' && (
            <View style={styles.adherenceContainer}>
              <View style={styles.adherenceInfo}>
                <Text style={styles.adherenceLabel}>Adherence:</Text>
                <View style={styles.adherenceScore}>
                  <View
                    style={[
                      styles.adherenceIndicator,
                      { backgroundColor: getAdherenceColor(reminder.adherenceScore) }
                    ]}
                  />
                  <Text style={[
                    styles.adherenceText,
                    { color: getAdherenceColor(reminder.adherenceScore) }
                  ]}>
                    {reminder.adherenceScore}% • {getAdherenceLabel(reminder.adherenceScore)}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const activeReminders = reminders.filter(r => reminderStates[r.id]);
  const overallAdherence = Math.round(
    reminders
      .filter(r => r.frequency !== 'as-needed')
      .reduce((sum, r) => sum + r.adherenceScore, 0) /
    reminders.filter(r => r.frequency !== 'as-needed').length
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Medication Reminders</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddModal(true)}
        >
          <Plus size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Overview Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Bell size={24} color="#2563EB" />
            <Text style={styles.statNumber}>{activeReminders.length}</Text>
            <Text style={styles.statLabel}>Active Reminders</Text>
          </View>
          <View style={styles.statCard}>
            <CheckCircle size={24} color={getAdherenceColor(overallAdherence)} />
            <Text style={[styles.statNumber, { color: getAdherenceColor(overallAdherence) }]}>
              {overallAdherence}%
            </Text>
            <Text style={styles.statLabel}>Overall Adherence</Text>
          </View>
        </View>

        {/* Today's Schedule */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Today's Schedule</Text>
          {activeReminders
            .filter(r => r.frequency === 'daily')
            .sort((a, b) => a.time.localeCompare(b.time))
            .map(reminder => (
              <View key={`today-${reminder.id}`} style={styles.todayReminderCard}>
                <View style={styles.timeContainer}>
                  <Text style={styles.timeText}>{reminder.time}</Text>
                </View>
                <View style={styles.medicineContainer}>
                  <Text style={styles.todayMedicineName}>{reminder.medicineName}</Text>
                  <Text style={styles.todayMedicineDosage}>{reminder.dosage}</Text>
                </View>
                <TouchableOpacity style={styles.checkButton}>
                  <CheckCircle size={20} color="#059669" />
                </TouchableOpacity>
              </View>
            ))}
        </View>

        {/* All Reminders */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>All Reminders</Text>
          {reminders.map(renderReminderCard)}
        </View>
      </ScrollView>

      {/* Reminder Detail Modal */}
      <Modal
        visible={!!selectedReminder}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Reminder Details</Text>
            <TouchableOpacity onPress={() => setSelectedReminder(null)}>
              <X size={24} color="#64748B" />
            </TouchableOpacity>
          </View>

          {selectedReminder && (
            <ScrollView style={styles.modalContent}>
              <View style={styles.reminderDetailHeader}>
                <Pill size={32} color="#2563EB" />
                <Text style={styles.reminderDetailName}>{selectedReminder.medicineName}</Text>
                <Text style={styles.reminderDetailDosage}>{selectedReminder.dosage}</Text>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Schedule</Text>
                <Text style={styles.detailSectionText}>
                  {selectedReminder.time} • {selectedReminder.frequency}
                </Text>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Next Dose</Text>
                <Text style={styles.detailSectionText}>
                  {selectedReminder.nextDose.toLocaleString()}
                </Text>
              </View>

              {selectedReminder.frequency !== 'as-needed' && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Adherence</Text>
                  <View style={styles.adherenceDetailContainer}>
                    <View style={[
                      styles.adherenceBar,
                      { width: `${selectedReminder.adherenceScore}%` },
                      { backgroundColor: getAdherenceColor(selectedReminder.adherenceScore) }
                    ]} />
                    <Text style={styles.adherenceDetailText}>
                      {selectedReminder.adherenceScore}% • {getAdherenceLabel(selectedReminder.adherenceScore)}
                    </Text>
                  </View>
                </View>
              )}

              <View style={styles.actionButtons}>
                <TouchableOpacity style={styles.editButton}>
                  <Edit size={20} color="#2563EB" />
                  <Text style={styles.editButtonText}>Edit Reminder</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.deleteButton}>
                  <Trash2 size={20} color="#DC2626" />
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>

      {/* Add Reminder Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Reminder</Text>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <X size={24} color="#64748B" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.addReminderContent}>
            <Text style={styles.addReminderText}>
              Set up medication reminders to help you stay on track with your treatment plan.
            </Text>
            <TouchableOpacity style={styles.createReminderButton}>
              <Text style={styles.createReminderButtonText}>Create New Reminder</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    marginHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statNumber: {
    fontFamily: 'Inter-Bold',
    fontSize: 28,
    color: '#2563EB',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
  sectionContainer: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    color: '#1E293B',
    marginBottom: 16,
  },
  todayReminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  timeContainer: {
    backgroundColor: '#EBF4FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 16,
  },
  timeText: {
    fontFamily: 'Inter-Bold',
    fontSize: 16,
    color: '#2563EB',
  },
  medicineContainer: {
    flex: 1,
  },
  todayMedicineName: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#1E293B',
  },
  todayMedicineDosage: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#64748B',
    marginTop: 2,
  },
  checkButton: {
    padding: 8,
  },
  reminderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  inactiveCard: {
    backgroundColor: '#F8FAFC',
    opacity: 0.7,
  },
  reminderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  medicineInfo: {
    flex: 1,
  },
  medicineName: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    color: '#1E293B',
    marginBottom: 4,
  },
  inactiveMedicineName: {
    color: '#94A3B8',
  },
  medicineDosage: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#64748B',
  },
  inactiveDosage: {
    color: '#94A3B8',
  },
  reminderDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#64748B',
  },
  inactiveText: {
    color: '#94A3B8',
  },
  adherenceContainer: {
    marginTop: 8,
  },
  adherenceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  adherenceLabel: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#64748B',
  },
  adherenceScore: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  adherenceIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  adherenceText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 14,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: 20,
    color: '#1E293B',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  reminderDetailHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  reminderDetailName: {
    fontFamily: 'Inter-Bold',
    fontSize: 24,
    color: '#1E293B',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  reminderDetailDosage: {
    fontFamily: 'Inter-Medium',
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
  },
  detailSection: {
    marginBottom: 24,
  },
  detailSectionTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#374151',
    marginBottom: 8,
  },
  detailSectionText: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#64748B',
    lineHeight: 24,
  },
  adherenceDetailContainer: {
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 12,
    position: 'relative',
    overflow: 'hidden',
  },
  adherenceBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    opacity: 0.2,
    borderRadius: 8,
  },
  adherenceDetailText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#374151',
    position: 'relative',
    zIndex: 1,
  },
  actionButtons: {
    gap: 12,
    marginTop: 32,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EBF4FF',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  editButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#2563EB',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  deleteButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#DC2626',
  },
  addReminderContent: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addReminderText: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  createReminderButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  createReminderButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
  },
});