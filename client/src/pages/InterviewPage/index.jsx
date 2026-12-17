import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  getInterview,
  submitTextAnswer,
  transcribeAudio,
  submitCode,
  endInterview,
} from '../../services/interviewService.js';
import VoiceRecorder from '../../components/VoiceRecorder';
import AudioPlayer from '../../components/AudioPlayer';
import CodeEditor from '../../components/CodeEditor';
import { FaUserTie } from 'react-icons/fa';
import {
  BsRecordCircleFill,
  BsKeyboardFill,
  BsCodeSlash,
  BsCheck,
  BsCheckCircleFill,
  BsXCircleFill,
} from 'react-icons/bs';
import toast from 'react-hot-toast';
import './index.css';

const STATE_SPEAKING = 'speaking';
const STATE_THINKING = 'thinking';
const STATE_LISTENING = 'listening';
const STATE_FAREWELL = 'farewell';

function InterviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [ending, setEnding] = useState(false);
  const submissionLockRef = useRef(false);

  const [interviewerState, setInterviewerState] = useState(STATE_SPEAKING);

  const [showTextFallback, setShowTextFallback] = useState(false);
  const [textAnswer, setTextAnswer] = useState('');
  const [submissionError, setSubmissionError] = useState('');

  const [code, setCode] = useState('');
  const [codeLanguage, setCodeLanguage] = useState('javascript');
  const [codeEvaluation, setCodeEvaluation] = useState(null);

  const [currentAudio, setCurrentAudio] = useState(null);
  const [audioKey, setAudioKey] = useState(0);

  const [currentQuestionNum, setCurrentQuestionNum] = useState(1);
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [interviewerText, setInterviewerText] = useState('');
  const [farewellMessage, setFarewellMessage] = useState('');

