'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Card, Badge } from '../../../components/ui/primitives';
import { Icons } from '../../../components/ui/Icons';
import { useCaseContext } from '../../../lib/CaseContext';
import { applicantsApi, applicationsApi, questionnaireApi } from '../../../lib/api';
import type { ProfileField } from '../../../lib/types';

export default function NewCaseProfile() {
    const { profileData, setProfileData, navigate, setApplicationId, setSessionId, loadApplicationData } = useCaseContext();
    const [expandedSection, setExpandedSection] = useState<string>('business');
    const [categoriesConfig, setCategoriesConfig] = useState<any[]>([]);
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // 1. Fetch dynamic categories from backend API on mount
    useEffect(() => {
        let mounted = true;
        async function fetchDynamicCategories() {
            try {
                const res = await questionnaireApi.getCategories();
                if (mounted && res?.employment_types?.length) {
                    setCategoriesConfig(res.employment_types);
                    setProfileData(prev => {
                        const bus = prev.business;
                        if (!bus?.fields) return prev;
                        const empVal = (bus.fields.employmentType?.value || '').toLowerCase();
                        const isSalaried = empVal.startsWith('salari') || empVal.includes('salari');
                        const targetType = res.employment_types.find(t =>
                            isSalaried ? t.id === 'salaried' : t.id === 'self_employed'
                        );
                        if (!targetType) return prev;

                        const fieldKey = targetType.sub_category_field;
                        const currField = bus.fields[fieldKey];
                        if (currField) {
                            return {
                                ...prev,
                                business: {
                                    ...bus,
                                    fields: {
                                        ...bus.fields,
                                        [fieldKey]: {
                                            ...currField,
                                            label: targetType.sub_category_label,
                                            options: targetType.categories.map((c: any) => c.label)
                                        }
                                    }
                                }
                            };
                        }
                        return prev;
                    });
                }
            } catch (err) {
                console.warn('Could not load dynamic questionnaire categories:', err);
            }
        }
        fetchDynamicCategories();
        return () => { mounted = false; };
    }, [setProfileData]);

    const stats = useMemo(() => {
        let total = 0, filled = 0;
        Object.values(profileData || {}).forEach(section => {
            if (!section || !section.fields) return;
            Object.values(section.fields).forEach(f => {
                if (f && typeof f === 'object' && f.required) {
                    total++;
                    if (f.value !== undefined && f.value !== null && String(f.value).trim() !== '') filled++;
                }
            });
        });
        return { total, filled, pct: Math.round((filled / total) * 100) || 0 };
    }, [profileData]);

    // 2. Dynamic field handler with Employment Type morphing
    const handleFieldChange = (sec: string, field: string, val: string) => {
        if (sec === 'business' && (field === 'employmentType' || field === 'empType')) {
            const valLower = val.toLowerCase();
            const isSalaried = valLower.startsWith('salari') || valLower.includes('salari');
            const empOptions = ['Self-employed', 'Salaried', 'Daily Wage'];

            const salariedOptions = categoriesConfig.find(t => t.id === 'salaried')?.categories?.map((c: any) => c.label) || [
                'Government / PSU', 'Private Company / Corporate'
            ];
            const selfEmployedOptions = categoriesConfig.find(t => t.id === 'self_employed')?.categories?.map((c: any) => c.label) || [
                'Retail / Trading', 'Manufacturing / Job-Work', 'Services / Repairs'
            ];

            setProfileData(prev => {
                const prevBus = prev.business?.fields || {};
                const newFields: Record<string, ProfileField> = isSalaried ? {
                    employmentType: {
                        label: 'Employment Type',
                        value: val,
                        required: true,
                        type: 'select',
                        options: empOptions
                    },
                    employerType: {
                        label: 'Employer Type',
                        value: prevBus.employerType?.value || '',
                        required: true,
                        type: 'select',
                        options: salariedOptions
                    },
                    employerName: {
                        label: 'Employer / Company Name',
                        value: prevBus.employerName?.value || '',
                        required: true,
                        type: 'text'
                    },
                    operatingYears: {
                        label: 'Years with Current Employer',
                        value: prevBus.operatingYears?.value || prevBus.yearsInBiz?.value || '',
                        required: true,
                        type: 'number'
                    },
                    monthlyTurnover: {
                        label: 'Monthly In-Hand Net Salary (₹)',
                        value: prevBus.monthlyTurnover?.value || '',
                        required: true,
                        type: 'number'
                    },
                    premisesStatus: {
                        label: 'Salary Payment Mode',
                        value: prevBus.premisesStatus?.value || '',
                        required: true,
                        type: 'select',
                        options: ['Bank Transfer', 'Cash']
                    },
                    employeeCount: {
                        label: 'Designation / Job Role',
                        value: prevBus.employeeCount?.value || '',
                        required: true,
                        type: 'text'
                    },
                } : {
                    employmentType: {
                        label: 'Employment Type',
                        value: val,
                        required: true,
                        type: 'select',
                        options: empOptions
                    },
                    businessCategory: {
                        label: 'Business Category',
                        value: prevBus.businessCategory?.value || prevBus.category?.value || '',
                        required: true,
                        type: 'select',
                        options: selfEmployedOptions
                    },
                    businessName: {
                        label: 'Business Name',
                        value: prevBus.businessName?.value || '',
                        required: true,
                        type: 'text'
                    },
                    operatingYears: {
                        label: 'Years in Business',
                        value: prevBus.operatingYears?.value || prevBus.yearsInBiz?.value || '',
                        required: true,
                        type: 'number'
                    },
                    monthlyTurnover: {
                        label: 'Estimated Monthly Turnover (₹)',
                        value: prevBus.monthlyTurnover?.value || '',
                        required: true,
                        type: 'number'
                    },
                    premisesStatus: {
                        label: 'Premises Ownership',
                        value: prevBus.premisesStatus?.value || prevBus.premises?.value || '',
                        required: true,
                        type: 'select',
                        options: ['Owned', 'Rented', 'Leased', 'Parental']
                    },
                    employeeCount: {
                        label: 'Number of Workers',
                        value: prevBus.employeeCount?.value || '',
                        required: true,
                        type: 'number'
                    },
                };

                return {
                    ...prev,
                    business: {
                        ...prev.business,
                        title: isSalaried ? 'Employment Information' : 'Business Information',
                        fields: newFields
                    }
                };
            });
            return;
        }

        setProfileData(prev => ({
            ...prev,
            [sec]: {
                ...prev[sec],
                fields: {
                    ...prev[sec].fields,
                    [field]: { ...prev[sec].fields![field], value: val }
                }
            }
        }));
    };

    const handleStartPD = async () => {
        setSubmitting(true);
        setErrorMessage(null);

        try {
            // Extract fields from profileData
            const borrowerFields = profileData.borrower?.fields || {};
            const businessFields = profileData.business?.fields || {};
            const loanFields = profileData.loan?.fields || {};

            const name = (borrowerFields.fullName?.value || borrowerFields.name?.value || '').trim();
            if(!/^[a-zA-Z\s.]{2,100}$/.test(name)){
                setErrorMessage('Invalid name. Please enter 2–100 alphabetic characters.');
                setSubmitting(false);
                return;
            }

            const phone = (borrowerFields.phone?.value || '').replace(/[\s-]/g, '').trim();
            if (!/^[6-9]\d{9}$/.test(phone)){
                setErrorMessage('Invalid mobile number. Enter a valid 10-digit Indian mobile number.');
                setSubmitting(false);
                return;
            }

            const pan = (borrowerFields.pan?.value || '').trim().toUpperCase();
            const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
            if(!panRegex.test(pan)){
                setErrorMessage("Invalid PAN Format. Expected 10 characters (e.g. ABCDE1234F)");
                setSubmitting(false);
                
                return;
            }

            const aadhaar = (borrowerFields.aadhaar?.value || '').replace(/[\s-]/g, '').trim();
            if (aadhaar && !/^\d{12}$/.test(aadhaar)) {
                setErrorMessage('Invalid Aadhaar number. Expected exactly 12 digits.');
                setSubmitting(false); 
                return;
            }
            const email = (borrowerFields.email?.value || '').trim();
            const emailRegex = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,6}$/;
            if(email && !emailRegex.test(email)){
                setErrorMessage('Invalid email format. Please enter a valid email (e.g., ram@gmail.com).');
                setSubmitting(false);
                return;
            }
                
            

            // Resolve Stage 2 Employment Type
            const rawEmpType = (businessFields.employmentType?.value || businessFields.type?.value || 'Self-Employed').toLowerCase();
            const isSalaried = rawEmpType.startsWith('salari') || rawEmpType.includes('salari');
            const employmentType: 'self_employed' | 'salaried' = isSalaried ? 'salaried' : 'self_employed';

            // Resolve Stage 3 Category Mapping
            let businessCategory = 'retail';
            let employerType: string | undefined = undefined;

            if (isSalaried) {
                const rawSub = (businessFields.employerType?.value || businessFields.businessCategory?.value || '').toLowerCase();
                if (rawSub.includes('gov') || rawSub.includes('psu')) {
                    businessCategory = 'salaried_govt';
                    employerType = 'salaried_govt';
                } else {
                    businessCategory = 'salaried_private';
                    employerType = 'salaried_private';
                }
            } else {
                const rawSub = (businessFields.businessCategory?.value || '').toLowerCase();
                if (rawSub.includes('manuf')) {
                    businessCategory = 'manufacturing';
                } else if (rawSub.includes('serv')) {
                    businessCategory = 'services';
                } else {
                    businessCategory = 'retail';
                }
            }

            const requestedAmount = parseFloat(loanFields.requestedAmount?.value || loanFields.amount?.value) || 500000;
            const tenure = parseInt(loanFields.desiredTenure?.value || loanFields.tenure?.value) || 24;

            // 1. Create applicant in FastAPI
            const applicantRes = await applicantsApi.create({
                name,
                phone,
                pan,
                aadhaar_number: aadhaar,
                employment_type: employmentType,
                business_category: businessCategory,
                employer_type: employerType,
            });

            // 2. Create application in FastAPI
            const appRes = await applicationsApi.create({
                applicant_id: applicantRes.id,
                product_type: loanFields.product?.value || 'secured_business_loan',
                requested_amount: requestedAmount,
                tenure,
                rate: 16.5,
            });

            // 3. Load application questions and state
            const targetAppId = appRes.id;
            setSessionId(null);
            setApplicationId(targetAppId);
            await loadApplicationData(targetAppId);

            // 4. Navigate to live questionnaire
            navigate(`/officer/cases/${targetAppId}/questionnaire`);
        } catch (err: any) {
            console.error('API submission failed:', err);
            const errDetail = err?.response?.data?.detail || err?.message || 'Failed to create applicant or application. Please check fields and try again.';
            setErrorMessage(errDetail);
        } finally {
            setSubmitting(false);
        }
    };

    const getFieldError = (fKey: string, value: any): string | null => {
        const val = String(value || '').trim();
        if (!val) return null;

        if ((fKey === 'fullName' || fKey === 'name') && !/^[a-zA-Z\s.]{2,100}$/.test(val)) {
            return 'Name must be 2–100 letters only';
        }

        if (fKey === 'phone' && !/^[6-9]\d{9}$/.test(val.replace(/[\s-]/g, ''))) {
            return 'Enter a valid 10-digit Indian mobile number';
        }
        if (fKey === 'aadhaar' && !/^\d{12}$/.test(val.replace(/[\s-]/g, ''))) {
            return 'Aadhaar must be exactly 12 digits';
        }

        if (fKey === 'pan' && !/^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(val)) {
            return 'Invalid PAN format (e.g., ABCDE1234F)';
        }
        if (fKey === 'email' && !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,6}$/.test(val)) {
            return 'Invalid email format (e.g., ram@gmail.com)';
        }
        return null;
    };

    return (
        <div className="max-w-3xl mx-auto animate-fadeIn pb-20">
            <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-800 mb-2">Applicant Profile Intake</h2>
                <p className="text-slate-600">Review CRM details and register case in backend database before starting PD discussion.</p>

                {errorMessage && (
                    <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                        <Icons.AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                        <span>{errorMessage}</span>
                    </div>
                )}

                <Card className="mt-6 p-4">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-semibold text-slate-700">Profile Completeness</span>
                        <span className="text-sm font-bold text-teal-700">{stats.pct}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5">
                        <div className="bg-teal-600 h-2.5 rounded-full transition-all duration-500" style={{ width: `${stats.pct}%` }}></div>
                    </div>
                    {stats.filled < stats.total && (
                        <p className="text-xs text-amber-700 mt-2 flex items-center gap-1">
                            <Icons.AlertTriangle className="w-4 h-4" /> {stats.total - stats.filled} required fields are missing.
                        </p>
                    )}
                </Card>
            </div>

            <div className="space-y-4 mb-8">
                {Object.entries(profileData)
                    .filter(([_, section]) => section && typeof section === 'object' && 'title' in section && 'fields' in section)
                    .map(([sKey, section]) => {
                        const isExpanded = expandedSection === sKey;
                        const Icon = (section.icon && Icons[section.icon as keyof typeof Icons]) || Icons.FileText;
                    let secTotal = 0, secFilled = 0;

                    Object.values(section.fields || {}).forEach(f => {
                        if (f && typeof f === 'object' && f.required) {
                            secTotal++;
                            if (f.value !== undefined && f.value !== null && String(f.value).trim() !== '') secFilled++;
                        }
                    });
                    const isComplete = secTotal === secFilled;

                    return (
                        <Card key={sKey} className="overflow-hidden">
                            <button onClick={() => setExpandedSection(isExpanded ? '' : sKey)} className="w-full px-5 py-4 flex items-center justify-between bg-white hover:bg-slate-50 transition-colors">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-lg ${isComplete ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                                        <Icon className="w-5 h-5" />
                                    </div>
                                    <div className="text-left">
                                        <h3 className="font-semibold text-slate-800">{section.title}</h3>
                                        <p className="text-xs text-slate-500">{secFilled} of {secTotal} filled</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    {isComplete ? <Icons.CheckCircle className="w-5 h-5 text-emerald-500" /> : <Badge variant="warning">Missing Data</Badge>}
                                    {isExpanded ? <Icons.ChevronUp className="w-5 h-5 text-slate-400" /> : <Icons.ChevronDown className="w-5 h-5 text-slate-400" />}
                                </div>
                            </button>
                            {isExpanded && section.fields && (
                                <div className="p-5 border-t border-slate-100 bg-slate-50 grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {Object.entries(section.fields).map(([fKey, field]) => {
                                        if (!field || typeof field !== 'object') return null;
                                        const fieldError = getFieldError(fKey, field.value);
                                        return (
                                        <div key={fKey} className="flex flex-col">
                                            <label className="text-xs font-semibold text-slate-600 mb-1 flex justify-between">
                                                <span>{field.label || fKey} {field.required && <span className="text-red-500">*</span>}</span>
                                                {field.required && (!field.value || String(field.value).trim() === '') && <span className="text-red-500 font-normal">Missing</span>}
                                            </label>
                                            {field.type === 'select' ? (
                                                <select 
                                                    value={field.value} 
                                                    onChange={(e) => handleFieldChange(sKey, fKey, e.target.value)} 
                                                    className={`px-3 py-2 rounded-lg border text-sm focus:ring-2 focus:ring-teal-500 bg-white ${field.required && !field.value ? 'border-red-300' : 'border-slate-300'}`}
                                                >
                                                    <option value="">Select...</option>
                                                    {field.options?.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                                </select>
                                            ) : (
                                                <>
                                                    <input 
                                                        type={field.type} 
                                                        value={field.value} 
                                                        onChange={(e) => handleFieldChange(sKey, fKey, e.target.value)} 
                                                        className={`px-3 py-2 rounded-lg border text-sm focus:ring-2 focus:ring-teal-500 bg-white ${
                                                            fieldError || (field.required && !field.value) ? 'border-red-400 focus:ring-red-400' : 'border-slate-300'
                                                        }`} 
                                                        placeholder={`Enter ${field.label.toLowerCase()}`} 
                                                    />
                                                    {fieldError && <span className="text-xs text-red-600 mt-1">{fieldError}</span>}
                                                </>
                                            )}
                                        </div>
                                    );
                                })}
                                </div>
                            )}
                        </Card>
                    );
                })}
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-200">
                <button 
                    onClick={handleStartPD} 
                    disabled={submitting}
                    className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-3 rounded-xl font-semibold shadow-sm transition-colors flex items-center gap-2 disabled:opacity-70"
                >
                    {submitting ? (
                        <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            <span>Registering Case...</span>
                        </>
                    ) : (
                        <>
                            <span>Register Case &amp; Start PD Recording</span>
                            <Icons.ArrowRight className="w-4 h-4" />
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
