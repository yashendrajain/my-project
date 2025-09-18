import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  Modal,
} from 'react-native';
import {
  Pill,
  Search,
  Plus,
  Calendar,
  Clock,
  AlertTriangle,
  X,
  Heart,
} from 'lucide-react-native';

interface Medicine {
  id: string;
  name: string;
  dosage: string;
  quantity: number;
  expiryDate: string;
  category: 'prescription' | 'otc' | 'supplement';
  frequency?: string;
  reminderTime?: string;
  sideEffects?: string[];
}

export default function CabinetScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const medicines: Medicine[] = [
    {
      id: '1',
      name: 'Ibuprofen',
      dosage: '200mg',
      quantity: 24,
      expiryDate: '2025-06-15',
      category: 'otc',
      frequency: 'As needed',
      sideEffects: ['Stomach upset', 'Dizziness']
    },
    {
      id: '2',
      name: 'Lisinopril',
      dosage: '10mg',
      quantity: 30,
      expiryDate: '2025-12-01',
      category: 'prescription',
      frequency: 'Daily',
      reminderTime: '08:00',
      sideEffects: ['Dry cough', 'Dizziness', 'Fatigue']
    },
    {
      id: '3',
      name: 'Vitamin D3',
      dosage: '1000 IU',
      quantity: 60,
      expiryDate: '2026-03-20',
      category: 'supplement',
      frequency: 'Daily',
      reminderTime: '09:00'
    },
    {
      id: '4',
      name: 'Aspirin',
      dosage: '81mg',
      quantity: 100,
      expiryDate: '2025-08-10',
      category: 'otc',
      frequency: 'Daily',
      reminderTime: '20:00',
      sideEffects: ['Stomach irritation', 'Bleeding risk']
    }
  ];

  const filteredMedicines = medicines.filter(medicine =>
    medicine.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getCategoryColor = (category: Medicine['category']) => {
    switch (category) {
      case 'prescription':
        return '#DC2626';
      case 'otc':
        return '#059669';
      case 'supplement':
        return '#7C3AED';
      default:
        return '#64748B';
    }
  };

  const getCategoryLabel = (category: Medicine['category']) => {
    switch (category) {
      case 'prescription':
        return 'Prescription';
      case 'otc':
        return 'Over-the-Counter';
      case 'supplement':
        return 'Supplement';
      default:
        return 'Unknown';
    }
  };

  const isExpiringSoon = (expiryDate: string) => {
    const expiry = new Date(expiryDate);
    const today = new Date();
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 30;
  };

  const renderMedicineCard = (medicine: Medicine) => (
    <TouchableOpacity
      key={medicine.id}
      style={styles.medicineCard}
      onPress={() => setSelectedMedicine(medicine)}
    >
      <View style={styles.medicineHeader}>
        <View style={styles.medicineInfo}>
          <Text style={styles.medicineName}>{medicine.name}</Text>
          <Text style={styles.medicineDosage}>{medicine.dosage}</Text>
        </View>
        <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(medicine.category) }]}>
          <Text style={styles.categoryText}>{getCategoryLabel(medicine.category)}</Text>
        </View>
      </View>

      <View style={styles.medicineDetails}>
        <View style={styles.detailItem}>
          <Pill size={16} color="#64748B" />
          <Text style={styles.detailText}>Quantity: {medicine.quantity}</Text>
        </View>
        
        <View style={styles.detailItem}>
          <Calendar size={16} color="#64748B" />
          <Text style={[
            styles.detailText,
            isExpiringSoon(medicine.expiryDate) && styles.expiryWarning
          ]}>
            Expires: {new Date(medicine.expiryDate).toLocaleDateString()}
          </Text>
          {isExpiringSoon(medicine.expiryDate) && (
            <AlertTriangle size={16} color="#DC2626" style={{ marginLeft: 4 }} />
          )}
        </View>

        {medicine.frequency && (
          <View style={styles.detailItem}>
            <Clock size={16} color="#64748B" />
            <Text style={styles.detailText}>
              {medicine.frequency}
              {medicine.reminderTime && ` at ${medicine.reminderTime}`}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Medicine Cabinet</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddModal(true)}
        >
          <Plus size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Search size={20} color="#64748B" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search medicines..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#94A3B8"
        />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{medicines.length}</Text>
            <Text style={styles.statLabel}>Total Medicines</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#DC2626' }]}>
              {medicines.filter(m => isExpiringSoon(m.expiryDate)).length}
            </Text>
            <Text style={styles.statLabel}>Expiring Soon</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#059669' }]}>
              {medicines.filter(m => m.frequency === 'Daily').length}
            </Text>
            <Text style={styles.statLabel}>Daily Meds</Text>
          </View>
        </View>

        <View style={styles.medicineList}>
          {filteredMedicines.map(renderMedicineCard)}
        </View>
      </ScrollView>

      {/* Medicine Detail Modal */}
      <Modal
        visible={!!selectedMedicine}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Medicine Details</Text>
            <TouchableOpacity onPress={() => setSelectedMedicine(null)}>
              <X size={24} color="#64748B" />
            </TouchableOpacity>
          </View>

          {selectedMedicine && (
            <ScrollView style={styles.modalContent}>
              <View style={styles.medicineDetailHeader}>
                <Text style={styles.medicineDetailName}>{selectedMedicine.name}</Text>
                <Text style={styles.medicineDetailDosage}>{selectedMedicine.dosage}</Text>
                <View style={[
                  styles.categoryBadge,
                  { backgroundColor: getCategoryColor(selectedMedicine.category), marginTop: 8 }
                ]}>
                  <Text style={styles.categoryText}>{getCategoryLabel(selectedMedicine.category)}</Text>
                </View>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Current Stock</Text>
                <Text style={styles.detailSectionText}>{selectedMedicine.quantity} tablets/capsules</Text>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Expiry Date</Text>
                <Text style={[
                  styles.detailSectionText,
                  isExpiringSoon(selectedMedicine.expiryDate) && styles.expiryWarning
                ]}>
                  {new Date(selectedMedicine.expiryDate).toLocaleDateString()}
                  {isExpiringSoon(selectedMedicine.expiryDate) && ' ⚠️ Expiring Soon'}
                </Text>
              </View>

              {selectedMedicine.frequency && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Dosage Schedule</Text>
                  <Text style={styles.detailSectionText}>
                    {selectedMedicine.frequency}
                    {selectedMedicine.reminderTime && ` at ${selectedMedicine.reminderTime}`}
                  </Text>
                </View>
              )}

              {selectedMedicine.sideEffects && selectedMedicine.sideEffects.length > 0 && (
                <View style={styles.sideEffectsSection}>
                  <Text style={styles.detailSectionTitle}>⚠️ Possible Side Effects</Text>
                  {selectedMedicine.sideEffects.map((effect, index) => (
                    <Text key={index} style={styles.sideEffectItem}>• {effect}</Text>
                  ))}
                </View>
              )}

              <View style={styles.actionButtons}>
                <TouchableOpacity style={styles.editButton}>
                  <Text style={styles.editButtonText}>Edit Medicine</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.deleteButton}>
                  <Text style={styles.deleteButtonText}>Remove</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>

      {/* Add Medicine Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Medicine</Text>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <X size={24} color="#64748B" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.addMedicineContent}>
            <Text style={styles.addMedicineText}>
              Use the scan feature to automatically add medicines, or manually enter medicine details here.
            </Text>
            <TouchableOpacity style={styles.scanButton}>
              <Text style={styles.scanButtonText}>Scan Medicine</Text>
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 20,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#1E293B',
    paddingVertical: 12,
  },
  scrollView: {
    flex: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statNumber: {
    fontFamily: 'Inter-Bold',
    fontSize: 24,
    color: '#2563EB',
    marginBottom: 4,
  },
  statLabel: {
    fontFamily: 'Inter-Medium',
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  medicineList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  medicineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  medicineHeader: {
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
  medicineDosage: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#64748B',
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  categoryText: {
    fontFamily: 'Inter-Medium',
    fontSize: 12,
    color: '#FFFFFF',
  },
  medicineDetails: {
    gap: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#64748B',
  },
  expiryWarning: {
    color: '#DC2626',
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
  medicineDetailHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  medicineDetailName: {
    fontFamily: 'Inter-Bold',
    fontSize: 28,
    color: '#1E293B',
    textAlign: 'center',
    marginBottom: 8,
  },
  medicineDetailDosage: {
    fontFamily: 'Inter-Medium',
    fontSize: 18,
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
  sideEffectsSection: {
    backgroundColor: '#FEF3C7',
    padding: 16,
    borderRadius: 12,
    marginBottom: 32,
  },
  sideEffectItem: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#92400E',
    marginBottom: 4,
  },
  actionButtons: {
    gap: 12,
  },
  editButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  editButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
  },
  deleteButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DC2626',
  },
  deleteButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#DC2626',
  },
  addMedicineContent: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addMedicineText: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  scanButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  scanButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
  },
});