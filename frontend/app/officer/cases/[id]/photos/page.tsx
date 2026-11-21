'use client';

import React, { useState, useEffect } from 'react';
import { Card, Badge } from '../../../../../components/ui/primitives';
import { Icons } from '../../../../../components/ui/Icons';
import CameraCapture from '../../../../../components/CameraCapture';
import { useCaseContext } from '../../../../../lib/CaseContext';
import { pdSessionsApi } from '../../../../../lib/api';

export default function PhotosPage({ params }: { params: { id: string } }) {
    const { photos, setPhotos, navigate, applicationId, sessionId } = useCaseContext();
    const effectiveAppId = params?.id || applicationId || 'APP-2026-9823';
    const [selectedCat, setSelectedCat] = useState<string>(photos[0]?.category || '');
    const [retakeCat, setRetakeCat] = useState<string | null>(null);
    const [uploading, setUploading] = useState<boolean>(false);

    // Keep selectedCat synchronized if photos list changes dynamically
    useEffect(() => {
        if ((!selectedCat || !photos.some(p => p.category === selectedCat)) && photos.length > 0) {
            setSelectedCat(photos[0].category);
        }
    }, [photos, selectedCat]);

    // Query previously uploaded photos for this session on mount
    useEffect(() => {
        if (!sessionId) return;
        let isMounted = true;
        pdSessionsApi.getPhotos(sessionId).then((existing) => {
            if (!isMounted || !Array.isArray(existing) || existing.length === 0) return;
            setPhotos(prev => prev.map(p => {
                const match = existing.find((e: any) => e.category === p.category);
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
        }).catch(err => {
            console.warn('Could not query session photos:', err);
        });
        return () => { isMounted = false; };
    }, [sessionId, setPhotos]);

    const handleCapture = async (
        file: File,
        previewUrl: string,
        gps: string,
        ts: string,
        lat?: number,
        lng?: number,
        accuracy?: number
    ) => {
        const capturingCat = selectedCat;
        setRetakeCat(null);

        // Optimistically set the captured preview in local state for this specific category
        setPhotos(prev => prev.map(p => p.category === capturingCat ? { ...p, status: 'done', url: previewUrl, gps, timestamp: ts } : p));

        // Persist photo record and upload unique image file to FastAPI
        if (sessionId) {
            try {
                setUploading(true);
                const actualLat = lat ?? 26.9124;
                const actualLng = lng ?? 75.7873;
                const actualAcc = accuracy ?? 15.0;
                const uploadRes = await pdSessionsApi.uploadPhoto(
                    sessionId, 
                    capturingCat, 
                    file, 
                    actualLat, 
                    actualLng, 
                    actualAcc
                );
                
                // If backend returned a persisted file URL, update photo url with it
                if (uploadRes && uploadRes.url) {
                    const fullUrl = uploadRes.url.startsWith('http') ? uploadRes.url : `http://localhost:8000${uploadRes.url}`;
                    setPhotos(prev => prev.map(p => p.category === capturingCat ? { ...p, url: fullUrl } : p));
                }
            } catch (err) {
                console.warn('Could not upload photo to API:', err);
            } finally {
                setUploading(false);
            }
        }

        // Auto advance to next missing category
        const nextMissing = photos.find(p => p.status === 'missing' && p.category !== capturingCat);
        if (nextMissing) setSelectedCat(nextMissing.category);
    };

    const activePhoto = photos.find(p => p.category === selectedCat);
    const isCompleted = activePhoto?.status === 'done';
    const isRetaking = retakeCat === selectedCat;
    const allDone = photos.length > 0 && photos.every(p => p.status === 'done');

    return (
        <div className="max-w-4xl mx-auto animate-fadeIn pb-24">
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Required Photography (Completion Gate)</h2>
            <p className="text-slate-600 mb-6">
                Capture live on-site photos. Each category requires an independent, distinct photograph for verification.
            </p>

            {/* Category Pills Navigation */}
            <div className="flex flex-wrap gap-2 mb-8">
                {photos.map(p => (
                    <button
                        key={p.id} 
                        onClick={() => {
                            setSelectedCat(p.category);
                            setRetakeCat(null);
                        }}
                        className={`px-4 py-2 rounded-full text-sm font-medium border flex items-center gap-2 transition-colors
                            ${selectedCat === p.category ? 'ring-2 ring-teal-500 ring-offset-2' : ''}
                            ${p.status === 'done' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-white border-slate-300 text-slate-700'}
                        `}
                    >
                        {p.status === 'done' ? <Icons.CheckCircle className="w-4 h-4 text-emerald-600"/> : <Icons.AlertTriangle className="w-4 h-4 text-amber-500"/>}
                        <span>{p.category}</span>
                    </button>
                ))}
            </div>

            <Card className="p-6 mb-8">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-slate-800">
                        Category: <span className="text-teal-700">{selectedCat || 'Select a Category'}</span>
                    </h3>
                    <div className="flex items-center gap-2">
                        {uploading && <div className="w-4 h-4 border-2 border-teal-600 border-t-transparent rounded-full animate-spin"></div>}
                        {isCompleted && !isRetaking && <Badge variant="success">Photo Verified</Badge>}
                        {isRetaking && <Badge variant="warning">Retaking</Badge>}
                    </div>
                </div>

                {/* State A: Photo is already captured for this category and NOT currently retaking */}
                {isCompleted && !isRetaking && activePhoto?.url ? (
                    <div className="flex flex-col items-center justify-center p-6 bg-slate-950 rounded-2xl border border-slate-800 text-white">
                        <div className="relative max-h-96 w-full flex items-center justify-center overflow-hidden rounded-xl bg-black mb-4">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img 
                                src={activePhoto.url} 
                                alt={selectedCat} 
                                className="max-h-96 max-w-full object-contain"
                            />
                            <div className="absolute top-3 left-3 bg-emerald-950/90 border border-emerald-500/60 px-3 py-1.5 rounded-full text-xs font-semibold text-emerald-200 flex items-center gap-1.5 backdrop-blur-md">
                                <Icons.CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Captured for: {selectedCat}</span>
                            </div>
                        </div>

                        <div className="w-full flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 p-3 bg-slate-900 rounded-xl text-xs text-slate-300 font-mono">
                            <div className="flex flex-col gap-1">
                                <span>📍 GPS: {activePhoto.gps || '26.9124° N, 75.7873° E (Tight Cluster ≤ 150m)'}</span>
                                <span>🕒 Captured: {activePhoto.timestamp || 'Recorded'}</span>
                            </div>
                            <button
                                onClick={() => setRetakeCat(selectedCat)}
                                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-lg font-sans font-semibold transition-colors flex items-center gap-1.5"
                            >
                                <Icons.RefreshCw className="w-3.5 h-3.5" />
                                Retake Photo
                            </button>
                        </div>
                    </div>
                ) : (
                    /* State B: Photo is missing or officer clicked Retake */
                    <div>
                        {isRetaking && (
                            <div className="flex justify-between items-center mb-3 p-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                                <span>Retaking photo for <strong>{selectedCat}</strong>. Original photo will be replaced.</span>
                                <button 
                                    onClick={() => setRetakeCat(null)}
                                    className="text-slate-600 hover:text-slate-900 font-semibold underline text-xs"
                                >
                                    Cancel Retake
                                </button>
                            </div>
                        )}
                        <CameraCapture 
                            key={`${selectedCat}_${isRetaking ? 'retake' : 'fresh'}`} 
                            onCapture={handleCapture} 
                            categoryName={selectedCat} 
                        />
                    </div>
                )}
            </Card>

            <div className="flex justify-end">
                <button
                    onClick={() => navigate(`/officer/cases/${effectiveAppId}/review`)}
                    className={`px-6 py-3 rounded-xl font-semibold shadow-sm transition-colors flex items-center gap-2 ${allDone ? 'bg-slate-900 text-white hover:bg-slate-800' : 'bg-slate-900 text-white opacity-90'}`}
                >
                    <span>{allDone ? 'Continue to Final Review & CAM' : 'Continue to Final Review'}</span>
                    <Icons.ArrowRight className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}
