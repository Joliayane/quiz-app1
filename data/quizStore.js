import AsyncStorage from '@react-native-async-storage/async-storage';
import { questions as defaultQuestions } from './questions';

const QUESTIONS_KEY = 'quiz_questions';
const TIMER_KEY = 'quiz_timer';
const HIGHSCORE_KEY = 'quiz_highscore';

export async function saveQuestions(questions) {
  try {
    await AsyncStorage.setItem(QUESTIONS_KEY, JSON.stringify(questions));
  } catch (e) {
    console.log('Error saving questions:', e);
  }
}

export async function loadQuestions() {
  try {
    const saved = await AsyncStorage.getItem(QUESTIONS_KEY);
    if (saved !== null) {
      return JSON.parse(saved);
    }
    return defaultQuestions;
  } catch (e) {
    console.log('Error loading questions:', e);
    return defaultQuestions;
  }
}

export async function saveTimer(seconds) {
  try {
    await AsyncStorage.setItem(TIMER_KEY, String(seconds));
  } catch (e) {
    console.log('Error saving timer:', e);
  }
}

export async function loadTimer() {
  try {
    const saved = await AsyncStorage.getItem(TIMER_KEY);
    if (saved !== null) return parseInt(saved);
    return 0; 
  } catch (e) {
    return 0;
  }
}

export async function saveHighScore(score) {
  try {
    const current = await loadHighScore();
    if (score > current) {
      await AsyncStorage.setItem(HIGHSCORE_KEY, String(score));
    }
  } catch (e) {
    console.log('Error saving high score:', e);
  }
}

export async function loadHighScore() {
  try {
    const saved = await AsyncStorage.getItem(HIGHSCORE_KEY);
    return saved !== null ? parseInt(saved) : 0;
  } catch (e) {
    return 0;
  }
}