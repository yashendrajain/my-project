import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Dimensions,
  Alert,
  Modal,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { Camera, FlipHorizontal, Zap, Info, X, Scan, Eye, CircleCheck as CheckCircle, TriangleAlert as AlertTriangle } from 'lucide-react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { geminiService, DrugInfo } from '@/services/geminiService';
import { ocrService } from '@/services/ocrService';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function ScanScreen() {
  const [facing, setFacing] = useState<CameraType>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [detectedMedicine, setDetectedMedicine] = useState<DrugInfo | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  
  const scanAnimation = useSharedValue(0);
  const cameraRef = useRef<CameraView>(null);

  useEffect(() => {
    scanAnimation.value = withRepeat(
      withTiming(1, { duration: 2000 }),
      -1,
      true
    );
  }, []);

  const animatedScanLineStyle = useAnimatedStyle(() => {
    const translateY = interpolate(
      scanAnimation.value,
      [0, 1],
      [-100, 100]
    );
    return {
      transform: [{ translateY }],
    };
  });

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <Camera size={64} color="#2563EB" />
          <Text style={styles.permissionTitle}>Camera Access Required</Text>
          <Text style={styles.permissionText}>
            AR Pharma Lens+ needs camera access to scan medicines and provide detailed information using AI-powered recognition
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const toggleCameraFacing = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const toggleFlash = () => {
    setFlashEnabled(!flashEnabled);
  };

  const handleScan = async () => {
    if (isScanning) return;
    
    setIsScanning(true);
    setScanError(null);
    
    try {
      // Simulate taking a picture and extracting text
      const ocrResult = await ocrService.extractTextFromImage('simulated-image-uri');
      
      if (!ocrService.validateExtractedText(ocrResult.text)) {
        throw new Error('No medicine information detected. Please ensure the camera is pointed at medicine packaging.');
      }

      // Use Gemini to identify the drug
      const drugInfo = await geminiService.identifyDrugFromText(ocrResult.text);
      
      if (!drugInfo) {
        throw new Error('Unable to identify the medicine. Please try again with clearer packaging text.');
      }

      setDetectedMedicine(drugInfo);
    } catch (error) {
      console.error('Scan error:', error);
      setScanError(error instanceof Error ? error.message : 'Failed to scan medicine. Please try again.');
    } finally {
      setIsScanning(false);
    }
  };

  const showInfoModal = () => {
    setShowInfo(true);
  };

  const addToCabinet = () => {
    if (detectedMedicine) {
      Alert.alert(
        'Added to Cabinet',
        `${detectedMedicine.name} has been added to your medicine cabinet.`,
        [{ text: 'OK', onPress: () => setDetectedMedicine(null) }]
      );
    }
  };

  const getCategoryColor = (category: DrugInfo['category']) => {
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

  const getCategoryLabel = (category: DrugInfo['category']) => {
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

  return (
    <SafeAreaView style={styles.container}>
      <CameraView 
        ref={cameraRef}
        style={styles.camera} 
        facing={facing}
        flash={flashEnabled ? 'on' : 'off'}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>AR Pharma Lens+</Text>
          <TouchableOpacity style={styles.infoButton} onPress={showInfoModal}>
            <Info size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Scanning Frame */}
        <View style={styles.scanFrame}>
          <View style={styles.scanFrameCorner} />
          <View style={[styles.scanFrameCorner, styles.topRight]} />
          <View style={[styles.scanFrameCorner, styles.bottomLeft]} />
          <View style={[styles.scanFrameCorner, styles.bottomRight]} />
          
          {isScanning && (
            <Animated.View style={[styles.scanLine, animatedScanLineStyle]} />
          )}
        </View>

        {/* Instructions */}
        <View style={styles.instructionContainer}>
          <Text style={styles.instructionText}>
            {isScanning ? 'AI analyzing medicine...' : 'Point camera at medicine packaging'}
          </Text>
          {scanError && (
            <View style={styles.errorContainer}>
              <AlertTriangle size={16} color="#DC2626" />
              <Text style={styles.errorText}>{scanError}</Text>
            </View>
          )}
        </View>

        {/* Bottom Controls */}
        <View style={styles.controls}>
          <TouchableOpacity style={styles.controlButton} onPress={toggleFlash}>
            <Zap size={24} color={flashEnabled ? '#F59E0B' : '#FFFFFF'} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.scanButton, isScanning && styles.scanButtonActive]} 
            onPress={handleScan}
            disabled={isScanning}
          >
            {isScanning ? (
              <ActivityIndicator size="large" color="#FFFFFF" />
            ) : (
              <Eye size={32} color="#FFFFFF" />
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.controlButton} onPress={toggleCameraFacing}>
            <FlipHorizontal size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </CameraView>

      {/* Medicine Info Modal */}
      <Modal
        visible={!!detectedMedicine}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Medicine Detected</Text>
            <TouchableOpacity onPress={() => setDetectedMedicine(null)}>
              <X size={24} color="#64748B" />
            </TouchableOpacity>
          </View>
          
          {detectedMedicine && (
            <ScrollView style={styles.medicineInfo} showsVerticalScrollIndicator={false}>
              <View style={styles.medicineHeader}>
                <Text style={styles.medicineName}>{detectedMedicine.name}</Text>
                <Text style={styles.medicineManufacturer}>{detectedMedicine.manufacturer}</Text>
                <View style={[
                  styles.categoryBadge,
                  { backgroundColor: getCategoryColor(detectedMedicine.category) }
                ]}>
                  <Text style={styles.categoryText}>{getCategoryLabel(detectedMedicine.category)}</Text>
                </View>
              </View>
              
              <View style={styles.infoSection}>
                <Text style={styles.infoSectionTitle}>Active Ingredient</Text>
                <Text style={styles.infoSectionText}>{detectedMedicine.activeIngredient}</Text>
              </View>
              
              <View style={styles.infoSection}>
                <Text style={styles.infoSectionTitle}>Dosage</Text>
                <Text style={styles.infoSectionText}>{detectedMedicine.dosage}</Text>
              </View>
              
              <View style={styles.infoSection}>
                <Text style={styles.infoSectionTitle}>Uses</Text>
                <Text style={styles.infoSectionText}>{detectedMedicine.uses}</Text>
              </View>
              
              <View style={styles.infoSection}>
                <Text style={styles.infoSectionTitle}>Common Side Effects</Text>
                <Text style={styles.infoSectionText}>{detectedMedicine.sideEffects}</Text>
              </View>

              {detectedMedicine.interactions && detectedMedicine.interactions.length > 0 && (
                <View style={styles.infoSection}>
                  <Text style={styles.infoSectionTitle}>Drug Interactions</Text>
                  {detectedMedicine.interactions.map((interaction, index) => (
                    <Text key={index} style={styles.interactionItem}>• {interaction}</Text>
                  ))}
                </View>
              )}
              
              <View style={styles.warningSection}>
                <Text style={styles.warningSectionTitle}>⚠️ Important Warnings</Text>
                <Text style={styles.warningSectionText}>{detectedMedicine.warnings}</Text>
              </View>

              <View style={styles.actionButtons}>
                <TouchableOpacity style={styles.addToCabinetButton} onPress={addToCabinet}>
                  <CheckCircle size={20} color="#FFFFFF" />
                  <Text style={styles.addToCabinetButtonText}>Add to Medicine Cabinet</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.askAssistantButton}
                  onPress={() => {
                    setDetectedMedicine(null);
                    // Navigate to assistant tab with context
                  }}
                >
                  <Text style={styles.askAssistantButtonText}>Ask AI Assistant</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>

      {/* Info Modal */}
      <Modal
        visible={showInfo}
        animationType="fade"
        transparent={true}
      >
        <View style={styles.infoModalOverlay}>
          <View style={styles.infoModalContent}>
            <View style={styles.infoModalHeader}>
              <Text style={styles.infoModalTitle}>How to Use AR Pharma Lens+</Text>
              <TouchableOpacity onPress={() => setShowInfo(false)}>
                <X size={24} color="#64748B" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.infoSteps}>
              <Text style={styles.infoStep}>1. Point your camera at medicine packaging</Text>
              <Text style={styles.infoStep}>2. Tap the scan button to analyze with AI</Text>
              <Text style={styles.infoStep}>3. View detailed medicine information powered by Google Gemini</Text>
              <Text style={styles.infoStep}>4. Add to your personal medicine cabinet</Text>
              <Text style={styles.infoStep}>5. Ask the AI assistant for more information</Text>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  camera: {
    flex: 1,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#F8FAFC',
  },
  permissionTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: 24,
    color: '#1E293B',
    marginTop: 24,
    marginBottom: 16,
    textAlign: 'center',
  },
  permissionText: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  permissionButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  permissionButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  headerTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: 20,
    color: '#FFFFFF',
  },
  infoButton: {
    padding: 8,
  },
  scanFrame: {
    position: 'absolute',
    top: '35%',
    left: '15%',
    width: '70%',
    height: '25%',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  scanFrameCorner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#2563EB',
    borderWidth: 3,
    borderRightColor: 'transparent',
    borderBottomColor: 'transparent',
    top: -2,
    left: -2,
  },
  topRight: {
    top: -2,
    right: -2,
    left: 'auto',
    borderLeftColor: 'transparent',
    borderRightColor: '#2563EB',
    borderBottomColor: 'transparent',
  },
  bottomLeft: {
    bottom: -2,
    left: -2,
    top: 'auto',
    borderTopColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#2563EB',
  },
  bottomRight: {
    bottom: -2,
    right: -2,
    top: 'auto',
    left: 'auto',
    borderTopColor: 'transparent',
    borderLeftColor: 'transparent',
    borderRightColor: '#2563EB',
    borderBottomColor: '#2563EB',
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#2563EB',
    opacity: 0.8,
  },
  instructionContainer: {
    position: 'absolute',
    bottom: 200,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  instructionText: {
    fontFamily: 'Inter-Medium',
    fontSize: 16,
    color: '#FFFFFF',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    textAlign: 'center',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(220, 38, 38, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 8,
  },
  errorText: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#FFFFFF',
    marginLeft: 8,
    flex: 1,
    textAlign: 'center',
  },
  controls: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  controlButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  scanButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF',
  },
  scanButtonActive: {
    backgroundColor: '#1D4ED8',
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
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  modalTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: 20,
    color: '#1E293B',
  },
  medicineInfo: {
    flex: 1,
    padding: 20,
  },
  medicineHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  medicineName: {
    fontFamily: 'Inter-Bold',
    fontSize: 24,
    color: '#1E293B',
    marginBottom: 4,
    textAlign: 'center',
  },
  medicineManufacturer: {
    fontFamily: 'Inter-Medium',
    fontSize: 16,
    color: '#64748B',
    marginBottom: 12,
    textAlign: 'center',
  },
  categoryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  categoryText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 14,
    color: '#FFFFFF',
  },
  infoSection: {
    marginBottom: 20,
  },
  infoSectionTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#374151',
    marginBottom: 8,
  },
  infoSectionText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  interactionItem: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
    marginBottom: 4,
  },
  warningSection: {
    backgroundColor: '#FEF3C7',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  warningSectionTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#92400E',
    marginBottom: 8,
  },
  warningSectionText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#92400E',
    lineHeight: 20,
  },
  actionButtons: {
    gap: 12,
    marginBottom: 20,
  },
  addToCabinetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  addToCabinetButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
  },
  askAssistantButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2563EB',
  },
  askAssistantButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#2563EB',
  },
  infoModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 20,
    maxWidth: 400,
  },
  infoModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  infoModalTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    color: '#1E293B',
  },
  infoSteps: {
    padding: 20,
  },
  infoStep: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#64748B',
    marginBottom: 12,
    lineHeight: 24,
  },
});