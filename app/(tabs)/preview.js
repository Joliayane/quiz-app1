import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text, TouchableOpacity,
  View
} from 'react-native';
import { loadHighScore, loadQuestions, loadTimer, saveHighScore } from '../../data/quizStore';

export default function PreviewQuiz() {

  const [questions, setQuestions] = useState([]);

  const [currentIndex, setCurrentIndex] = useState(0);

  const [score, setScore] = useState(0);

  const [selectedAnswers, setSelectedAnswers] = useState({});

  const [quizState, setQuizState] = useState('idle');

  
  const [timerSetting, setTimerSetting] = useState(0); 
  const [timeLeft, setTimeLeft] = useState(0);         
  const timerRef = useRef(null);                       

  const [highScore, setHighScore] = useState(0);

  useFocusEffect(
    useCallback(() => {
      async function loadData() {
        const qs = await loadQuestions();
        setQuestions(qs);
        const t = await loadTimer();
        setTimerSetting(t);
        const hs = await loadHighScore();
        setHighScore(hs);
      }
      loadData();

      resetQuiz();
    }, [])
  );

  useEffect(() => {
    if (quizState === 'running' && timerSetting > 0) {
      setTimeLeft(timerSetting);
    }
  }, [quizState]);

  // Tick the timer every second
  useEffect(() => {
    if (quizState !== 'running' || timerSetting === 0) return;

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleFinish(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [quizState]);

  function resetQuiz() {
    clearInterval(timerRef.current);
    setCurrentIndex(0);
    setScore(0);
    setSelectedAnswers({});
    setQuizState('idle');
    setTimeLeft(0);
  }

  function startQuiz() {
    setCurrentIndex(0);
    setScore(0);
    setSelectedAnswers({});
    setQuizState('running');
  }

  function handleAnswer(choice) {
    if (selectedAnswers[currentIndex] !== undefined) return;

    const newAnswers = { ...selectedAnswers, [currentIndex]: choice };
    setSelectedAnswers(newAnswers);

    if (choice === questions[currentIndex].answer) {
      setScore(prev => prev + 1);
    }
  }

  async function handleFinish(timedOut = false) {
    clearInterval(timerRef.current);
    setQuizState('done');

    let finalScore = 0;
    const newAnswers = { ...selectedAnswers };
    questions.forEach((q, i) => {
      if (newAnswers[i] === q.answer) finalScore++;
    });
    setScore(finalScore);

    await saveHighScore(finalScore);
    const hs = await loadHighScore();
    setHighScore(hs);

    if (timedOut) {
      Alert.alert("⏰ Time's Up!", "The quiz was automatically submitted.");
    }
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function getButtonStyle(choice) {
    const picked = selectedAnswers[currentIndex];
    if (picked === undefined) return styles.choiceButton;
    if (choice === questions[currentIndex]?.answer) return [styles.choiceButton, styles.correct];
    if (choice === picked) return [styles.choiceButton, styles.wrong];
    return styles.choiceButton;
  }

  function getTimerColor() {
    if (timeLeft <= 10) return '#ef4444';
    if (timeLeft <= 30) return '#f59e0b';
    return '#4f46e5';
  }

  if (quizState === 'idle') {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.icon}>💻</Text>
        <Text style={styles.title}>Code Quiz</Text>
        <Text style={styles.subtitle}>{questions.length} questions ready!</Text>

        {timerSetting > 0 && (
          <View style={styles.timerBadge}>
            <Text style={styles.timerBadgeText}>⏱ Timer: {formatTime(timerSetting)}</Text>
          </View>
        )}

        <TouchableOpacity style={styles.startButton} onPress={startQuiz}>
          <Text style={styles.startButtonText}>Start Quiz</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (quizState === 'done') {
    function getEmoji() {
      if (score === questions.length) return '🏆';
      if (score >= questions.length * 0.8) return '🎉';
      if (score >= questions.length * 0.5) return '👍';
      return '📚';
    }

    return (
      <ScrollView contentContainerStyle={styles.centerContainer}>
        <Text style={styles.icon}>{getEmoji()}</Text>
        <Text style={styles.title}>Quiz Complete!</Text>

        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Your Score</Text>
          <Text style={styles.scoreNumber}>{score} / {questions.length}</Text>
        </View>

        <View style={styles.highScoreBox}>
          <Text style={styles.highScoreLabel}>🏅 Best Score Ever</Text>
          <Text style={styles.highScoreNumber}>{highScore} / {questions.length}</Text>
        </View>

        <TouchableOpacity style={styles.startButton} onPress={startQuiz}>
          <Text style={styles.startButtonText}>Try Again</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.resetButton} onPress={resetQuiz}>
          <Text style={styles.resetButtonText}>Back to Home</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  const currentQuestion = questions[currentIndex];

  return (
    <ScrollView contentContainerStyle={styles.container}>

      {timerSetting > 0 && (
        <View style={[styles.timerBox, { borderColor: getTimerColor() }]}>
          <Text style={[styles.timerText, { color: getTimerColor() }]}>
            ⏱ {formatTime(timeLeft)}
          </Text>
        </View>
      )}

      <Text style={styles.counter}>
        Question {currentIndex + 1} of {questions.length}
      </Text>
      <Text style={styles.scoreText}>Score: {score}</Text>

      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${((currentIndex + 1) / questions.length) * 100}%` }]} />
      </View>

      <Text style={styles.question}>{currentQuestion?.question}</Text>

      {currentQuestion?.choices.map((choice, index) => (
        <TouchableOpacity
          key={index}
          style={getButtonStyle(choice)}
          onPress={() => handleAnswer(choice)}
        >
          <Text style={styles.choiceText}>{choice}</Text>
        </TouchableOpacity>
      ))}

      <View style={styles.navRow}>
        <TouchableOpacity
          style={[styles.navButton, currentIndex === 0 && styles.disabledButton]}
          onPress={() => setCurrentIndex(currentIndex - 1)}
          disabled={currentIndex === 0}
        >
          <Text style={styles.navButtonText}>← Prev</Text>
        </TouchableOpacity>

        {currentIndex < questions.length - 1 ? (
          <TouchableOpacity style={styles.navButton} onPress={() => setCurrentIndex(currentIndex + 1)}>
            <Text style={styles.navButtonText}>Next →</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={[styles.navButton, styles.finishButton]} onPress={() => handleFinish(false)}>
            <Text style={styles.navButtonText}>Finish ✓</Text>
          </TouchableOpacity>
        )}
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f0f4ff',
    padding: 24,
    paddingTop: 60,
  },
  centerContainer: {
    flexGrow: 1,
    backgroundColor: '#f0f4ff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  icon: { fontSize: 72, marginBottom: 12 },
  title: { fontSize: 32, fontWeight: 'bold', color: '#1a1a2e', marginBottom: 8 },
  subtitle: { fontSize: 15, color: '#555', marginBottom: 24 },
  timerBadge: {
    backgroundColor: '#ede9fe',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
    marginBottom: 24,
  },
  timerBadgeText: { color: '#df016c', fontWeight: 'bold', fontSize: 15 },
  startButton: {
    backgroundColor: '#df016c',
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 12,
    marginBottom: 12,
    width: '100%',
    alignItems: 'center',
  },
  startButtonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  resetButton: {
    paddingVertical: 14,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#df016c',
  },
  resetButtonText: { color: '#df016c', fontSize: 16, fontWeight: 'bold' },
  timerBox: {
    alignSelf: 'center',
    borderWidth: 2,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  timerText: { fontSize: 22, fontWeight: 'bold' },
  counter: { fontSize: 14, color: '#888', marginBottom: 4 },
  scoreText: { fontSize: 16, fontWeight: 'bold', color: '#df016c', marginBottom: 12 },
  progressBar: { height: 8, backgroundColor: '#d1d5db', borderRadius: 4, marginBottom: 28 },
  progressFill: { height: 8, backgroundColor: '#df016c', borderRadius: 4 },
  question: { fontSize: 20, fontWeight: 'bold', color: '#1a1a2e', marginBottom: 20, lineHeight: 28 },
  choiceButton: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  correct: { borderColor: '#22c55e', backgroundColor: '#f0fdf4' },
  wrong: { borderColor: '#ef4444', backgroundColor: '#fef2f2' },
  choiceText: { fontSize: 15, color: '#1a1a2e' },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, marginBottom: 40 },
  navButton: {
    backgroundColor: '#df016c',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
  },
  finishButton: { backgroundColor: '#22c55e' },
  disabledButton: { backgroundColor: '#c7d2fe' },
  navButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  scoreBox: {
    backgroundColor: '#df016c',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
  },
  scoreLabel: { color: '#c7d2fe', fontSize: 14, marginBottom: 4 },
  scoreNumber: { color: '#fff', fontSize: 40, fontWeight: 'bold' },
  highScoreBox: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    width: '100%',
    marginBottom: 28,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  highScoreLabel: { color: '#888', fontSize: 14, marginBottom: 4 },
  highScoreNumber: { color: '#1a1a2e', fontSize: 30, fontWeight: 'bold' },
});