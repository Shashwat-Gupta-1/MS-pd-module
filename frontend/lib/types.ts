export type FieldType = 'text' | 'select' | 'date' | 'number';
export type StatusLevel = 'critical' | 'warning' | 'default' | 'success';
export type QuestionStatus = 'pending' | 'asked' | 'differently' | 'skipped';

export interface Field {
    value: string;
    required: boolean;
    label: string;
    type: FieldType;
    options?: string[];
}

export interface ProfileSection {
    title: string;
    icon: string;
    isTags?: boolean;
    tags?: { name: string; status: 'done' | 'missing' }[];
    fields?: Record<string, Field>;
}

export interface ProfileData {
    [key: string]: ProfileSection;
}

export type ProfileField = Field;

export interface Question {
    id: string;
    text: string;
    reason: string;
    tag: string;
    status: QuestionStatus;
    answer?: string;
    isNumeric: boolean;
    fieldName?: string;
    inferredValue?: any;
    inferredByAi?: boolean;
    inferredStatus?: string;
    confidenceNote?: string;
    isReconfirmed?: boolean;
    skipReason?: string | null;
    lowConfidence?: boolean;
}

export interface Inconsistency {
    id: string;
    field: string;
    val1: string;
    val2: string;
    severity: StatusLevel;
    status: 'open' | 'resolved';
    note: string;
}

export interface Observation {
    id: number;
    topic: string;
    stated: string;
    observed: string;
    discrepancy: 'None' | 'Minor' | 'Major';
}

export interface VisionItem {
    name: string;
    count: number;
    condition: 'new' | 'good' | 'fair' | 'poor' | string;
    unit_value_min_inr: number;
    unit_value_max_inr: number;
    total_value_min_inr: number;
    total_value_max_inr: number;
}

export interface PhotoExtractionData {
    category_matches_photo?: boolean;
    category_mismatch_reason?: string | null;
    premises_type?: string;
    stock_level?: string;
    employee_count_visible?: number;
    customer_activity_visible?: string;
    overall_condition?: string;
    items?: VisionItem[];
    estimated_total_value_min?: number;
    estimated_total_value_max?: number;
    summary?: string;
}

export interface Photo {
    id: string;
    category: string;
    status: 'done' | 'missing';
    url?: string;
    timestamp?: string;
    gps?: string;
    gps_status?: string;
    distance_to_site_m?: number;
    is_live_capture?: boolean;
    is_duplicate?: boolean;
    flags?: string[];
    extraction?: PhotoExtractionData;
}

export interface CaseDetails {
    id: string;
    borrowerName: string;
    product: string;
    officerName: string;
    amount: number;
    tenure: number; // months
}

export interface TranscriptSegmentData {
    seq: number;
    speaker: 'officer' | 'borrower' | 'unknown';
    text: string;
    start_time: number;
    end_time: number;
    confidence: number;
    min_word_conf?: number | null;
    low_confidence: boolean;
}

export interface PDSessionData {
    session_id?: string;
    status?: string;
    duration_sec?: number;
    language?: string;
    consent_captured?: boolean;
    total_segments?: number;
    transcript_raw?: string;
    segments?: TranscriptSegmentData[];
}

export interface AggregatedAsset {
    name: string;
    total_count: number;
    condition: string;
    unit_value_min_inr: number;
    unit_value_max_inr: number;
    total_value_min_inr: number;
    total_value_max_inr: number;
    source_photo_count: number;
}

export interface ApplicationGroundPDSummary {
    application_id: string;
    total_photos: number;
    completion_gate: {
        is_complete: boolean;
        missing_mandatory_categories: string[];
        total_mandatory_required: number;
        total_mandatory_uploaded: number;
    };
    total_asset_value_min_inr: number;
    total_asset_value_max_inr: number;
    audit_flags: string[];
    aggregated_assets: AggregatedAsset[];
    photos: Photo[];
}

export interface PhotoCategoryConfigItem {
    id?: string;
    category_code: string;
    label: string;
    min_photos: number;
    is_mandatory: boolean;
    prompt_hints?: string;
    valuation_guide?: string;
}

export interface OccupationConfigItem {
    id: string;
    code: string;
    name: string;
    description?: string;
    categories: PhotoCategoryConfigItem[];
}

