export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

// Helper to retrieve stored auth token from browser storage
export function getAuthHeader(): Record<string, string> {
    if (typeof window === 'undefined') return {};
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
}

export function getStoredOfficer() {
    if (typeof window === 'undefined') return null;
    try {
        const stored = localStorage.getItem('officer');
        return stored ? JSON.parse(stored) : null;
    } catch {
        return null;
    }
}

export const authApi = {
    async login(phone: string, password: string) {
        const res = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, password }),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || 'Login failed. Please verify credentials.');
        }
        const data = await res.json();
        if (typeof window !== 'undefined' && data.access_token) {
            localStorage.setItem('token', data.access_token);
            localStorage.setItem('officer', JSON.stringify(data));
        }
        return data;
    },

    async register(data: { name: string; phone: string; password: string; branch?: string; role?: string }) {
        const res = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || 'Registration failed');
        }
        return res.json();
    },

    async getOfficers() {
        const res = await fetch(`${API_BASE_URL}/auth/officers`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) {
            throw new Error('Failed to fetch officer directory');
        }
        return res.json();
    },

    logout() {
        if (typeof window !== 'undefined') {
            localStorage.removeItem('token');
            localStorage.removeItem('officer');
        }
    }
};

export const adminApi = {
    async getOfficers() {
        const res = await fetch(`${API_BASE_URL}/admin/officers`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) return authApi.getOfficers();
        return res.json();
    },

    async createOfficer(data: any) {
        const res = await fetch(`${API_BASE_URL}/admin/officers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
            body: JSON.stringify(data),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || 'Failed to create officer');
        }
        return res.json();
    },

    async getLeaderboard() {
        const res = await fetch(`${API_BASE_URL}/admin/leaderboard`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) return [];
        return res.json();
    },

    async getScores() {
        const res = await fetch(`${API_BASE_URL}/admin/scores`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) return null;
        return res.json();
    },

    async getConsistencyFlags() {
        const res = await fetch(`${API_BASE_URL}/admin/flags`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) return { total_flags: 0, severity_distribution: { LOW: 0, MEDIUM: 0, HIGH: 0 } };
        return res.json();
    },

    async getCases() {
        const res = await fetch(`${API_BASE_URL}/admin/cases`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) return { total: 0, funnel: { INTAKE: 0, PD_IN_PROGRESS: 0, PD_COMPLETE: 0 } };
        return res.json();
    }
};

export const applicantsApi = {
    async create(data: any) {
        const res = await fetch(`${API_BASE_URL}/applicants`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
            body: JSON.stringify(data),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || 'Failed to create applicant');
        }
        return res.json();
    },

    async get(id: string) {
        const res = await fetch(`${API_BASE_URL}/applicants/${id}`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) throw new Error('Applicant not found');
        return res.json();
    }
};

export const applicationsApi = {
    async create(data: any) {
        const res = await fetch(`${API_BASE_URL}/applications`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
            body: JSON.stringify(data),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || 'Failed to create application');
        }
        return res.json();
    },

    async get(id: string) {
        const res = await fetch(`${API_BASE_URL}/applications/${id}`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) throw new Error('Application not found');
        return res.json();
    }
};

export const questionnaireApi = {
    async getCategories() {
        const res = await fetch(`${API_BASE_URL}/questionnaire/categories`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) return { employment_types: [] };
        return res.json();
    },

    async getAllTiers() {
        const res = await fetch(`${API_BASE_URL}/questionnaire/tiers`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) return null;
        return res.json();
    },

    async getForCase(applicationId: string) {
        const res = await fetch(`${API_BASE_URL}/questionnaire/${applicationId}`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) return null;
        return res.json();
    },

    async getQuestions(subProfile?: string) {
        const query = subProfile ? `?sub_profile=${encodeURIComponent(subProfile)}` : '';
        const res = await fetch(`${API_BASE_URL}/questionnaire/questions${query}`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) return [];
        return res.json();
    }
};

export const pdSessionsApi = {
    async get(id: string) {
        const res = await fetch(`${API_BASE_URL}/pd-sessions/${id}`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) throw new Error('PD Session not found');
        return res.json();
    },

    async getActiveForApplication(applicationId: string) {
        const res = await fetch(`${API_BASE_URL}/pd-sessions/by-application/${applicationId}/active`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) return null;
        return res.json();
    },

    async start(applicationId: string, officerId?: string, consentCaptured: boolean = true) {
        const res = await fetch(`${API_BASE_URL}/pd-sessions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
            body: JSON.stringify({
                application_id: applicationId,
                officer_id: officerId,
                channel: 'ground',
                consent_captured: consentCaptured,
            }),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || 'Failed to start PD session');
        }
        return res.json();
    },

    async create(data: any) {
        const res = await fetch(`${API_BASE_URL}/pd-sessions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
            body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error('Failed to create PD session');
        return res.json();
    },

    async getLiveState(sessionId: string) {
        const res = await fetch(`${API_BASE_URL}/pd-sessions/${sessionId}/live-state`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) return null;
        return res.json();
    },

    async sendAudioChunk(sessionId: string, payload: any) {
        const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;
        const res = await fetch(`${API_BASE_URL}/pd-sessions/${sessionId}/batch`, {
            method: 'POST',
            headers: isFormData ? getAuthHeader() : { 'Content-Type': 'application/json', ...getAuthHeader() },
            body: isFormData ? payload : JSON.stringify(payload),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || 'Failed to process audio chunk');
        }
        return res.json();
    },

    async uploadAudio(sessionId: string, file: Blob, language?: string) {
        const formData = new FormData();
        formData.append('file', file, 'interview_recording.webm');
        if (language) formData.append('language', language);
        const res = await fetch(`${API_BASE_URL}/pd-sessions/${sessionId}/audio`, {
            method: 'POST',
            headers: getAuthHeader(),
            body: formData,
        });
        if (!res.ok) throw new Error('Failed to upload audio');
        return res.json();
    },

    async getGapQuestions(sessionId: string) {
        const res = await fetch(`${API_BASE_URL}/pd-sessions/${sessionId}/gap-questions`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) return [];
        return res.json();
    },

    async getExtractedFields(sessionId: string) {
        const res = await fetch(`${API_BASE_URL}/pd-sessions/${sessionId}/extracted-fields`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) return [];
        return res.json();
    },

    async reconfirmField(sessionId: string, fieldName: string, confirmedValue?: any, officerConfirmed: boolean = true) {
        const res = await fetch(`${API_BASE_URL}/pd-sessions/${sessionId}/reconfirm`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
            body: JSON.stringify({
                field_name: fieldName,
                confirmed_value: confirmedValue !== undefined ? String(confirmedValue) : undefined,
                officer_confirmed: typeof officerConfirmed === 'boolean' ? officerConfirmed : true,
            }),
        });
        if (!res.ok) throw new Error('Failed to reconfirm field');
        return res.json();
    },

    async getPhotos(sessionId: string) {
        const res = await fetch(`${API_BASE_URL}/pd-sessions/${sessionId}/photos`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) return [];
        return res.json();
    },

    async uploadPhoto(sessionId: string, category: string, file: Blob, lat?: number, lng?: number, accuracy?: number) {
        const formData = new FormData();
        const cleanCat = category.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
        const uniqueFileName = `photo_${cleanCat}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.jpg`;
        formData.append('file', file, uniqueFileName);
        formData.append('category', category);
        if (lat !== undefined) formData.append('lat', String(lat));
        if (lng !== undefined) formData.append('lng', String(lng));
        if (accuracy !== undefined) formData.append('accuracy_radius', String(accuracy));
        const res = await fetch(`${API_BASE_URL}/pd-sessions/${sessionId}/photos`, {
            method: 'POST',
            headers: getAuthHeader(),
            body: formData,
        });
        if (!res.ok) throw new Error('Failed to upload photo');
        return res.json();
    },

    async endSession(sessionId: string) {
        const res = await fetch(`${API_BASE_URL}/pd-sessions/${sessionId}/end`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        });
        if (!res.ok) throw new Error('Failed to end PD session');
        return res.json();
    },

    async submitRemarks(sessionId: string, remarks: string) {
        const res = await fetch(`${API_BASE_URL}/pd-sessions/${sessionId}/remarks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
            body: JSON.stringify({ remarks }),
        });
        if (!res.ok) throw new Error('Failed to save remarks');
        return res.json();
    }
};

export const reportsApi = {
    async getCamData(applicationId: string) {
        const res = await fetch(`${API_BASE_URL}/reports/cam/${applicationId}`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) throw new Error('Failed to load CAM report data');
        return res.json();
    },

    getPdfUrl(applicationId: string) {
        return `${API_BASE_URL}/reports/cam/${applicationId}/pdf`;
    },

    async downloadCamPdf(applicationId: string) {
        const res = await fetch(`${API_BASE_URL}/reports/cam/${applicationId}/pdf`, {
            headers: getAuthHeader(),
        });
        if (!res.ok) throw new Error('Failed to download CAM PDF');
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `CAM_Report_${applicationId}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    }
};
