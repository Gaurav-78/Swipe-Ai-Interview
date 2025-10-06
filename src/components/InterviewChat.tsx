import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Input, Button, Card, Typography, List, Progress, Alert, Result, Space, Spin } from 'antd';
import { SendOutlined, PauseOutlined, CheckCircleOutlined, HomeOutlined } from '@ant-design/icons';
import { RootState } from '../store';
import { 
  startInterview, answerQuestion, nextQuestion, setTimer, startTimer, stopTimer,
  completeInterview, pauseInterview, resumeInterview, updateQuestionScore
} from '../store/interviewSlice';
import { updateCandidate, addChatMessage, clearCurrentCandidate } from '../store/candidateSlice';
import { AIService } from '../services/aiService';

const { Title, Text } = Typography;
const { TextArea } = Input;

const InterviewChat: React.FC = () => {
  const dispatch = useDispatch();
  const { currentCandidateId, candidates, chatMessages } = useSelector((state: RootState) => state.candidates);
  const { currentInterview, isInterviewInProgress, timer, isTimerRunning } = useSelector((state: RootState) => state.interview);
  
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [interviewCompleted, setInterviewCompleted] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentCandidate = currentCandidateId ? candidates.find(c => c.id === currentCandidateId) : null;
  const candidateMessages = currentCandidateId ? chatMessages[currentCandidateId] || [] : [];

  useEffect(() => {
    if (currentCandidate && !currentInterview && !isInterviewInProgress && !interviewCompleted) {
      startNewInterview();
    }
  }, [currentCandidate, currentInterview, isInterviewInProgress, interviewCompleted]);

  useEffect(() => {
    if (isTimerRunning && timer > 0) {
      const interval = setInterval(() => {
        dispatch(setTimer(timer - 1));
      }, 1000);
      return () => clearInterval(interval);
    } else if (isTimerRunning && timer === 0) {
      handleTimeUp();
    }
  }, [timer, isTimerRunning, dispatch]);

  useEffect(() => {
    scrollToBottom();
  }, [candidateMessages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const startNewInterview = async () => {
    if (!currentCandidateId) return;
    setIsGeneratingQuestions(true);
    
    try {
      const questions = await AIService.generateQuestions();
      const interview = {
        candidateId: currentCandidateId,
        questions,
        currentQuestionIndex: 0,
        isCompleted: false,
        startTime: Date.now(),
      };

      dispatch(startInterview(interview));
      dispatch(updateCandidate({ 
        id: currentCandidateId, 
        status: 'in-progress',
        currentQuestion: 0,
        startTime: Date.now()
      }));

      const firstQuestion = questions[0];
      dispatch(addChatMessage({
        candidateId: currentCandidateId,
        message: {
          id: `q-${firstQuestion.id}`,
          type: 'ai',
          content: firstQuestion.text,
          timestamp: Date.now(),
          questionId: firstQuestion.id,
        },
      }));

      dispatch(setTimer(firstQuestion.timeLimit));
      dispatch(startTimer());
    } catch (error) {
      console.error('Failed to start interview:', error);
    } finally {
      setIsGeneratingQuestions(false);
    }
  };

  const handleTimeUp = async () => {
    if (!currentInterview || !currentCandidateId) return;
    const currentQuestion = currentInterview.questions[currentInterview.currentQuestionIndex];
    await submitAnswer(currentQuestion.id, '');
  };

  const submitAnswer = async (questionId: string, answer: string) => {
    if (!currentInterview || !currentCandidateId) return;

    setIsSubmitting(true);
    setIsEvaluating(true);
    dispatch(stopTimer());

    dispatch(addChatMessage({
      candidateId: currentCandidateId,
      message: {
        id: `a-${questionId}`,
        type: 'user',
        content: answer,
        timestamp: Date.now(),
        questionId,
      },
    }));

    dispatch(answerQuestion({ questionId, answer }));

    const question = currentInterview.questions.find(q => q.id === questionId);
    if (question) {
      try {
        const evaluation = await AIService.evaluateAnswer(question.text, answer);
        dispatch(updateQuestionScore({
          questionId,
          score: evaluation.score,
          feedback: evaluation.feedback
        }));

        dispatch(addChatMessage({
          candidateId: currentCandidateId,
          message: {
            id: `e-${questionId}`,
            type: 'ai',
            content: `Score: ${evaluation.score}/10\nFeedback: ${evaluation.feedback}`,
            timestamp: Date.now(),
            questionId,
          },
        }));
      } catch (error) {
        console.error('Evaluation failed:', error);
      } finally {
        setIsEvaluating(false);
      }
    }

    if (currentInterview.currentQuestionIndex < currentInterview.questions.length - 1) {
      dispatch(nextQuestion());
      const nextQ = currentInterview.questions[currentInterview.currentQuestionIndex + 1];
      
      setTimeout(() => {
        dispatch(addChatMessage({
          candidateId: currentCandidateId,
          message: {
            id: `q-${nextQ.id}`,
            type: 'ai',
            content: nextQ.text,
            timestamp: Date.now(),
            questionId: nextQ.id,
          },
        }));

        dispatch(setTimer(nextQ.timeLimit));
        dispatch(startTimer());
      }, 1000);
    } else {
      await completeInterviewProcess();
    }

    setIsSubmitting(false);
    setCurrentAnswer('');
  };

  const completeInterviewProcess = async () => {
    if (!currentInterview || !currentCandidateId) return;

    const scores = currentInterview.questions.map(q => q.score || 0).filter(score => score > 0);
    const totalScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    const answers = currentInterview.questions.map(q => q.answer || '');
    
    let summary = '';
    try {
      summary = await AIService.generateSummary(scores, answers);
    } catch (error) {
      summary = 'Interview completed successfully.';
    }

    setFinalScore(totalScore);
    dispatch(updateCandidate({ 
      id: currentCandidateId, 
      status: 'completed',
      score: totalScore,
      summary,
      endTime: Date.now(),
      currentQuestion: currentInterview.questions.length
    }));

    dispatch(completeInterview());
    dispatch(addChatMessage({
      candidateId: currentCandidateId,
      message: {
        id: 'complete',
        type: 'system',
        content: `Interview completed! Final score: ${totalScore.toFixed(1)}/10\nSummary: ${summary}`,
        timestamp: Date.now(),
      },
    }));

    setInterviewCompleted(true);
  };

  const handlePauseResume = () => {
    if (isTimerRunning) {
      dispatch(pauseInterview());
    } else {
      dispatch(resumeInterview());
    }
  };

  const handleSubmit = () => {
    if (!currentInterview || !currentAnswer.trim()) return;
    const currentQuestion = currentInterview.questions[currentInterview.currentQuestionIndex];
    submitAnswer(currentQuestion.id, currentAnswer);
  };

  const handleBackToHome = () => {
    dispatch(clearCurrentCandidate());
    dispatch(completeInterview());
    setInterviewCompleted(false);
  };

  if (isGeneratingQuestions) {
    return (
      <div style={{ textAlign: 'center', padding: '40px' }}>
        <Spin size="large" />
        <Title level={4} style={{ marginTop: '20px' }}>Preparing Interview Questions</Title>
      </div>
    );
  }

  if (interviewCompleted) {
    return (
      <div style={{ textAlign: 'center' }}>
        <Card>
          <Result
            icon={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
            title="Interview Completed!"
            subTitle={`Final score: ${finalScore.toFixed(1)}/10`}
            extra={[
              <Button key="home" type="primary" onClick={handleBackToHome}>
                Back to Home
              </Button>,
            ]}
          />
        </Card>
      </div>
    );
  }

  if (!currentInterview || !currentCandidate) {
    return <Alert message="No active interview" type="error" />;
  }

  const currentQuestion = currentInterview.questions[currentInterview.currentQuestionIndex];
  const progress = ((currentInterview.currentQuestionIndex + 1) / currentInterview.questions.length) * 100;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <Title level={4}>Full Stack Developer Interview</Title>
        <Button icon={<PauseOutlined />} onClick={handlePauseResume}>
          {isTimerRunning ? 'Pause' : 'Resume'}
        </Button>
      </div>

      <Progress percent={Math.round(progress)} style={{ marginBottom: '16px' }} />
      
      <Card style={{ marginBottom: '16px', height: '400px', overflow: 'auto' }}>
        <List
          dataSource={candidateMessages}
          renderItem={(message) => (
            <List.Item style={{ padding: '8px 0', justifyContent: message.type === 'user' ? 'flex-end' : 'flex-start' }}>
              <div style={{
                maxWidth: '70%',
                padding: '12px',
                borderRadius: '12px',
                background: message.type === 'user' ? '#1890ff' : '#f0f0f0',
                color: message.type === 'user' ? 'white' : 'black',
              }}>
                <Text style={{ whiteSpace: 'pre-wrap' }}>{message.content}</Text>
                <br />
                <Text type="secondary" style={{ fontSize: '12px', opacity: 0.7 }}>
                  {new Date(message.timestamp).toLocaleTimeString()}
                </Text>
              </div>
            </List.Item>
          )}
        />
        <div ref={messagesEndRef} />
      </Card>

      {!currentInterview.isCompleted && (
        <Card>
          <div style={{ marginBottom: '16px' }}>
            <Text strong>Question ({currentQuestion.type}): </Text>
            <Text>{currentQuestion.text}</Text>
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <Text strong>Time: </Text>
            <Text type={timer < 10 ? 'danger' : 'secondary'}>
              {Math.floor(timer / 60)}:{(timer % 60).toString().padStart(2, '0')}
            </Text>
          </div>

          <TextArea
            value={currentAnswer}
            onChange={(e) => setCurrentAnswer(e.target.value)}
            placeholder="Type your answer..."
            rows={4}
            style={{ marginBottom: '16px' }}
            disabled={isSubmitting || !isTimerRunning}
          />

          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={handleSubmit}
            loading={isSubmitting}
            disabled={!currentAnswer.trim() || !isTimerRunning}
            block
          >
            Submit Answer
          </Button>
        </Card>
      )}
    </div>
  );
};

export default InterviewChat;