import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  BsCheckCircleFill,
  BsMicFill,
  BsRecordCircleFill,
} from 'react-icons/bs';
import './index.css';

const MAX_RECORD_TIME = 300;

function VoiceRecorder({
  onRecordingComplete,
  disabled = false,
  ready = true,
  processing = false,
  processingMessage = 'Evaluating your answer and preparing the next question...',
  processingDetail = 'Your answer is being evaluated. The next question will appear as soon as it is ready.',
  waitingMessage = 'Wait for the interviewer to finish before recording.',
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState(null);
  const [submissionStatus, setSubmissionStatus] = useState('ready');
  const [errorMessage, setErrorMessage] = useState('');
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const audioPreviewUrlRef = useRef(null);
  const startLockRef = useRef(false);
  const submitLockRef = useRef(false);
  const mountedRef = useRef(true);

  const clearPreview = () => {
    if (audioPreviewUrlRef.current) {
      URL.revokeObjectURL(audioPreviewUrlRef.current);
      audioPreviewUrlRef.current = null;
    }
    setAudioPreviewUrl(null);
    setRecordedBlob(null);
    setRecordingTime(0);
  };

  function stopRecording() {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
    setIsRecording(false);
  }

  useEffect(() => {
    if (!isRecording) return undefined;

    const timerId = window.setInterval(() => {
      setRecordingTime((time) => Math.min(time + 1, MAX_RECORD_TIME));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isRecording]);

  useEffect(() => {
    if (ready && submissionStatus === 'submitted') {
      setSubmissionStatus('ready');
    }
  }, [ready, submissionStatus]);

  useEffect(() => {
    if (isRecording && recordingTime >= MAX_RECORD_TIME) {
      stopRecording();
      toast.success('Maximum recording time reached (5 minutes).');
    }
  }, [isRecording, recordingTime]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (audioPreviewUrlRef.current) {
        URL.revokeObjectURL(audioPreviewUrlRef.current);
      }
    };
  }, []);

  const startRecording = async () => {
    if (
      startLockRef.current ||
      isRecording ||
      isStarting ||
      disabled ||
      !ready ||
      processing ||
      isSubmitting
    ) {
      return;
    }

    startLockRef.current = true;
    setIsStarting(true);
    setSubmissionStatus('ready');
    setErrorMessage('');
    clearPreview();

    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        throw new Error('Audio recording is not supported in this browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;

      const preferredMimeType = 'audio/webm;codecs=opus';
      const mimeType = MediaRecorder.isTypeSupported(preferredMimeType)
        ? preferredMimeType
        : 'audio/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        mediaRecorderRef.current = null;
        streamRef.current = null;
        if (!mountedRef.current) return;

        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        if (!audioBlob.size) {
          setSubmissionStatus('error');
          setErrorMessage('No audio was captured. Please try recording again.');
          return;
        }

        const previewUrl = URL.createObjectURL(audioBlob);
        audioPreviewUrlRef.current = previewUrl;
        setRecordedBlob(audioBlob);
        setAudioPreviewUrl(previewUrl);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingTime(0);
    } catch (error) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      console.warn('Microphone access failed', { errorName: error.name || 'Error' });
      setSubmissionStatus('error');
      setErrorMessage(
        'Could not access your microphone. Allow microphone access and try again.'
      );
      toast.error('Could not access microphone. Check your browser permissions.');
    } finally {
      startLockRef.current = false;
      setIsStarting(false);
    }
  };

  const handleSubmit = async () => {
    if (
      !recordedBlob ||
      submitLockRef.current ||
      disabled ||
      !ready ||
      processing
    ) {
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setSubmissionStatus('processing');
    setErrorMessage('');

    try {
      const result = await onRecordingComplete(recordedBlob);
      if (result === false) {
        setSubmissionStatus('error');
        setErrorMessage(
          'Your answer could not be processed. Your recording is saved; retry or record again.'
        );
        return;
      }

      clearPreview();
      setSubmissionStatus('submitted');
    } catch (error) {
      console.error('Recording submission failed', {
        httpStatus: error.response?.status || null,
      });
      setSubmissionStatus('error');
      setErrorMessage(
        'Your answer could not be processed. Your recording is saved; retry or record again.'
      );
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleReRecord = () => {
    if (disabled || !ready || processing || isSubmitting) return;
    clearPreview();
    setSubmissionStatus('ready');
    setErrorMessage('');
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
  };

  const busy = processing || isSubmitting;
  const canRecord = ready && !disabled && !busy;

  return (
    <div className="voice-recorder" aria-live="polite">
      {busy && (
        <div className="vr-state-block vr-processing-state" role="status">
          <span className="vr-spinner" aria-hidden="true" />
          <span className="vr-state-title">{processingMessage}</span>
          <span className="vr-state-copy">{processingDetail}</span>
        </div>
      )}

      {!busy && isRecording && (
        <div className="vr-recording-area">
          <div className="vr-recording-status">
            <BsRecordCircleFill className="vr-record-dot" />
            <span className="vr-status-text">Recording</span>
          </div>
          <span className="vr-timer">
            {formatTime(recordingTime)} / {formatTime(MAX_RECORD_TIME)}
          </span>
          <button
            type="button"
            className="vr-stop-btn"
            onClick={stopRecording}
            aria-label="Stop recording"
          >
            Stop recording
          </button>
        </div>
      )}

      {!busy && !isRecording && submissionStatus === 'submitted' && (
        <div className="vr-state-block vr-submitted-state" role="status">
          <BsCheckCircleFill className="vr-submitted-icon" />
          <span className="vr-state-title">Answer submitted</span>
          <span className="vr-state-copy">
            Your response is saved. Listen for the next question.
          </span>
        </div>
      )}

      {!busy && !isRecording && submissionStatus === 'error' && (
        <div className="vr-state-block vr-error-state">
          <span className="vr-state-title">Recording needs attention</span>
          <p className="vr-state-copy" role="alert">{errorMessage}</p>
          {recordedBlob && audioPreviewUrl && (
            <audio
              className="vr-audio-player"
              src={audioPreviewUrl}
              controls
              aria-label="Review your recorded answer"
            />
          )}
          <div className="vr-preview-actions">
            {recordedBlob && (
              <button
                type="button"
                className="vr-rerecord-btn"
                onClick={handleReRecord}
                disabled={!canRecord}
              >
                Re-record
              </button>
            )}
            <button
              type="button"
              className="vr-submit-btn"
              onClick={recordedBlob ? handleSubmit : startRecording}
              disabled={!canRecord}
            >
              {recordedBlob ? 'Retry submission' : 'Try recording again'}
            </button>
          </div>
        </div>
      )}

      {!busy && !isRecording && submissionStatus !== 'submitted' &&
        submissionStatus !== 'error' && recordedBlob && (
          <div className="vr-preview">
            <p className="vr-preview-label">Review your answer before submitting</p>
            <audio
              className="vr-audio-player"
              src={audioPreviewUrl}
              controls
              aria-label="Review your recorded answer"
            />
            <p className="vr-preview-duration">
              Duration: {formatTime(recordingTime)}
            </p>
            <div className="vr-preview-actions">
              <button
                type="button"
                className="vr-rerecord-btn"
                onClick={handleReRecord}
                disabled={!canRecord}
              >
                Re-record
              </button>
              <button
                type="button"
                className="vr-submit-btn"
                onClick={handleSubmit}
                disabled={!canRecord}
              >
                <BsCheckCircleFill className="vr-btn-icon" />
                Submit Answer
              </button>
            </div>
          </div>
        )}

      {!busy && !isRecording && submissionStatus === 'ready' && !recordedBlob && (
        ready ? (
          <div className="vr-ready-state">
            <span className="vr-state-label">Ready to record</span>
            <button
              type="button"
              className={`vr-record-btn ${!canRecord ? 'vr-record-btn-disabled' : ''}`}
              onClick={startRecording}
              disabled={!canRecord || isStarting}
            >
              <BsMicFill className="vr-btn-icon" />
              {isStarting ? 'Starting microphone...' : 'Record Answer'}
            </button>
            <span className="vr-state-copy">Up to 5 minutes per response</span>
          </div>
        ) : (
          <div className="vr-state-block vr-waiting-state" role="status">
            <span className="vr-state-title">
              {waitingMessage.includes('complete') ? 'Interview complete' : 'Please wait'}
            </span>
            <span className="vr-state-copy">{waitingMessage}</span>
          </div>
        )
      )}
    </div>
  );
}

export default VoiceRecorder;