useEffect(() => {
  const loadInterview = async () => {
    try {
      const data = await getInterview(id);
      setCurrentQuestionNum(data.currentQuestion);
      setTotalQuestions(data.totalQuestions);

      if (data.questions && data.questions.length > 0) {
        const qIndex = data.currentQuestion - 1;
        setCurrentQuestion(data.questions[qIndex] || data.questions[0]);
      }

      const interviewerMsgs = data.messages.filter(
        (m) => m.role === 'interviewer'
      );
      if (data.currentQuestion === 1 && interviewerMsgs.length >= 1) {
        setInterviewerText(interviewerMsgs[0].content);
      } else if (interviewerMsgs.length > 0) {
        setInterviewerText(interviewerMsgs[interviewerMsgs.length - 1].content);
      }

      if (data.currentQuestion === 1) {
        const audio = location.state?.audio || data.lastAudio;
        if (audio) {
          setCurrentAudio(audio);
          setInterviewerState(STATE_SPEAKING);
        } else {
          setInterviewerState(STATE_LISTENING);
        }
      } else {
        setInterviewerState(STATE_LISTENING);
      }
    } catch (error) {
      toast.error('Failed to load interview');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };
  loadInterview();
}, [id, navigate, location.state]);

const handleAudioEnded = () => {
  if (interviewerState === STATE_FAREWELL) return;
  setInterviewerState(STATE_LISTENING);
};

const resetAnswerFields = ({ preserveCodeEvaluation = false } = {}) => {
  setTextAnswer('');
  setCode('');
  if (!preserveCodeEvaluation) setCodeEvaluation(null);
  setSubmissionError('');
  setShowTextFallback(false);
};

const processAnswerResult = (result) => {
  if (result.isComplete) {
    const farewellText =
      'Thank you for completing the interview! I really enjoyed our conversation. Let me prepare your detailed feedback report...';
    setFarewellMessage(farewellText);
    setInterviewerState(STATE_FAREWELL);

    if (result.audio) {
      setTimeout(() => {
        setCurrentAudio(result.audio);
        setAudioKey((prev) => prev + 1);
      }, 100);
      setTimeout(() => handleEndInterview(), 10000);
    } else {
      setTimeout(() => handleEndInterview(), 4000);
    }
    return;
  }

  setInterviewerText(result.response);
  setCurrentQuestionNum(result.currentQuestion);
  setCurrentQuestion(result.question);
  setCurrentAudio(result.audio);
  setAudioKey((prev) => prev + 1);
  resetAnswerFields({ preserveCodeEvaluation: Boolean(result.evaluation) });
  if (result.evaluation) setCodeEvaluation(result.evaluation);

  setInterviewerState(result.audio ? STATE_SPEAKING : STATE_LISTENING);
};

const submitAndProcess = async (answerText) => {
  if (submissionLockRef.current) return false;
  submissionLockRef.current = true;
  setSubmissionError('');
  setCodeEvaluation(null);
  setSubmitting(true);
  setInterviewerState(STATE_THINKING);
  try {
    const result = await submitTextAnswer(id, answerText);
    processAnswerResult(result);
    return true;
  } catch (error) {
    const message = error.response?.data?.message || 'Failed to submit answer';
    setSubmissionError(message);
    toast.error(message);
    setInterviewerState(STATE_LISTENING);
    return false;
  } finally {
    setSubmitting(false);
    submissionLockRef.current = false;
  }
};

const handleRecordingComplete = async (audioBlob) => {
  if (submissionLockRef.current) return false;
  submissionLockRef.current = true;
  setSubmissionError('');
  setCodeEvaluation(null);
  setSubmitting(true);
  setInterviewerState(STATE_THINKING);
  try {
    const data = await transcribeAudio(audioBlob);
    const answerText =
      data.text && !data.text.startsWith('[')
        ? data.text
        : 'The candidate provided a verbal response.';

    const result = await submitTextAnswer(id, answerText);
    processAnswerResult(result);
    return true;
  } catch (error) {
    toast.error(error.response?.data?.message || 'Failed to submit answer');
    setInterviewerState(STATE_LISTENING);
    return false;
  } finally {
    setSubmitting(false);
    submissionLockRef.current = false;
  }
};

const handleSubmitText = () => {
  if (!textAnswer.trim()) return toast.error('Please type your answer.');
  submitAndProcess(textAnswer);
};

const handleSubmitCode = async (answer = code, alreadySubmitting = false) => {
  if (!answer.trim()) {
    toast.error('Please write some code.');
    return false;
  }
  if (!alreadySubmitting) {
    if (submissionLockRef.current) return false;
    submissionLockRef.current = true;
    setSubmissionError('');
    setCodeEvaluation(null);
    setSubmitting(true);
    setInterviewerState(STATE_THINKING);
  }

  try {
    const result = await submitCode(id, answer, codeLanguage);
    setCodeEvaluation(result.evaluation);
    toast.success(`Code evaluated: ${result.evaluation.score}/100`);

    if (result.isComplete) {
      setFarewellMessage(
        'Thank you for completing the interview! I really enjoyed our conversation. Let me prepare your detailed feedback report...'
      );
      setInterviewerState(STATE_FAREWELL);
      if (result.audio) {
        setTimeout(() => {
          setCurrentAudio(result.audio);
          setAudioKey((prev) => prev + 1);
        }, 100);
        setTimeout(() => handleEndInterview(), 10000);
      } else {
        setTimeout(() => handleEndInterview(), 4000);
      }
      return true;
    }

    processAnswerResult(result);
    return true;
  } catch (error) {
    const message = error.response?.data?.message || 'Failed to evaluate code';
    if (!alreadySubmitting) setSubmissionError(message);
    toast.error(message);
    setInterviewerState(STATE_LISTENING);
    return false;
  } finally {
    if (!alreadySubmitting) {
      setSubmitting(false);
      submissionLockRef.current = false;
    }
  }
};

const handleCodeExplanationRecording = async (audioBlob) => {
  if (submissionLockRef.current) return false;
  submissionLockRef.current = true;
  setSubmissionError('');
  setCodeEvaluation(null);
  setSubmitting(true);
  setInterviewerState(STATE_THINKING);

  try {
    const data = await transcribeAudio(audioBlob);
    const explanation = data.text || 'Verbal explanation provided.';
    setCode(explanation);
    return await handleSubmitCode(explanation, true);
  } catch (error) {
    const message =
      error.response?.data?.message || 'Failed to transcribe your explanation';
    toast.error(message);
    setInterviewerState(STATE_LISTENING);
    return false;
  } finally {
    setSubmitting(false);
    submissionLockRef.current = false;
  }
};

const handleEndInterview = async () => {
  setEnding(true);
  try {
    await endInterview(id);
    navigate(`/feedback/${id}`);
  } catch (error) {
    toast.error('Failed to generate feedback');
  } finally {
    setEnding(false);
  }
};

  if (loading) {
    return (
      <div className="interview-loading-state" role="status" aria-live="polite">
        <div className="spinner-border spinner-border-sm" role="status" />
        <p className="interview-loading-text">Loading your interview...</p>
      </div>
    );
  }

  const isCodeQuestion = currentQuestion?.isCodeQuestion;
  const progressPercent = (currentQuestionNum / totalQuestions) * 100;
  const isSpeaking = interviewerState === STATE_SPEAKING;
  const isThinking = interviewerState === STATE_THINKING;
  const isListening = interviewerState === STATE_LISTENING;
  const isFarewell = interviewerState === STATE_FAREWELL;
  const responseLoadingMessage =
    currentQuestionNum >= totalQuestions
      ? 'Finishing your interview...'
      : 'Evaluating your answer and preparing the next question...';
  const responseLoadingDetail =
    currentQuestionNum >= totalQuestions
      ? 'Preparing your closing message.'
      : 'The next question will appear as soon as it is ready.';
  const renderSubmissionError = (onRetry, retryLabel) =>
    submissionError && (
      <div className="answer-submit-error" role="alert">
        <p>{submissionError}</p>
        <button type="button" onClick={onRetry} disabled={submitting}>
          {retryLabel}
        </button>
      </div>
    );

  return (
    <div className="interview-layout">
      <div className="interview-topbar">
        <div className="topbar-left">
          <span className="topbar-question-label">
            Question {currentQuestionNum} of {totalQuestions}
          </span>
          <div className="topbar-progress-track">
            <div
              className="topbar-progress-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
        <div className="topbar-right">
          {currentQuestionNum >= totalQuestions && isListening && (
            <button
              className={`topbar-end-btn ${ending ? 'topbar-end-btn-disabled' : ''}`}
              onClick={handleEndInterview}
              disabled={ending}
            >
              {ending ? 'Generating Feedback...' : 'End Interview'}
            </button>
          )}
        </div>
      </div>

      <div className="interviewer-panel">
        <div className="interviewer-avatar-block">
          <div className="interviewer-avatar-circle">
            <FaUserTie className="interviewer-avatar-icon" />
          </div>
          <div className="interviewer-avatar-info">
            <span className="interviewer-avatar-name">Natalie</span>
            <span className="interviewer-avatar-role">AI Interviewer</span>
          </div>
        </div>

        <div className="interviewer-status-block">
          {isSpeaking && (
            <span className="status-text status-speaking">Speaking...</span>
          )}
          {isThinking && (
            <div className="status-thinking-row">
              <div className="spinner-border spinner-border-sm" role="status" />
            <span className="status-text status-thinking">
              {responseLoadingMessage}
            </span>
            </div>
          )}
          {isListening && (
            <div className="status-listening-row">
              <BsRecordCircleFill className="status-listening-icon" />
              <span className="status-text status-listening">
                Your turn to answer
              </span>
            </div>
          )}
          {isFarewell && (
            <div className="status-farewell-row">
              <div className="spinner-border spinner-border-sm" role="status" />
              <span className="status-text status-farewell">
                Wrapping up...
              </span>
            </div>
          )}
        </div>

        {currentAudio && (
          <AudioPlayer
            key={audioKey}
            audioBase64={currentAudio}
            autoPlay={true}
            onEnded={handleAudioEnded}
          />
        )}

        {isFarewell && (
          <div className="interviewer-farewell-block">
            <p className="interviewer-farewell-text">{farewellMessage}</p>
            <div className="spinner-border spinner-border-sm" role="status" />
          </div>
        )}

        {!isFarewell && !isThinking && interviewerText && (
          <div className="interviewer-message-block">
            <p className="interviewer-message-text">{interviewerText}</p>
            {isListening && currentAudio && (
              <button
                className="interviewer-hear-again-link"
                onClick={() => {
                  setAudioKey((prev) => prev + 1);
                  setInterviewerState(STATE_SPEAKING);
                }}
              >
                Hear Again
              </button>
            )}
          </div>
        )}

        {!isFarewell && currentQuestion && !isThinking && (
          <div className="interviewer-question-callout">
            <div className="question-callout-header">
              <span className="question-num-badge">Q{currentQuestionNum}</span>
              <span className="question-type-badge">{currentQuestion.type}</span>
              {isCodeQuestion && (
                <span className="question-code-badge">
                  <BsCodeSlash className="question-code-icon" /> Code
                </span>
              )}
            </div>
            <p className="question-callout-text">{currentQuestion.text}</p>
          </div>
        )}
      </div>

      <div className="answer-panel">
        <>
            {!isCodeQuestion && (
              <>
                <div className="voice-answer-block">
                  <div className="voice-block-header">
                    <div>
                      <h3 className="voice-block-title">Record Your Answer</h3>
                      <p className="voice-block-desc">
                        Click record, speak your answer (max 5 min), then submit
                      </p>
                    </div>
                  </div>
                  <div className="voice-block-area">
                    <VoiceRecorder
                      onRecordingComplete={handleRecordingComplete}
                      disabled={!isListening || submitting}
                      ready={isListening}
                      processing={submitting}
                      processingMessage={responseLoadingMessage}
                      processingDetail={responseLoadingDetail}
                      waitingMessage={
                        isFarewell
                          ? 'Interview complete. Your feedback report is being prepared.'
                          : isSpeaking
                          ? 'Natalie is speaking. Listen before recording your answer.'
                          : 'Generating your next question. You can record when it is your turn.'
                      }
                    />
                  </div>
                </div>

                {isListening && <div className="text-fallback-block">
                  <button
                    type="button"
                    className="text-fallback-toggle-btn"
                    onClick={() => setShowTextFallback(!showTextFallback)}
                    disabled={submitting}
                    aria-expanded={showTextFallback}
                    aria-controls="text-answer-panel"
                  >
                    <span className="text-fallback-toggle-label">
                      <BsKeyboardFill className="text-fallback-icon" />
                      {showTextFallback
                        ? 'Hide text input'
                        : 'Prefer typing instead?'}
                    </span>
                    <span
                      className={
                        showTextFallback
                          ? 'toggle-arrow-open'
                          : 'toggle-arrow-closed'
                      }
                      aria-hidden="true"
                    >
                      &#9660;
                    </span>
                  </button>
                  <div
                    id="text-answer-panel"
                    className="text-answer-block"
                    hidden={!showTextFallback}
                  >
                    <textarea
                      className={`text-answer-textarea ${submitting ? 'text-answer-textarea-disabled' : ''}`}
                      placeholder="Type your answer here..."
                      value={textAnswer}
                      onChange={(e) => {
                        setTextAnswer(e.target.value);
                        setSubmissionError('');
                      }}
                      rows={4}
                      disabled={submitting}
                    />
                    {renderSubmissionError(handleSubmitText, 'Retry answer submission')}
                    <button
                      type="button"
                      className={`submit-text-btn ${submitting || !textAnswer.trim() ? 'submit-text-btn-disabled' : ''}`}
                      onClick={handleSubmitText}
                      disabled={submitting || !textAnswer.trim()}
                    >
                      {submitting ? 'Submitting...' : 'Submit Text Answer'}
                    </button>
                  </div>
                </div>}
              </>
            )}

            {isCodeQuestion && (
              <div className="code-answer-block">
                <div className="code-block-header">
                  <h3 className="code-block-title">
                    <BsCodeSlash className="code-title-icon" />
                    {currentQuestion.codeType === 'fix'
                      ? 'Fix the Code'
                      : currentQuestion.codeType === 'explain'
                      ? 'Explain the Code'
                      : 'Write Your Solution'}
                  </h3>
                  <select
                    value={codeLanguage}
                    onChange={(e) => setCodeLanguage(e.target.value)}
                    className="code-language-select"
                    disabled={!isListening || submitting}
                  >
                    <option value="javascript">JavaScript</option>
                    <option value="python">Python</option>
                    <option value="java">Java</option>
                    <option value="cpp">C++</option>
                  </select>
                </div>

                {currentQuestion.codeSnippet && (
                  <div className="code-snippet-box">
                    <h4 className="code-snippet-label">
                      {currentQuestion.codeType === 'fix'
                        ? 'Buggy Code:'
                        : 'Code to Explain:'}
                    </h4>
                    <pre className="code-snippet-pre">
                      {currentQuestion.codeSnippet}
                    </pre>
                  </div>
                )}

                {currentQuestion.codeType !== 'explain' ? (
                  <>
                    <CodeEditor
                      value={
                        code ||
                        (currentQuestion.codeType === 'fix'
                          ? currentQuestion.codeSnippet || ''
                          : '')
                      }
                      onChange={(val) => {
                        setCode(val || '');
                        setSubmissionError('');
                      }}
                      language={currentQuestion.codeLanguage || codeLanguage}
                      readOnly={!isListening || submitting}
                    />
                    <button
                      className={`submit-code-btn ${submitting || !code.trim() ? 'submit-code-btn-disabled' : ''}`}
                      onClick={() => handleSubmitCode()}
                      disabled={!isListening || submitting || !code.trim()}
                    >
                      {submitting
                        ? 'Evaluating...'
                        : currentQuestion.codeType === 'fix'
                        ? 'Submit Fixed Code'
                        : 'Submit Solution'}
                    </button>
                    {renderSubmissionError(
                        () => handleSubmitCode(),
                        'Retry code evaluation'
                    )}
                  </>
                ) : (
                  <div className="explain-answer-block">
                    <p className="explain-hint-text">
                      Explain verbally what this code does, or type your
                      explanation below.
                    </p>

                    <div className="voice-block-area">
                      <VoiceRecorder
                        onRecordingComplete={handleCodeExplanationRecording}
                        disabled={!isListening || submitting}
                        ready={isListening}
                        processing={submitting}
                        processingMessage={responseLoadingMessage}
                        processingDetail={responseLoadingDetail}
                        waitingMessage={
                          isFarewell
                            ? 'Interview complete. Your feedback report is being prepared.'
                            : isSpeaking
                            ? 'Natalie is speaking. Listen before explaining the code.'
                            : 'Generating your next question. You can explain the code when it is your turn.'
                        }
                      />
                    </div>

                    {isListening && <div className="text-fallback-block">
                      <button
                        type="button"
                        className="text-fallback-toggle-btn"
                        onClick={() => setShowTextFallback(!showTextFallback)}
                        disabled={submitting}
                        aria-expanded={showTextFallback}
                        aria-controls="code-explanation-panel"
                      >
                        <span className="text-fallback-toggle-label">
                          <BsKeyboardFill className="text-fallback-icon" />
                          {showTextFallback
                            ? 'Hide'
                            : 'Prefer typing your explanation?'}
                        </span>
                        <span
                          className={
                            showTextFallback
                              ? 'toggle-arrow-open'
                              : 'toggle-arrow-closed'
                          }
                          aria-hidden="true"
                        >
                          &#9660;
                        </span>
                      </button>
                      <div
                        id="code-explanation-panel"
                        className="text-answer-block"
                        hidden={!showTextFallback}
                      >
                        <textarea
                          className={`text-answer-textarea ${submitting ? 'text-answer-textarea-disabled' : ''}`}
                          placeholder="Type your explanation... What does this code do?"
                          value={code}
                          onChange={(e) => {
                            setCode(e.target.value);
                            setSubmissionError('');
                          }}
                          rows={4}
                          disabled={submitting}
                        />
                        {renderSubmissionError(
                          () => handleSubmitCode(),
                          'Retry explanation submission'
                        )}
                        <button
                          type="button"
                          className={`submit-code-btn ${submitting || !code.trim() ? 'submit-code-btn-disabled' : ''}`}
                          onClick={() => handleSubmitCode()}
                          disabled={submitting || !code.trim()}
                        >
                          {submitting
                            ? 'Evaluating...'
                            : 'Submit Explanation'}
                        </button>
                      </div>
                    </div>}
                  </div>
                )}

              </div>
            )}
        </>

        {isSpeaking &&
          isCodeQuestion &&
          currentQuestion.codeType !== 'explain' && (
          <div className="answer-panel-status">
            <p className="answer-panel-status-text">
              Natalie is speaking... please listen carefully
            </p>
          </div>
        )}
        {isThinking &&
          isCodeQuestion &&
          currentQuestion.codeType !== 'explain' && (
          <div className="answer-panel-status">
            <div className="spinner-border spinner-border-sm" role="status" />
            <p className="answer-panel-status-text">{responseLoadingMessage}</p>
          </div>
        )}
        {isFarewell &&
          isCodeQuestion &&
          currentQuestion.codeType !== 'explain' && (
          <div className="answer-panel-status">
            <div className="spinner-border spinner-border-sm" role="status" />
            <p className="answer-panel-status-text">
              Generating your feedback report...
            </p>
          </div>
        )}
        {codeEvaluation && (
          <div
            className={
              codeEvaluation.isCorrect
                ? 'code-eval-block code-eval-correct'
                : 'code-eval-block code-eval-incorrect'
            }
          >
            <p className="code-eval-context">Feedback on your previous code answer</p>
            <div className="code-eval-header">
              <span className="code-eval-status">
                {codeEvaluation.isCorrect ? (
                  <>
                    <BsCheckCircleFill className="code-eval-icon-correct" />
                    Correct
                  </>
                ) : (
                  <>
                    <BsXCircleFill className="code-eval-icon-incorrect" />
                    Needs Improvement
                  </>
                )}
              </span>
              <span className="code-eval-score">
                Score: {codeEvaluation.score}/100
              </span>
            </div>
            <p className="code-eval-feedback">{codeEvaluation.feedback}</p>
            {codeEvaluation.suggestions && (
              <p className="code-eval-suggestions">
                <strong>Tip:</strong> {codeEvaluation.suggestions}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="interview-timeline">
        <div className="timeline-dots-row">
          {Array.from({ length: totalQuestions }, (_, i) => {
            const qNum = i + 1;
            const isAnswered = qNum < currentQuestionNum;
            const isCurrent = qNum === currentQuestionNum;
            let dotClass = 'timeline-dot-circle';
            if (isAnswered) dotClass += ' timeline-dot-answered';
            if (isCurrent) dotClass += ' timeline-dot-current';
            return (
              <div key={i} className={dotClass}>
                {isAnswered ? (
                  <BsCheck className="timeline-check-icon" />
                ) : (
                  qNum
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default InterviewPage;
