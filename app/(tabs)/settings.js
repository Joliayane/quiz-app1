import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { loadQuestions, loadTimer, saveQuestions, saveTimer } from '../../data/quizStore';

export default function QuizSettings() {


  const [questions, setQuestions] = useState([]);

  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerInput, setTimerInput] = useState('0');

  const [modalVisible, setModalVisible] = useState(false);

  const [editingIndex, setEditingIndex] = useState(null);

  const [formQuestion, setFormQuestion] = useState('');
  const [formChoices, setFormChoices] = useState(['', '', '', '']);
  const [formAnswer, setFormAnswer] = useState('');

  useFocusEffect(
    useCallback(() => {
      async function loadData() {
        const qs = await loadQuestions();
        setQuestions(qs);
        const t = await loadTimer();
        setTimerSeconds(t);
        setTimerInput(t === 0 ? '0' : String(t));
      }
      loadData();
    }, [])
  );


  async function handleTimerSave() {
    const seconds = parseInt(timerInput) || 0;
    setTimerSeconds(seconds);
    await saveTimer(seconds);
    Alert.alert('Saved!', seconds === 0 ? 'Timer disabled.' : `Timer set to ${formatTime(seconds)}`);
  }


  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }


  function openAddModal() {
    setEditingIndex(null);
    setFormQuestion('');
    setFormChoices(['', '', '', '']);
    setFormAnswer('');
    setModalVisible(true);
  }

  function openEditModal(index) {
    const q = questions[index];
    setEditingIndex(index);
    setFormQuestion(q.question);
    const choices = [...q.choices];
    while (choices.length < 4) choices.push('');
    setFormChoices(choices);
    setFormAnswer(q.answer);
    setModalVisible(true);
  }

  async function handleSave() {
    if (!formQuestion.trim()) {
      Alert.alert('Error', 'Please enter a question.');
      return;
    }

    const filledChoices = formChoices.filter(c => c.trim() !== '');
    if (filledChoices.length < 2) {
      Alert.alert('Error', 'Please enter at least 2 choices.');
      return;
    }

    if (!formAnswer.trim()) {
      Alert.alert('Error', 'Please enter the correct answer.');
      return;
    }

    if (!filledChoices.includes(formAnswer.trim())) {
      Alert.alert('Error', 'The correct answer must match one of the choices exactly.');
      return;
    }

    const newQuestion = {
      id: editingIndex !== null ? questions[editingIndex].id : Date.now(),
      question: formQuestion.trim(),
      choices: filledChoices,
      answer: formAnswer.trim(),
    };

    let updatedQuestions;
    if (editingIndex !== null) {
      updatedQuestions = questions.map((q, i) => i === editingIndex ? newQuestion : q);
    } else {
      updatedQuestions = [...questions, newQuestion];
    }

    setQuestions(updatedQuestions);
    await saveQuestions(updatedQuestions);
    setModalVisible(false);
  }

  async function handleDelete(index) {
    Alert.alert(
      'Delete Question',
      'Are you sure you want to delete this question?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const updated = questions.filter((_, i) => i !== index);
            setQuestions(updated);
            await saveQuestions(updated);
          },
        },
      ]
    );
  }

  function updateChoice(index, value) {
    const updated = [...formChoices];
    updated[index] = value;
    setFormChoices(updated);
  }

  return (
    <View style={styles.container}>

      {/* Header */}
      <Text style={styles.header}>⚙️ Quiz Settings</Text>

      <ScrollView showsVerticalScrollIndicator={false}>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⏱ Quiz Timer</Text>
          <Text style={styles.sectionSubtitle}>
            Set how many seconds the quiz lasts. Set to 0 to disable the timer.
          </Text>

          <View style={styles.timerRow}>
            <TextInput
              style={styles.timerInput}
              value={timerInput}
              onChangeText={setTimerInput}
              keyboardType="number-pad"
              placeholder="0"
            />
            <Text style={styles.timerUnit}>seconds</Text>
            <TouchableOpacity style={styles.saveTimerButton} onPress={handleTimerSave}>
              <Text style={styles.saveTimerText}>Save</Text>
            </TouchableOpacity>
          </View>

          {timerSeconds > 0 && (
            <Text style={styles.timerPreview}>
              Current timer: {formatTime(timerSeconds)}
            </Text>
          )}
          {timerSeconds === 0 && (
            <Text style={styles.timerPreview}>Timer is disabled</Text>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>📋 Quiz Questions</Text>
            <Text style={styles.questionCount}>{questions.length} total</Text>
          </View>

          <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
            <Text style={styles.addButtonText}>+ Add Question</Text>
          </TouchableOpacity>

          {questions.map((q, index) => (
            <View key={q.id} style={styles.questionCard}>

              {/* Question number and text */}
              <View style={styles.questionCardHeader}>
                <Text style={styles.questionNumber}>Q{index + 1}</Text>
                <Text style={styles.questionCardText} numberOfLines={2}>
                  {q.question}
                </Text>
              </View>

              <Text style={styles.answerPreview}>✓ {q.answer}</Text>

              <View style={styles.cardButtons}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => openEditModal(index)}
                >
                  <Text style={styles.editButtonText}>✏️ Edit</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDelete(index)}
                >
                  <Text style={styles.deleteButtonText}>🗑 Delete</Text>
                </TouchableOpacity>
              </View>

            </View>
          ))}

        </View>
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>

            <Text style={styles.modalTitle}>
              {editingIndex !== null ? '✏️ Edit Question' : '➕ Add Question'}
            </Text>

            <ScrollView showsVerticalScrollIndicator={false}>

              <Text style={styles.inputLabel}>Question</Text>
              <TextInput
                style={styles.textInput}
                value={formQuestion}
                onChangeText={setFormQuestion}
                placeholder="Enter your question..."
                multiline
              />

              <Text style={styles.inputLabel}>Answer Choices</Text>
              {formChoices.map((choice, i) => (
                <TextInput
                  key={i}
                  style={styles.textInput}
                  value={choice}
                  onChangeText={(val) => updateChoice(i, val)}
                  placeholder={`Choice ${i + 1}${i >= 2 ? ' (optional)' : ''}`}
                />
              ))}

              <Text style={styles.inputLabel}>Correct Answer</Text>
              <Text style={styles.inputHint}>
                Must match one of the choices above exactly.
              </Text>
              <TextInput
                style={styles.textInput}
                value={formAnswer}
                onChangeText={setFormAnswer}
                placeholder="Type the correct answer..."
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </View>

            </ScrollView>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f4ff',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  header: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1a1a2e',
    marginBottom: 20,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1a1a2e',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#888',
    marginBottom: 12,
  },
  questionCount: {
    fontSize: 13,
    color: '#888',
  },
  // Timer styles
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  timerInput: {
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    padding: 10,
    fontSize: 18,
    fontWeight: 'bold',
    width: 80,
    textAlign: 'center',
    color: '#1a1a2e',
  },
  timerUnit: {
    fontSize: 15,
    color: '#555',
    flex: 1,
  },
  saveTimerButton: {
    backgroundColor: '#df016c',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  saveTimerText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  timerPreview: {
    fontSize: 13,
    color: '#df016c',
    fontWeight: '600',
  },

  addButton: {
    backgroundColor: '#df016c',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 16,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  questionCard: {
    backgroundColor: '#f8faff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  questionCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 6,
  },
  questionNumber: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#df016c',
    minWidth: 28,
  },
  questionCardText: {
    fontSize: 14,
    color: '#1a1a2e',
    flex: 1,
    lineHeight: 20,
  },
  answerPreview: {
    fontSize: 13,
    color: '#22c55e',
    fontWeight: '600',
    marginBottom: 10,
    marginLeft: 38,
  },
  cardButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  editButton: {
    flex: 1,
    backgroundColor: '#ede9fe',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  editButtonText: {
    color:'#df016c',
    fontWeight: 'bold',
    fontSize: 13,
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#fef2f2',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: '#ef4444',
    fontWeight: 'bold',
    fontSize: 13,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '90%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a1a2e',
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1a1a2e',
    marginBottom: 6,
    marginTop: 12,
  },
  inputHint: {
    fontSize: 12,
    color: '#888',
    marginBottom: 6,
  },
  textInput: {
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: '#1a1a2e',
    marginBottom: 8,
    backgroundColor: '#f8faff',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    marginBottom: 8,
  },
  cancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  cancelButtonText: {
    color: '#555',
    fontWeight: 'bold',
    fontSize: 15,
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#df016c',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
});