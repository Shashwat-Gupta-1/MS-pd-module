'use client';

import React, { useState, useEffect, useRef, useCallback, createContext, useContext } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import type { ProfileData, Question, Inconsistency, Observation, Photo, PDSessionData, OccupationConfigItem } from './types';
import { initialProfileData } from './mockData';
import { getRequiredPhotosForOccupation } from './photoRegistry';
import { applicationsApi, pdSessionsApi, questionnaireApi } from './api';

export interface Officer {
    id: string;
    name: string;
    role: string;
    phone: string;
    branch?: string;
}

export type RecState = 'idle' | 'recording' | 'paused' | 'processing';

export interface CaseContextType {
    caseId: string;
    setCaseId: React.Dispatch<React.SetStateAction<string>>;
    applicationId: string;
    setApplicationId: React.Dispatch<React.SetStateAction<string>>;
    sessionId: string;
    setSessionId: React.Dispatch<React.SetStateAction<string>>;
    officer: Officer | null;
    setOfficer: React.Dispatch<React.SetStateAction<Officer | null>>;
    recState: RecState;
    setRecState: React.Dispatch<React.SetStateAction<RecState>>;
    questionnaireCompleted: boolean;
    setQuestionnaireCompleted: React.Dispatch<React.SetStateAction<boolean>>;
    completedChunks: number;
    setCompletedChunks: React.Dispatch<React.SetStateAction<number>>;
    recordingTime: number;
    isStreamingChunk: boolean;
    startRecording: () => Promise<void>;
    pauseRecording: () => void;
    resumeRecording: () => void;
    stopRecording: () => void;
    completePredefinedQuestionnaire: () => Promise<void>;
    loadApplicationData: (appId: string) => Promise<void>;
    refreshLiveState: () => Promise<void>;
    liveState: any;
    setLiveState: React.Dispatch<React.SetStateAction<any>>;
    profileData: ProfileData;
    setProfileData: React.Dispatch<React.SetStateAction<ProfileData>>;
    questions: Question[];
    setQuestions: React.Dispatch<React.SetStateAction<Question[]>>;
    inconsistencies: Inconsistency[];
    setInconsistencies: React.Dispatch<React.SetStateAction<Inconsistency[]>>;
    observations: Observation[];
    setObservations: React.Dispatch<React.SetStateAction<Observation[]>>;
    photos: Photo[];
    setPhotos: React.Dispatch<React.SetStateAction<Photo[]>>;
    generalRemarks: string;
    setGeneralRemarks: React.Dispatch<React.SetStateAction<string>>;
    consentTimestamp: Date | null;
    setConsentTimestamp: React.Dispatch<React.SetStateAction<Date | null>>;
    pdSession: PDSessionData | null;
    setPdSession: React.Dispatch<React.SetStateAction<PDSessionData | null>>;
    occupations: OccupationConfigItem[];
    selectedOccupationCode: string;
    setSelectedOccupationCode: (code: string) => void;
    navigate: (route: string) => void;
    currentRoute: string;
}

const CaseContext = createContext<CaseContextType | null>(null);

export const useCaseContext = () => {
    const ctx = useContext(CaseContext);
    if (!ctx) throw new Error("useCaseContext must be used within CaseProvider");
    return ctx;
};

