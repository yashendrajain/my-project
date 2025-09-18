import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { MessageCircle, Send, Mic, MicOff, Bot, User, Pill, Heart, TriangleAlert as AlertTriangle, Sparkles } from 'lucide-react-native';
import { geminiService } from '@/services/geminiService';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'assistant';
  timestamp: Date;
  type?: 'text' | 'medicine-info' | 'warning' | 'interaction';
}

export default function AssistantScreen() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "Hello! I'm your AI Pharma Assistant powered by Google Gemini. I can help you with:\n\n• Medicine information and interactions\n• Side effects and warnings\n• Dosage guidelines\n• Drug interaction checking\n• General health questions\n\nHow can I assist you today?",
      sender: 'assistant',
      timestamp: new Date(),
      type: 'text'
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const sendMessage = async () => {
    if (!inputText.trim() || isTyping) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = inputText;
    setInputText('');
    setIsTyping(true);

    try {
      // Get response from Gemini
      const response = await geminiService.getAssistantResponse(currentInput);
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response,
        sender: 'assistant',
        timestamp: new Date(),
        type: determineMessageType(currentInput, response),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error getting assistant response:', error);
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "I'm sorry, I'm having trouble processing your request right now. Please try again later or consult with a healthcare professional for medical advice.",
        sender: 'assistant',
        timestamp: new Date(),
        type: 'warning',
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const determineMessageType = (userInput: string, response: string): Message['type'] => {
    const input = userInput.toLowerCase();
    const responseText = response.toLowerCase();
    
    if (input.includes('interaction') || responseText.includes('interaction')) {
      return 'interaction';
    }
    
    if (input.includes('side effect') || input.includes('warning') || 
        responseText.includes('warning') || responseText.includes('serious')) {
      return 'warning';
    }
    
    if (input.includes('medicine') || input.includes('drug') || input.includes('medication')) {
      return 'medicine-info';
    }
    
    return 'text';
  };

  const toggleVoiceRecording = () => {
    if (Platform.OS === 'web') {
      // Web doesn't support speech recognition in this context
      alert('Voice input is not available on web. Please type your question.');
      return;
    }
    
    setIsListening(!isListening);
    // In a real app, you would implement speech-to-text here
    if (!isListening) {
      setTimeout(() => {
        setIsListening(false);
        setInputText("Can you tell me about drug interactions with ibuprofen?");
      }, 3000);
    }
  };

  const handleQuickQuestion = async (question: string) => {
    setInputText(question);
    // Auto-send the question
    setTimeout(() => {
      sendMessage();
    }, 100);
  };

  const renderMessage = (message: Message) => {
    const isUser = message.sender === 'user';
    
    return (
      <View key={message.id} style={[
        styles.messageContainer,
        isUser ? styles.userMessageContainer : styles.assistantMessageContainer
      ]}>
        <View style={styles.messageHeader}>
          <View style={[
            styles.avatarContainer,
            isUser ? styles.userAvatar : styles.assistantAvatar
          ]}>
            {isUser ? (
              <User size={16} color="#FFFFFF" />
            ) : (
              <Sparkles size={16} color="#FFFFFF" />
            )}
          </View>
          <Text style={styles.senderName}>
            {isUser ? 'You' : 'Gemini AI Assistant'}
          </Text>
          <Text style={styles.timestamp}>
            {message.timestamp.toLocaleTimeString([], { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </Text>
        </View>
        
        <View style={[
          styles.messageBubble,
          isUser ? styles.userMessageBubble : styles.assistantMessageBubble,
          message.type === 'medicine-info' && styles.medicineInfoBubble,
          message.type === 'warning' && styles.warningBubble,
          message.type === 'interaction' && styles.interactionBubble,
        ]}>
          {message.type === 'medicine-info' && (
            <View style={styles.messageTypeIcon}>
              <Pill size={16} color="#2563EB" />
            </View>
          )}
          {message.type === 'warning' && (
            <View style={styles.messageTypeIcon}>
              <AlertTriangle size={16} color="#DC2626" />
            </View>
          )}
          {message.type === 'interaction' && (
            <View style={styles.messageTypeIcon}>
              <Heart size={16} color="#7C3AED" />
            </View>
          )}
          <Text style={[
            styles.messageText,
            isUser ? styles.userMessageText : styles.assistantMessageText
          ]}>
            {message.text}
          </Text>
        </View>
      </View>
    );
  };

  const quickQuestions = [
    "What are common drug interactions?",
    "How to read medicine labels?",
    "When to take medicine with food?",
    "What if I miss a dose?",
    "Check interactions between aspirin and ibuprofen",
    "Side effects of blood pressure medications",
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.headerIcon}>
            <Sparkles size={24} color="#2563EB" />
          </View>
          <View>
            <Text style={styles.headerTitle}>Gemini AI Assistant</Text>
            <Text style={styles.headerSubtitle}>
              {isTyping ? 'AI is thinking...' : 'Powered by Google Gemini'}
            </Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView 
        style={styles.chatContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.messagesContent}
        >
          {messages.map(renderMessage)}
          
          {isTyping && (
            <View style={styles.typingIndicator}>
              <View style={styles.assistantAvatar}>
                <Sparkles size={16} color="#FFFFFF" />
              </View>
              <View style={styles.typingDots}>
                <ActivityIndicator size="small" color="#2563EB" />
                <Text style={styles.typingText}>AI is thinking...</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {messages.length === 1 && (
          <View style={styles.quickQuestionsContainer}>
            <Text style={styles.quickQuestionsTitle}>Quick Questions:</Text>
            {quickQuestions.map((question, index) => (
              <TouchableOpacity
                key={index}
                style={styles.quickQuestionButton}
                onPress={() => handleQuickQuestion(question)}
              >
                <Text style={styles.quickQuestionText}>{question}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.textInput}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Ask about medications, interactions, side effects..."
              placeholderTextColor="#94A3B8"
              multiline
              maxLength={500}
              editable={!isTyping}
            />
            <TouchableOpacity
              style={[
                styles.voiceButton,
                isListening && styles.voiceButtonActive
              ]}
              onPress={toggleVoiceRecording}
              disabled={isTyping}
            >
              {isListening ? (
                <MicOff size={20} color="#DC2626" />
              ) : (
                <Mic size={20} color="#64748B" />
              )}
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!inputText.trim() || isTyping) && styles.sendButtonDisabled
            ]}
            onPress={sendMessage}
            disabled={!inputText.trim() || isTyping}
          >
            {isTyping ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Send size={20} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EBF4FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: 20,
    color: '#1E293B',
  },
  headerSubtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#64748B',
    marginTop: 2,
  },
  chatContainer: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 20,
  },
  messageContainer: {
    marginBottom: 20,
  },
  userMessageContainer: {
    alignItems: 'flex-end',
  },
  assistantMessageContainer: {
    alignItems: 'flex-start',
  },
  messageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  avatarContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  userAvatar: {
    backgroundColor: '#2563EB',
  },
  assistantAvatar: {
    backgroundColor: '#7C3AED',
  },
  senderName: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 12,
    color: '#374151',
    marginRight: 8,
  },
  timestamp: {
    fontFamily: 'Inter-Regular',
    fontSize: 11,
    color: '#94A3B8',
  },
  messageBubble: {
    maxWidth: '85%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
  },
  userMessageBubble: {
    backgroundColor: '#2563EB',
    borderBottomRightRadius: 4,
  },
  assistantMessageBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderBottomLeftRadius: 4,
  },
  medicineInfoBubble: {
    backgroundColor: '#EBF4FF',
    borderColor: '#BFDBFE',
  },
  warningBubble: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  interactionBubble: {
    backgroundColor: '#F3E8FF',
    borderColor: '#DDD6FE',
  },
  messageTypeIcon: {
    marginBottom: 8,
  },
  messageText: {
    fontFamily: 'Inter-Regular',
    fontSize: 15,
    lineHeight: 22,
  },
  userMessageText: {
    color: '#FFFFFF',
  },
  assistantMessageText: {
    color: '#374151',
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  typingDots: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginLeft: 8,
  },
  typingText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#64748B',
    marginLeft: 8,
  },
  quickQuestionsContainer: {
    padding: 20,
    paddingTop: 0,
  },
  quickQuestionsTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#374151',
    marginBottom: 12,
  },
  quickQuestionButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 8,
  },
  quickQuestionText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#64748B',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    marginRight: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    maxHeight: 100,
  },
  textInput: {
    flex: 1,
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#1E293B',
    paddingVertical: 8,
    maxHeight: 80,
  },
  voiceButton: {
    padding: 8,
    marginLeft: 8,
  },
  voiceButtonActive: {
    backgroundColor: '#FEE2E2',
    borderRadius: 16,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#94A3B8',
  },
});