export function CaseProvider({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();

    const [profileData, setProfileData] = useState<ProfileData>(initialProfileData);
    const [questions, setQuestions] = useState<Question[]>([]);
    const [inconsistencies, setInconsistencies] = useState<Inconsistency[]>([]);
    const [observations, setObservations] = useState<Observation[]>([]);
    const [photos, setPhotos] = useState<Photo[]>(() => getRequiredPhotosForOccupation('Self-Employed', 'Kirana'));
    const [generalRemarks, setGeneralRemarks] = useState('');
    const [consentTimestamp, setConsentTimestamp] = useState<Date | null>(null);
    const [pdSession, setPdSession] = useState<PDSessionData | null>(null);

    const [occupations, setOccupations] = useState<OccupationConfigItem[]>([]);
    const [selectedOccupationCode, setSelectedOccupationCode] = useState<string>('kirana');
    const [caseId, setCaseId] = useState<string>('');
    const [applicationId, setApplicationId] = useState<string>('');
    const [sessionId, setSessionId] = useState<string>('');
    const [officer, setOfficer] = useState<Officer | null>(null);

    // Audio & live interview state
    const [recState, setRecState] = useState<RecState>('idle');
    const [recordingTime, setRecordingTime] = useState<number>(0);
    const [questionnaireCompleted, setQuestionnaireCompleted] = useState<boolean>(false);
    const [completedChunks, setCompletedChunks] = useState<number>(0);
    const [isStreamingChunk, setIsStreamingChunk] = useState<boolean>(false);
    const [liveState, setLiveState] = useState<any>(null);

    // Audio refs
    const streamRef = useRef<MediaStream | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const timerIntervalRef = useRef<any>(null);
    const sliceTimeoutRef = useRef<any>(null);
    const chunkSeqRef = useRef<number>(0);
    const recordedBlobsRef = useRef<Blob[]>([]);
    const recStateRef = useRef<RecState>('idle');
    const sessionIdRef = useRef<string>('');

    useEffect(() => {
        recStateRef.current = recState;
    }, [recState]);

    useEffect(() => {
        sessionIdRef.current = sessionId;
    }, [sessionId]);

    // Synchronize photo requirements dynamically if the officer edits occupation before capturing photos
    useEffect(() => {
        setPhotos(prev => {
            const hasDone = prev.some(p => p.status === 'done');
            if (hasDone) return prev;
            const empType = profileData.business?.fields?.employmentType?.value || profileData.business?.fields?.empType?.value;
            const subCat = profileData.business?.fields?.subCategory?.value || profileData.business?.fields?.category?.value || profileData.business?.fields?.employerType?.value || profileData.business?.fields?.businessCategory?.value;
            return getRequiredPhotosForOccupation(empType, subCat);
        });
    }, [
        profileData.business?.fields?.employmentType?.value,
        profileData.business?.fields?.empType?.value,
        profileData.business?.fields?.subCategory?.value,
        profileData.business?.fields?.category?.value,
        profileData.business?.fields?.employerType?.value,
        profileData.business?.fields?.businessCategory?.value
    ]);

    const loadApplicationData = useCallback(async (appId: string) => {
        if (!appId) return;
        setApplicationId(appId);
        if (typeof window !== 'undefined') {
            localStorage.setItem('msf_application_id', appId);
        }
        try {
            const app = await applicationsApi.get(appId);
            if (app && app.applicant) {
                // Dynamically configure photo categories for applicant's occupation
                const empType = app.applicant.employment_type;
                const subCat = app.applicant.business_category || app.applicant.employer_type;
                const dynamicPhotos = getRequiredPhotosForOccupation(empType, subCat);
                setPhotos(dynamicPhotos);

                setProfileData(prev => {
                    const borrowerSec = prev.borrower;
                    if (!borrowerSec || !borrowerSec.fields) return prev;
                    return {
                        ...prev,
                        borrower: {
                            ...borrowerSec,
                            fields: {
                                ...borrowerSec.fields,
                                name: { ...borrowerSec.fields.name, value: app.applicant.name || borrowerSec.fields.name?.value || '' },
                                phone: { ...borrowerSec.fields.phone, value: app.applicant.phone || borrowerSec.fields.phone?.value || '' },
                                pan: { ...borrowerSec.fields.pan, value: app.applicant.pan || borrowerSec.fields.pan?.value || '' },
                                aadhaar: { ...borrowerSec.fields.aadhaar, value: app.applicant.aadhaar_number || app.applicant.aadhaar || borrowerSec.fields.aadhaar?.value || '' },
                            }
                        }
                    };
                });
            }
        } catch (e) {
            console.warn("Could not load application details:", e);
        }

        try {
            const activeSession = await pdSessionsApi.getActiveForApplication(appId);
            if (activeSession?.id) {
                setSessionId(activeSession.id);
                sessionIdRef.current = activeSession.id;
                if (typeof window !== 'undefined') {
                    localStorage.setItem('msf_session_id', activeSession.id);
                }
                try {
                    const st = await pdSessionsApi.getLiveState(activeSession.id);
                    if (st) setLiveState(st);
                } catch (stErr) {
                    console.warn("Could not load initial live state:", stErr);
                }

                // Hydrate any previously uploaded photos for this session
                try {
                    const existingPhotos = await pdSessionsApi.getPhotos(activeSession.id);
                    if (Array.isArray(existingPhotos) && existingPhotos.length > 0) {
                        setPhotos(prev => prev.map(p => {
                            const match = existingPhotos.find((e: any) => e.category === p.category);
                            if (match) {
                                const fullUrl = match.url?.startsWith('http') ? match.url : `http://localhost:8000${match.url}`;
                                return {
                                    ...p,
                                    status: 'done',
                                    url: fullUrl,
                                    gps: `${match.lat}° N, ${match.lng}° E`,
                                    timestamp: match.captured_at
                                };
                            }
                            return p;
                        }));
                    }
                } catch (phErr) {
                    console.warn("Could not load session photos in context:", phErr);
                }
            }
        } catch (e) {
            console.warn("Could not query active session for application:", e);
        }

        try {
            let qData = await questionnaireApi.getForCase(appId);
            if (!qData || (!qData.tier1_universal?.length && !qData.tier2_branch?.length && !qData.tier3_trade_specific?.length)) {
                qData = await questionnaireApi.getAllTiers();
            }
            if (qData) {
                const mapped: Question[] = [];
                (qData.tier1_universal || []).forEach((q: any) => {
                    mapped.push({
                        id: 't1_' + q.id,
                        tag: 'Universal KYC',
                        text: q.question_text,
                        reason: q.field_name ? 'Verifies: ' + q.field_name : 'Mandatory baseline question',
                        status: 'pending',
                        isNumeric: q.data_type === 'number',
                        fieldName: q.field_name,
                    });
                });
                (qData.tier2_branch || []).forEach((q: any) => {
                    mapped.push({
                        id: 't2_' + q.id,
                        tag: q.employment_type === 'salaried' ? 'Salaried' : 'Self-Employed',
                        text: q.question_text,
                        reason: q.field_name ? 'Verifies: ' + q.field_name : 'Employment/Business verification',
                        status: 'pending',
                        isNumeric: q.data_type === 'number',
                        fieldName: q.field_name,
                    });
                });
                (qData.tier3_trade_specific || []).forEach((q: any) => {
                    mapped.push({
                        id: 't3_' + q.id,
                        tag: 'Trade Benchmark',
                        text: q.question_text,
                        reason: q.field_name ? 'Verifies: ' + q.field_name : 'Industry-specific operational check',
                        status: 'pending',
                        isNumeric: q.data_type === 'number',
                        fieldName: q.field_name,
                    });
                });
                if (mapped.length > 0) {
                    setQuestions(mapped);
                }
            }
        } catch (qErr) {
            console.warn("Could not load case questions in context:", qErr);
        }
    }, []);

    const refreshLiveState = useCallback(async () => {
        const activeSessId = sessionIdRef.current || (typeof window !== 'undefined' ? localStorage.getItem('msf_session_id') : '');
        if (!activeSessId) return;
        try {
            const st = await pdSessionsApi.getLiveState(activeSessId);
            if (st) {
                setLiveState(st);
            }
        } catch (e) {
            console.warn("Failed to refresh live state:", e);
        }
    }, []);

    // 0. Load persisted data from localStorage safely after client hydration
    useEffect(() => {
        try {
            const savedProfile = localStorage.getItem('msf_profile_data');
            if (savedProfile) {
                const parsed = JSON.parse(savedProfile);
                if (parsed && typeof parsed === 'object') {
                    const sanitized: ProfileData = {};
                    for (const [k, v] of Object.entries(parsed)) {
                        if (v && typeof v === 'object' && 'title' in (v as any) && 'fields' in (v as any)) {
                            sanitized[k] = v as any;
                        }
                    }
                    if (sanitized.borrower && sanitized.business) {
                        setProfileData(sanitized);
                    }
                }
            }
            const savedCaseId = localStorage.getItem('msf_case_id');
            if (savedCaseId) {
                setCaseId(savedCaseId);
            }
            const savedAppId = localStorage.getItem('msf_application_id');
            if (savedAppId) {
                setApplicationId(savedAppId);
            }
            const savedSessionId = localStorage.getItem('msf_session_id');
            if (savedSessionId) {
                setSessionId(savedSessionId);
                sessionIdRef.current = savedSessionId;
            }
            const savedOfficer = localStorage.getItem('msf_officer');
            if (savedOfficer) {
                setOfficer(JSON.parse(savedOfficer));
            }
        } catch (e) {
            console.warn("Could not read from localStorage:", e);
        }
    }, []);

    // Persist profileData to localStorage whenever it changes
    useEffect(() => {
        if (typeof window !== 'undefined') {
            localStorage.setItem('msf_profile_data', JSON.stringify(profileData));
        }
    }, [profileData]);

    // Automatically sync caseId and applicationId from URL
    useEffect(() => {
        const match = pathname.match(/\/cases\/([^\/]+)/);
        if (match && match[1]) {
            const pathId = match[1];
            setCaseId(pathId);
            setApplicationId(pathId);
            if (typeof window !== 'undefined') {
                localStorage.setItem('msf_case_id', pathId);
                localStorage.setItem('msf_application_id', pathId);
            }
        }
    }, [pathname]);

    // Helper: Asynchronously dispatch audio slice to backend without blocking the microphone
    const sendSliceAsync = useCallback(async (chunkBlob: Blob, seq: number) => {
        const currentSession = sessionIdRef.current || (typeof window !== 'undefined' ? localStorage.getItem('msf_session_id') : '');
        if (!currentSession || chunkBlob.size === 0) return;

        setIsStreamingChunk(true);
        try {
            const base64Data = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    const resStr = (reader.result as string) || '';
                    const comma = resStr.indexOf(',');
                    resolve(comma !== -1 ? resStr.substring(comma + 1) : resStr);
                };
                reader.onerror = reject;
                reader.readAsDataURL(chunkBlob);
            });

            const activeQs = await pdSessionsApi.sendAudioChunk(currentSession, {
                chunk_sequence: seq,
                audio_chunk_base64: base64Data,
            });

            setCompletedChunks(prev => prev + 1);

            const st = await pdSessionsApi.getLiveState(currentSession);
            if (st) {
                setLiveState(st);
            } else if (Array.isArray(activeQs) && activeQs.length > 0) {
                setLiveState((prev: any) => ({
                    ...(prev || {}),
                    active_followup_questions: activeQs
                }));
            }
        } catch (streamErr) {
            console.warn(`Live audio slice ${seq} streaming notice:`, streamErr);
        } finally {
            setIsStreamingChunk(false);
        }
    }, []);

    // Helper: Continuous streaming of audio slices with 0ms gap
    const recordNextSlice = useCallback(() => {
        if (!streamRef.current || recStateRef.current !== 'recording') return;

        let mimeType = '';
        if (typeof MediaRecorder !== 'undefined') {
            if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
                mimeType = 'audio/webm;codecs=opus';
            } else if (MediaRecorder.isTypeSupported('audio/webm')) {
                mimeType = 'audio/webm';
            }
        }

        const recorder = mimeType
            ? new MediaRecorder(streamRef.current, { mimeType })
            : new MediaRecorder(streamRef.current);
        mediaRecorderRef.current = recorder;

        const sliceChunks: Blob[] = [];

        recorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) {
                sliceChunks.push(e.data);
                recordedBlobsRef.current.push(e.data);
            }
        };

        recorder.onstop = () => {
            if (sliceChunks.length > 0) {
                const chunkBlob = new Blob(sliceChunks, { type: recorder.mimeType || 'audio/webm' });
                const seq = chunkSeqRef.current;
                chunkSeqRef.current += 1;
                // Asynchronously send to backend in background; mic never blocks
                sendSliceAsync(chunkBlob, seq);
            }
        };

        recorder.start();

        // After 15 seconds, start the NEXT slice immediately before stopping this one (zero audio gap)
        sliceTimeoutRef.current = setTimeout(() => {
            if (recStateRef.current === 'recording') {
                // 1. Immediately launch next slice to record subsequent seconds uninterrupted
                recordNextSlice();
            }
            // 2. Stop this recorder to finalize and dispatch its 15s slice
            if (recorder.state === 'recording') {
                recorder.stop();
            }
        }, 15000);
    }, [sendSliceAsync]);

    // Action 1: startRecording
    const startRecording = async () => {
        try {
            if (!consentTimestamp) {
                setConsentTimestamp(new Date());
            }

            // Ensure active session exists
            let activeSess = sessionIdRef.current || (typeof window !== 'undefined' ? localStorage.getItem('msf_session_id') : '');
            const currentAppId = applicationId || (typeof window !== 'undefined' ? localStorage.getItem('msf_application_id') : '') || 'APP-2026-9823';

            if (!activeSess && currentAppId) {
                try {
                    const existing = await pdSessionsApi.getActiveForApplication(currentAppId);
                    if (existing?.id) {
                        activeSess = existing.id;
                        setSessionId(existing.id);
                        sessionIdRef.current = existing.id;
                    } else {
                        const newSess = await pdSessionsApi.start(currentAppId, officer?.id, true);
                        if (newSess?.id) {
                            activeSess = newSess.id;
                            setSessionId(newSess.id);
                            sessionIdRef.current = newSess.id;
                        }
                    }
                    if (activeSess && typeof window !== 'undefined') {
                        localStorage.setItem('msf_session_id', activeSess);
                    }
                } catch (sErr) {
                    console.warn('Could not auto-start PD session:', sErr);
                }
            }

            const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
            streamRef.current = stream;

            setRecState('recording');
            recStateRef.current = 'recording';

            // Start second timer
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = setInterval(() => {
                setRecordingTime(prev => prev + 1);
            }, 1000);

            // Begin first audio slice
            recordNextSlice();
        } catch (err: any) {
            console.error('Failed to start recording:', err);
            setRecState('idle');
            recStateRef.current = 'idle';
            alert('Microphone access denied or audio device unavailable: ' + (err?.message || err));
        }
    };

    // Action 2: pauseRecording
    const pauseRecording = () => {
        setRecState('paused');
        recStateRef.current = 'paused';
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        if (sliceTimeoutRef.current) clearTimeout(sliceTimeoutRef.current);
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
        }
    };

    // Action 3: resumeRecording
    const resumeRecording = () => {
        if (!streamRef.current) {
            startRecording();
            return;
        }
        setRecState('recording');
        recStateRef.current = 'recording';
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = setInterval(() => {
            setRecordingTime(prev => prev + 1);
        }, 1000);
        recordNextSlice();
    };

    // Action 4: stopRecording
    const stopRecording = () => {
        setRecState('idle');
        recStateRef.current = 'idle';

        if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = null;
        }
        if (sliceTimeoutRef.current) {
            clearTimeout(sliceTimeoutRef.current);
            sliceTimeoutRef.current = null;
        }

        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
        }

        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }

        // Upload master recording if any blobs exist
        const activeSess = sessionIdRef.current || (typeof window !== 'undefined' ? localStorage.getItem('msf_session_id') : '');
        if (recordedBlobsRef.current.length > 0 && activeSess) {
            const masterBlob = new Blob(recordedBlobsRef.current, { type: 'audio/webm' });
            pdSessionsApi.uploadAudio(activeSess, masterBlob).catch(err => {
                console.warn('Could not upload master session recording:', err);
            });
        }
    };

    // Action 5: completePredefinedQuestionnaire
    const completePredefinedQuestionnaire = async () => {
        setQuestionnaireCompleted(true);
        await refreshLiveState();
    };

    const contextValue: CaseContextType = {
        caseId,
        setCaseId,
        applicationId,
        setApplicationId,
        sessionId,
        setSessionId,
        officer,
        setOfficer,
        recState,
        setRecState,
        recordingTime,
        questionnaireCompleted,
        setQuestionnaireCompleted,
        completedChunks,
        setCompletedChunks,
        isStreamingChunk,
        startRecording,
        pauseRecording,
        resumeRecording,
        stopRecording,
        completePredefinedQuestionnaire,
        loadApplicationData,
        refreshLiveState,
        liveState,
        setLiveState,
        navigate: (route: string) => router.push(route),
        currentRoute: pathname,
        profileData, setProfileData,
        questions, setQuestions,
        inconsistencies, setInconsistencies,
        observations, setObservations,
        photos, setPhotos,
        generalRemarks, setGeneralRemarks,
        consentTimestamp, setConsentTimestamp,
        pdSession, setPdSession,
        occupations, selectedOccupationCode, setSelectedOccupationCode
    };

    return <CaseContext.Provider value={contextValue}>{children}</CaseContext.Provider>;
}
