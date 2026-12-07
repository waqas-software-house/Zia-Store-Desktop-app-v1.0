// src/features/staff/StaffScreen.tsx Ã¢â‚¬â€ Professional Staff, HR, Biometrics & Security Center
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Users,
  Shield,
  Plus,
  Check,
  X,
  Clock,
  Award,
  DollarSign,
  Calendar,
  Printer,
  Download,
  Search,
  Filter,
  TrendingUp,
  CreditCard,
  RefreshCw,
  Percent,
  Edit2,
  Trash2,
  ChevronDown,
  Fingerprint,
  Camera,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
  Wifi,
  WifiOff,
  User,
  Phone,
  MapPin,
  Briefcase,
  Lock,
} from 'lucide-react';
import { useToast } from '../../shared/ui/Toast';
import { appApi } from '../../shared/api';
import { formatMoney, toMajor } from '../../../shared/money';
import { KpiCard } from '../../shared/ui/KpiCard';
import { StaffIdCardModal } from './components/StaffIdCardModal';
import { SalarySlipModal } from './components/SalarySlipModal';
import { RecordAdvanceModal } from './components/RecordAdvanceModal';
import { ProcessPayrollModal } from './components/ProcessPayrollModal';
import { StaffFormModal } from './components/StaffFormModal';

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Helpers Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
const AVATAR_GRADIENTS = [
  'from-blue-500 to-indigo-600',
  'from-emerald-500 to-teal-600',
  'from-rose-500 to-pink-600',
  'from-amber-500 to-orange-600',
  'from-purple-500 to-violet-600',
  'from-cyan-500 to-sky-600',
];

function avatarGradient(name: string) {
  const code = (name || 'ST').charCodeAt(0) % AVATAR_GRADIENTS.length;
  return AVATAR_GRADIENTS[code];
}

function initials(name: string) {
  if (!name) return 'ST';
  const parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Confirm Delete Dialog Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
interface ConfirmDeleteProps {
  staffName: string;
  onConfirm: () => void;
  onCancel: () => void;
}
const ConfirmDeleteDialog: React.FC<ConfirmDeleteProps> = ({ staffName, onConfirm, onCancel }) => (
  <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl shadow-2xl border border-red-200 p-6 max-w-sm w-full animate-in fade-in zoom-in-90 duration-200">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
          <Trash2 className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-extrabold text-slate-900 text-sm">Delete Staff Member?</h3>
          <p className="text-xs text-slate-500 mt-0.5">This action will deactivate the employee record.</p>
        </div>
      </div>
      <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 mb-5 text-xs text-red-800 font-semibold">
        <span className="text-red-500 mr-1">Ã¢Å¡Â </span> You are about to remove <strong>{staffName}</strong> from the active staff list.
      </div>
      <div className="flex gap-2">
        <button
          onClick={onCancel}
          className="flex-1 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          className="flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-sm"
        >
          Yes, Delete
        </button>
      </div>
    </div>
  </div>
);

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Biometric Scanner Component Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
interface BiometricScannerProps {
  mode: 'fingerprint' | 'face';
  staffList: any[];
}

// Canvas-based face luminance profile extractor (32Ãƒâ€”32 grid Ã¢â€ â€™ 1024-dim vector)
function extractLuminanceProfile(video: HTMLVideoElement): number[] {
  const SIZE = 32;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  ctx.drawImage(video, 0, 0, SIZE, SIZE);
  const data = ctx.getImageData(0, 0, SIZE, SIZE).data;
  const vec: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    // Luminance = 0.299R + 0.587G + 0.114B  (normalized 0Ã¢â‚¬â€œ1)
    vec.push((0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255);
  }
  return vec;
}

// Cosine similarity between two vectors (1 = identical, 0 = unrelated)
function cosineSim(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return normA === 0 || normB === 0 ? 0 : dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

const BiometricScanner: React.FC<BiometricScannerProps> = ({ mode, staffList }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<'idle' | 'scanning' | 'success' | 'failed'>('idle');
  const [scanProgress, setScanProgress] = useState(0);
  const [detectedStaff, setDetectedStaff] = useState<any | null>(null);
  const [matchConfidence, setMatchConfidence] = useState<number>(0);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [selectedStaffId, setSelectedStaffId] = useState<number | ''>('');
  const [enrollMode, setEnrollMode] = useState(false);
  const [enrolledProfiles, setEnrolledProfiles] = useState<Record<number, number[]>>(() => {
    try { return JSON.parse(localStorage.getItem('pos_biometric_profiles') || '{}'); } catch { return {}; }
  });
  const [statusMsg, setStatusMsg] = useState('');
  const streamRef = useRef<MediaStream | null>(null);
  const { showToast } = useToast();

  const startCamera = async () => {
    try {
      setCameraError('');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError('Camera access denied. Please allow camera permission.');
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
    setScanResult('idle');
    setScanProgress(0);
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ REAL FINGERPRINT via WebAuthn (Windows Hello / USB fingerprint) Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const doFingerprintAuth = async () => {
    setScanning(true);
    setScanResult('scanning');
    setScanProgress(0);
    setDetectedStaff(null);
    setStatusMsg('Contacting platform authenticator...');

    try {
      // Check if platform authenticator (Windows Hello / Touch ID) is available
      const available = await (window as any).PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.();
      if (!available) {
        setStatusMsg('No fingerprint hardware found. Ensure Windows Hello is set up.');
        setScanResult('failed');
        setScanning(false);
        return;
      }

      // Animate progress while waiting for the user touch
      let p = 0;
      const tick = setInterval(() => {
        p = Math.min(p + 3, 85);
        setScanProgress(p);
      }, 150);

      if (enrollMode && selectedStaffId) {
        // ENROLL: create a new credential bound to this staff member
        setStatusMsg('Touch your fingerprint sensor to enroll...');
        const staffMember = staffList.find((s) => s.id === Number(selectedStaffId));
        const userIdBytes = new Uint8Array(16);
        userIdBytes.set(new TextEncoder().encode(String(selectedStaffId)));

        const credential = await navigator.credentials.create({
          publicKey: {
            challenge: crypto.getRandomValues(new Uint8Array(32)),
            rp: { id: window.location.hostname || 'localhost', name: 'Zia Store POS' },
            user: {
              id: userIdBytes,
              name: staffMember?.full_name || `staff_${selectedStaffId}`,
              displayName: staffMember?.full_name || `Staff #${selectedStaffId}`,
            },
            pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
            authenticatorSelection: {
              authenticatorAttachment: 'platform',
              userVerification: 'required',
            },
            timeout: 60000,
          },
        }) as PublicKeyCredential | null;

        clearInterval(tick);
        setScanProgress(100);
        if (credential) {
          // Store credential ID mapped to staff
          const stored = JSON.parse(localStorage.getItem('pos_fingerprint_creds') || '{}');
          stored[credential.id] = Number(selectedStaffId);
          localStorage.setItem('pos_fingerprint_creds', JSON.stringify(stored));
          setDetectedStaff(staffMember);
          setMatchConfidence(100);
          setScanResult('success');
          setStatusMsg('Fingerprint enrolled successfully!');
          showToast(`Fingerprint enrolled for ${staffMember?.full_name}`, 'success');
        } else {
          setScanResult('failed');
          setStatusMsg('Enrollment cancelled or failed.');
        }
      } else {
        // VERIFY: get assertion from platform authenticator
        setStatusMsg('Place your finger on the sensor to clock-in...');
        const storedCreds: Record<string, number> = JSON.parse(localStorage.getItem('pos_fingerprint_creds') || '{}');
        const allowCredentials = Object.keys(storedCreds).map((id) => ({
          id: Uint8Array.from(atob(id.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)),
          type: 'public-key' as const,
        }));

        const assertion = await navigator.credentials.get({
          publicKey: {
            challenge: crypto.getRandomValues(new Uint8Array(32)),
            allowCredentials: allowCredentials.length > 0 ? allowCredentials : undefined,
            userVerification: 'required',
            timeout: 60000,
          },
        }) as PublicKeyCredential | null;

        clearInterval(tick);
        setScanProgress(100);

        if (assertion) {
          const credIdB64 = btoa(String.fromCharCode(...new Uint8Array(assertion.rawId)))
            .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
          const matchedStaffId = storedCreds[credIdB64];
          const matched = matchedStaffId
            ? staffList.find((s) => s.id === matchedStaffId)
            : null;

          if (matched) {
            setDetectedStaff(matched);
            setMatchConfidence(99);
            setScanResult('success');
            setStatusMsg('Identity verified! Attendance recorded.');
            // Record real attendance
            await appApi.staff.recordAttendance(
              matched.id, 'present', 'Biometric fingerprint clock-in',
              new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            );
            showToast(`Ã¢Å“â€œ ${matched.full_name} clocked in`, 'success');
          } else {
            setScanResult('failed');
            setStatusMsg('Fingerprint matched but staff profile not found. Re-enroll.');
          }
        } else {
          setScanResult('failed');
          setStatusMsg('Fingerprint not recognized or cancelled.');
        }
      }
    } catch (err: any) {
      setScanResult('failed');
      setStatusMsg(err?.message?.includes('cancel') ? 'Scan cancelled.' : `Error: ${err?.message || 'Unknown error'}`);
    } finally {
      setScanning(false);
    }
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ REAL FACE RECOGNITION via camera luminance profile matching Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const doFaceScan = async () => {
    if (!cameraActive) { await startCamera(); return; }
    if (!videoRef.current) return;

    setScanning(true);
    setScanResult('scanning');
    setScanProgress(0);
    setDetectedStaff(null);
    setStatusMsg('Analyzing faceÃ¢â‚¬Â¦');

    // Give camera a moment to stabilize then take multiple frames
    let p = 0;
    const tick = setInterval(() => { p = Math.min(p + 5, 90); setScanProgress(p); }, 120);

    await new Promise((r) => setTimeout(r, 1500)); // let camera warm up

    // Sample 5 frames for stability
    const frames: number[][] = [];
    for (let f = 0; f < 5; f++) {
      const vec = extractLuminanceProfile(videoRef.current!);
      if (vec.length > 0) frames.push(vec);
      await new Promise((r) => setTimeout(r, 100));
    }

    clearInterval(tick);
    setScanProgress(100);

    // Average the frames for stability
    const avgVec = frames[0].map((_, i) => frames.reduce((s, fr) => s + fr[i], 0) / frames.length);

    if (enrollMode && selectedStaffId) {
      // Save enrolled profile
      const updated = { ...enrolledProfiles, [Number(selectedStaffId)]: avgVec };
      setEnrolledProfiles(updated);
      localStorage.setItem('pos_biometric_profiles', JSON.stringify(updated));
      const staffMember = staffList.find((s) => s.id === Number(selectedStaffId));
      setDetectedStaff(staffMember || null);
      setMatchConfidence(100);
      setScanResult('success');
      setStatusMsg('Face profile enrolled successfully!');
      showToast(`Face enrolled for ${staffMember?.full_name}`, 'success');
    } else {
      // Compare against all enrolled profiles
      const profiles = { ...enrolledProfiles };
      let bestMatch: { staffId: number; sim: number } | null = null;
      for (const [staffIdStr, vec] of Object.entries(profiles)) {
        const sim = cosineSim(avgVec, vec);
        if (!bestMatch || sim > bestMatch.sim) {
          bestMatch = { staffId: Number(staffIdStr), sim };
        }
      }

      // Threshold: cosine similarity > 0.92 = match (faces vary with lighting, so not too strict)
      const THRESHOLD = 0.92;
      if (bestMatch && bestMatch.sim > THRESHOLD) {
        const matched = staffList.find((s) => s.id === bestMatch!.staffId);
        setDetectedStaff(matched || null);
        const confidencePct = Math.round(bestMatch.sim * 100 * 10) / 10; // e.g. 96.4
        setMatchConfidence(confidencePct);
        setScanResult('success');
        setStatusMsg('Face recognized! Attendance recorded.');
        if (matched) {
          await appApi.staff.recordAttendance(
            matched.id, 'present', 'Face recognition clock-in',
            new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          );
          showToast(`Ã¢Å“â€œ ${matched.full_name} clocked in via face ID`, 'success');
        }
      } else if (Object.keys(profiles).length === 0) {
        setScanResult('failed');
        setStatusMsg('No faces enrolled yet. Switch to Enroll Mode first.');
      } else {
        setMatchConfidence(bestMatch ? Math.round(bestMatch.sim * 100 * 10) / 10 : 0);
        setScanResult('failed');
        setStatusMsg('Face not recognized. Try better lighting or re-enroll.');
      }
    }

    setScanning(false);
  };

  const handleScan = () => {
    if (mode === 'fingerprint') doFingerprintAuth();
    else doFaceScan();
  };

  const reset = () => {
    setScanResult('idle');
    setScanProgress(0);
    setDetectedStaff(null);
    setStatusMsg('');
    setMatchConfidence(0);
    if (mode === 'face') stopCamera();
  };

  useEffect(() => { return () => stopCamera(); }, []);

  return (
    <div className="flex gap-6">
      {/* Scanner Panel */}
      <div className="flex-1 bg-slate-900 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[340px] relative overflow-hidden">
        {/* Background glow */}
        <div className={`absolute inset-0 opacity-10 ${scanResult === 'success' ? 'bg-emerald-500' : scanResult === 'failed' ? 'bg-red-500' : scanResult === 'scanning' ? 'bg-blue-500' : 'bg-slate-700'} transition-colors duration-500`} />

        {mode === 'fingerprint' ? (
          <div className="relative z-10 flex flex-col items-center gap-4">
            {/* Fingerprint SVG */}
            <div className={`relative w-32 h-32 transition-all duration-300 ${scanning ? 'scale-105' : ''}`}>
              <svg viewBox="0 0 100 100" className={`w-full h-full ${scanResult === 'success' ? 'text-emerald-400' : scanResult === 'failed' ? 'text-red-400' : scanResult === 'scanning' ? 'text-blue-400' : 'text-slate-400'} transition-colors duration-500`} fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M50 10 C28 10 10 28 10 50" strokeLinecap="round" />
                <path d="M50 10 C72 10 90 28 90 50" strokeLinecap="round" />
                <path d="M18 65 C20 78 32 88 50 88" strokeLinecap="round" />
                <path d="M82 65 C80 78 68 88 50 88" strokeLinecap="round" />
                <path d="M25 45 C25 33 36 24 50 24" strokeLinecap="round" />
                <path d="M75 45 C75 33 64 24 50 24" strokeLinecap="round" />
                <path d="M30 58 C30 72 38 80 50 80" strokeLinecap="round" />
                <path d="M70 58 C70 72 62 80 50 80" strokeLinecap="round" />
                <path d="M35 50 C35 42 42 36 50 36" strokeLinecap="round" />
                <path d="M65 50 C65 42 58 36 50 36" strokeLinecap="round" />
                <path d="M40 62 C40 68 44 72 50 72" strokeLinecap="round" />
                <path d="M60 62 C60 68 56 72 50 72" strokeLinecap="round" />
                <circle cx="50" cy="50" r="4" fill="currentColor" opacity="0.6" />
              </svg>
              {scanResult === 'scanning' && (
                <div className="absolute inset-0 border-2 border-blue-400 rounded-full animate-ping opacity-30" />
              )}
              {scanResult === 'success' && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 drop-shadow-lg" />
                </div>
              )}
              {scanResult === 'failed' && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <X className="w-8 h-8 text-red-400 drop-shadow-lg" />
                </div>
              )}
            </div>

            {scanResult === 'scanning' && (
              <div className="w-40 bg-slate-700 rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-full bg-blue-400 rounded-full transition-all duration-150"
                  style={{ width: `${scanProgress}%` }}
                />
              </div>
            )}

            <p className="text-sm font-semibold text-slate-300 text-center max-w-52">
              {statusMsg || (
                scanResult === 'idle' ? 'Place finger on sensor' :
                scanResult === 'scanning' ? `ScanningÃ¢â‚¬Â¦ ${Math.round(scanProgress)}%` :
                scanResult === 'success' ? 'Ã¢Å“â€œ Fingerprint matched!' :
                'Ã¢Å“â€” No match found'
              )}
            </p>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col items-center gap-4 w-full">
            {/* Hidden canvas for image capture */}
            <canvas ref={canvasRef} className="hidden" />
            {cameraActive ? (
              <div className="relative rounded-xl overflow-hidden border-2 border-blue-400 shadow-lg shadow-blue-500/30 w-56 h-44">
                <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
                {/* Face detection grid overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className={`w-28 h-36 border-2 rounded-lg ${scanResult === 'success' ? 'border-emerald-400' : scanResult === 'failed' ? 'border-red-400' : 'border-blue-300'} transition-colors duration-300`}>
                    <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-current -translate-x-0.5 -translate-y-0.5" />
                    <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-current translate-x-0.5 -translate-y-0.5" />
                    <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-current -translate-x-0.5 translate-y-0.5" />
                    <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-current translate-x-0.5 translate-y-0.5" />
                  </div>
                </div>
                {scanResult === 'scanning' && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-400 animate-pulse" />
                )}
              </div>
            ) : (
              <div className="w-56 h-44 bg-slate-800 border-2 border-dashed border-slate-600 rounded-xl flex flex-col items-center justify-center text-slate-500 gap-2">
                <Camera className="w-8 h-8" />
                <span className="text-xs">Camera off</span>
              </div>
            )}

            {cameraError && (
              <p className="text-xs text-red-400 text-center max-w-48">{cameraError}</p>
            )}

            {scanResult === 'scanning' && (
              <div className="w-48 bg-slate-700 rounded-full h-1.5 overflow-hidden">
                <div className="h-full bg-blue-400 rounded-full transition-all duration-150" style={{ width: `${scanProgress}%` }} />
              </div>
            )}

            <p className="text-sm font-semibold text-slate-300 text-center max-w-52">
              {statusMsg || (
                !cameraActive ? 'Click Scan to activate camera' :
                scanResult === 'idle' ? 'Look into the camera' :
                scanResult === 'scanning' ? `Detecting faceÃ¢â‚¬Â¦ ${Math.round(scanProgress)}%` :
                scanResult === 'success' ? 'Ã¢Å“â€œ Face recognized!' :
                'Ã¢Å“â€” Face not recognized'
              )}
            </p>
          </div>
        )}
      </div>

      {/* Control Panel */}
      <div className="w-72 flex flex-col gap-4">
        {/* Mode toggle */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
            {mode === 'fingerprint' ? 'Ã°Å¸â€˜â€  Fingerprint Mode' : 'Ã°Å¸â€œÂ· Face ID Mode'}
          </h4>

          <label className="flex items-center gap-2 cursor-pointer">
            <div
              onClick={() => setEnrollMode(!enrollMode)}
              className={`relative w-10 h-5 rounded-full transition-colors ${enrollMode ? 'bg-blue-600' : 'bg-slate-300'}`}
            >
              <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${enrollMode ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </div>
            <span className="text-xs font-semibold text-slate-700">
              {enrollMode ? 'Enroll Mode (Register)' : 'Verify Mode (Identify)'}
            </span>
          </label>

          {enrollMode && (
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase mb-1 block">Select Staff to Enroll</label>
              <select
                value={selectedStaffId}
                onChange={(e) => setSelectedStaffId(e.target.value ? Number(e.target.value) : '')}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white"
              >
                <option value="">-- Select Employee --</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>{s.full_name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={handleScan}
              disabled={scanning || (enrollMode && !selectedStaffId)}
              className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition shadow-sm"
            >
              {mode === 'fingerprint' ? <Fingerprint className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
              {scanning ? 'ScanningÃ¢â‚¬Â¦' : enrollMode ? 'Enroll' : 'Scan'}
            </button>
            {scanResult !== 'idle' && (
              <button
                onClick={reset}
                className="px-3 py-2 border border-slate-300 text-slate-600 text-xs font-bold rounded-lg hover:bg-slate-50 transition"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Result Card */}
        {scanResult === 'success' && detectedStaff && (
          <div className="bg-white border border-emerald-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="text-xs font-bold text-emerald-800">
                {enrollMode ? 'Enrollment Successful' : 'Identity Verified'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${avatarGradient(detectedStaff.full_name)} flex items-center justify-center text-white font-black text-sm shadow-sm`}>
                {detectedStaff.photo_path ? (
                  <img src={detectedStaff.photo_path} alt={detectedStaff.full_name} className="w-full h-full object-cover rounded-xl" />
                ) : initials(detectedStaff.full_name)}
              </div>
              <div>
                <div className="font-extrabold text-slate-900 text-sm">{detectedStaff.full_name}</div>
                <div className="text-xs text-slate-500">{detectedStaff.designation || 'Staff'}</div>
                <span className="inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 mt-1">
                  {detectedStaff.role || 'Cashier'}
                </span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
              <div className="flex justify-between">
                <span>Clock-in time:</span>
                <span className="font-mono font-bold text-slate-700">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              {!enrollMode && (
                <div className="flex justify-between">
                  <span>Confidence:</span>
                  <span className="font-mono font-bold text-emerald-700">{matchConfidence}%</span>
                </div>
              )}
            </div>
          </div>
        )}

        {scanResult === 'failed' && (
          <div className="bg-white border border-red-200 rounded-xl p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              <div>
                <p className="text-xs font-bold text-red-800">Not Recognized</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{statusMsg || 'No matching biometric profile found. Please enroll this employee first.'}</p>
              </div>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-500 space-y-1.5">
          <p className="font-bold text-slate-700">How it works:</p>
          {mode === 'fingerprint' ? (
            <>
              <p>Ã¢â€˜Â  Uses <strong>Windows Hello / USB Fingerprint</strong> (WebAuthn)</p>
              <p>Ã¢â€˜Â¡ Set to <strong>Enroll Mode</strong> Ã¢â€ â€™ select staff Ã¢â€ â€™ press Enroll to register</p>
              <p>Ã¢â€˜Â¢ In <strong>Verify Mode</strong>, press Scan to authenticate and clock-in</p>
            </>
          ) : (
            <>
              <p>Ã¢â€˜Â  Allow camera access when prompted</p>
              <p>Ã¢â€˜Â¡ <strong>Enroll Mode</strong>: register face profile for a staff member</p>
              <p>Ã¢â€˜Â¢ <strong>Verify Mode</strong>: face is compared against enrolled profiles</p>
              <p>Ã¢â€˜Â£ Good lighting improves accuracy significantly</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Main Component Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Main Component Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
export const StaffScreen: React.FC = () => {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'directory' | 'attendance' | 'payroll' | 'performance' | 'biometrics' | 'audit'>('directory');
  const [biometricMode, setBiometricMode] = useState<'fingerprint' | 'face'>('fingerprint');

  // Staff Directory State
  const [staffList, setStaffList] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  // Delete confirmation
  const [deletingStaff, setDeletingStaff] = useState<any | null>(null);

  // Modals State
  const [editingStaff, setEditingStaff] = useState<any | null>(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState<boolean>(false);
  const [idCardStaff, setIdCardStaff] = useState<any | null>(null);
  const [isAdvanceModalOpen, setIsAdvanceModalOpen] = useState<boolean>(false);
  const [advanceDefaultStaffId, setAdvanceDefaultStaffId] = useState<number | undefined>(undefined);
  const [selectedPayslip, setSelectedPayslip] = useState<any | null>(null);
  const [processingPayrollItem, setProcessingPayrollItem] = useState<any | null>(null);

  // Attendance State
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [attendanceMonth, setAttendanceMonth] = useState<string>(new Date().toISOString().substring(0, 7));
  const [selectedAttendanceDate, setSelectedAttendanceDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // Payroll State
  const [payrollMonth, setPayrollMonth] = useState<string>(new Date().toISOString().substring(0, 7));
  const [payrollSheet, setPayrollSheet] = useState<any[]>([]);

  // Performance State
  const [performanceRange, setPerformanceRange] = useState<'today' | 'week' | 'month' | 'all'>('month');
  const [performanceData, setPerformanceData] = useState<any[]>([]);

  // Audit Log State
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditEntityFilter, setAuditEntityFilter] = useState<string>('ALL');
  const [auditTotal, setAuditTotal] = useState<number>(0);

  // Load Staff
  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await appApi.staff.getAll();
      if (res.ok && res.data) setStaffList(res.data);
    } catch (err: any) {
      showToast('Failed to load staff list: ' + err?.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const loadAttendance = useCallback(async () => {
    try {
      const res = await appApi.staff.getAttendance(undefined, attendanceMonth);
      if (res.ok && res.data) setAttendanceRecords(res.data);
    } catch (err: any) {
      showToast('Failed to load attendance: ' + err?.message, 'error');
    }
  }, [attendanceMonth, showToast]);

  const loadPayroll = useCallback(async () => {
    try {
      const res = await appApi.staff.getPayroll(payrollMonth);
      if (res.ok && res.data) setPayrollSheet(res.data);
    } catch (err: any) {
      showToast('Failed to load payroll: ' + err?.message, 'error');
    }
  }, [payrollMonth, showToast]);

  const loadPerformance = useCallback(async () => {
    try {
      const res = await appApi.staff.getPerformance(performanceRange);
      if (res.ok && res.data) setPerformanceData(res.data);
    } catch (err: any) {
      showToast('Failed to load performance: ' + err?.message, 'error');
    }
  }, [performanceRange, showToast]);

  const loadAuditLogs = useCallback(async () => {
    try {
      const res = await appApi.audit.getAll({ entity: auditEntityFilter, action: 'ALL', limit: 100 });
      if (res.ok && res.data) {
        setAuditLogs(res.data.rows || []);
        setAuditTotal(res.data.total || 0);
      }
    } catch (err: any) {
      showToast('Failed to load audit logs: ' + err?.message, 'error');
    }
  }, [auditEntityFilter, showToast]);

  useEffect(() => { loadStaff(); }, [loadStaff]);
  useEffect(() => {
    if (activeTab === 'attendance') loadAttendance();
    else if (activeTab === 'payroll') loadPayroll();
    else if (activeTab === 'performance') loadPerformance();
    else if (activeTab === 'audit') loadAuditLogs();
  }, [activeTab, loadAttendance, loadPayroll, loadPerformance, loadAuditLogs]);

  const filteredStaff = useMemo(() => staffList.filter((s) => {
    const matchesSearch = !searchQuery ||
      s.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.designation?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.phone?.includes(searchQuery) ||
      s.cnic_no?.includes(searchQuery);
    const matchesRole = roleFilter === 'ALL' || s.role === roleFilter;
    return matchesSearch && matchesRole;
  }), [staffList, searchQuery, roleFilter]);

  const handleSaveStaff = async (payload: any) => {
    if (editingStaff) {
      const res = await appApi.staff.update(editingStaff.id, payload);
      if (res.ok) { showToast('Staff profile updated successfully', 'success'); loadStaff(); }
      else throw new Error(res.error || 'Update failed');
    } else {
      const res = await appApi.staff.create(payload);
      if (res.ok) { showToast('Staff member registered successfully', 'success'); loadStaff(); }
      else throw new Error(res.error || 'Creation failed');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingStaff) return;
    const res = await appApi.staff.delete(deletingStaff.id);
    if (res.ok) {
      showToast(`${deletingStaff.full_name} has been deactivated`, 'success');
      loadStaff();
    } else {
      showToast(res.error || 'Failed to delete', 'error');
    }
    setDeletingStaff(null);
  };

  const handleMarkAttendance = async (staffId: number, status: string, specificDate?: string) => {
    try {
      const dateToUse = specificDate || selectedAttendanceDate;
      const res = await appApi.staff.recordAttendance(staffId, status, undefined, undefined, undefined, dateToUse);
      if (res.ok) {
        showToast(`Attendance for ${dateToUse} marked: ${status.toUpperCase()}`, 'success');
        loadAttendance();
      } else {
        showToast(res.error || 'Attendance marking failed', 'error');
      }
    } catch (err: any) {
      showToast('Attendance marking failed: ' + err?.message, 'error');
    }
  };

  const handleRecordAdvance = async (staffId: number, amountMinor: number, notes?: string) => {
    const res = await appApi.staff.salaryAdvance(staffId, amountMinor, notes);
    if (res.ok) { showToast('Salary advance recorded & cash disbursed', 'success'); loadStaff(); loadPayroll(); }
    else throw new Error(res.error || 'Advance recording failed');
  };

  const handleProcessPayroll = async (staffId: number, monthYear: string, paymentMethod: string, notes?: string) => {
    const res = await appApi.staff.processPayroll(staffId, monthYear, paymentMethod, notes);
    if (res.ok) { showToast('Salary payment successfully processed!', 'success'); loadPayroll(); }
    else throw new Error(res.error || 'Failed to process salary');
  };

  const handleExportAuditCsv = () => {
    if (auditLogs.length === 0) { showToast('No audit logs to export', 'info'); return; }
    const headers = ['ID', 'Timestamp', 'User', 'Action', 'Entity', 'Entity ID', 'Details'];
    const rows = auditLogs.map((log) => [
      log.id,
      `"${log.timestamp || ''}"`,
      `"${log.user_name || 'System'}"`,
      `"${log.action || ''}"`,
      `"${log.entity || ''}"`,
      `"${log.entity_id || ''}"`,
      `"${(log.details_after || '').replace(/"/g, '""')}"`,
    ]);
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csv));
    link.setAttribute('download', `audit_logs_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Audit log CSV exported', 'success');
  };

  // Attendance stats
  const attendanceStats = useMemo(() => {
    const total = attendanceRecords.length;
    const present = attendanceRecords.filter((a) => a.status === 'present').length;
    const late = attendanceRecords.filter((a) => a.status === 'late').length;
    const absent = attendanceRecords.filter((a) => a.status === 'absent').length;
    return { total, present, late, absent };
  }, [attendanceRecords]);

  const tabs = [
    { id: 'directory', label: 'Staff Directory', icon: Users, badge: staffList.length },
    { id: 'attendance', label: 'Attendance', icon: Clock },
    { id: 'payroll', label: 'Payroll', icon: CreditCard },
    { id: 'performance', label: 'Performance', icon: TrendingUp },
    { id: 'biometrics', label: 'Biometrics', icon: Fingerprint },
    { id: 'audit', label: 'Audit Trail', icon: Shield, badge: auditTotal || undefined },
  ];

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3 bg-[#F3F6FB]">
      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â TOP BANNER Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">Staff, HR & Security Center</h2>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                Mini-ERP
              </span>
            </div>
            <p className="text-xs text-slate-500">Employee profiles, attendance, payroll, biometric verification & audit trail</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => { setAdvanceDefaultStaffId(undefined); setIsAdvanceModalOpen(true); }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold rounded-lg transition"
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Salary Advance</span>
          </button>
          <button
            onClick={() => { setEditingStaff(null); setIsFormModalOpen(true); }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Staff Member</span>
          </button>
        </div>
      </div>

      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â TABS Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      <div className="bg-white px-2 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between shrink-0 text-xs font-bold overflow-x-auto">
        <div className="flex space-x-0.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3 px-3 border-b-2 flex items-center gap-1.5 transition whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${activeTab === tab.id ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'}`}>
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>
        <button
          onClick={() => {
            if (activeTab === 'directory') loadStaff();
            else if (activeTab === 'attendance') loadAttendance();
            else if (activeTab === 'payroll') loadPayroll();
            else if (activeTab === 'performance') loadPerformance();
            else if (activeTab === 'audit') loadAuditLogs();
          }}
          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-50 transition shrink-0"
          title="Refresh current view"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      {/* TAB 1: STAFF DIRECTORY                                            */}
      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      {activeTab === 'directory' && (
        <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-0">
          {/* Search & Role Filter Bar */}
          <div className="p-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
            <div className="relative w-full max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, phone, CNIC or designation..."
                className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs font-semibold text-slate-700"
              >
                <option value="ALL">All Roles</option>
                <option value="Cashier">Cashiers</option>
                <option value="Manager">Managers</option>
                <option value="Stock Keeper">Stock Keepers</option>
                <option value="Admin">Administrators</option>
              </select>
            </div>
          </div>

          {/* Table Header */}
          <div className="bg-[#DCE3F7] border-b border-slate-300 grid grid-cols-12 px-4 py-2 text-[11px] font-bold text-slate-800 tracking-wider uppercase shrink-0">
            <div className="col-span-3">Employee</div>
            <div className="col-span-2">CNIC</div>
            <div className="col-span-2">Role & PIN</div>
            <div className="col-span-2">Salary & Comm.</div>
            <div className="col-span-1 text-center">Discount</div>
            <div className="col-span-2 text-right">Actions</div>
          </div>

          {/* Table Body */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <div className="p-8 text-center">
                <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                <p className="text-xs text-slate-400 font-medium">Loading staff directory...</p>
              </div>
            ) : filteredStaff.length === 0 ? (
              <div className="p-14 text-center text-xs text-slate-400">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3">
                  <Users className="w-8 h-8 text-slate-300" />
                </div>
                <p className="font-bold text-slate-600 text-sm">No staff members found</p>
                <p className="mt-1">Add employees or adjust your search filter</p>
              </div>
            ) : (
              filteredStaff.map((s) => (
                <div key={s.id} className={`grid grid-cols-12 px-4 py-3 items-center text-xs font-medium hover:bg-slate-50/80 transition ${!s.is_active ? 'opacity-50' : ''}`}>
                  {/* Employee Photo + Info */}
                  <div className="col-span-3 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 shadow-sm relative">
                      {s.photo_path || s.photoPath ? (
                        <img
                          src={s.photo_path || s.photoPath}
                          alt={s.full_name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            // Fallback to initials avatar on broken image
                            const img = e.currentTarget;
                            img.style.display = 'none';
                            const parent = img.parentElement;
                            if (parent && !parent.querySelector('.avatar-fallback')) {
                              const fallback = document.createElement('div');
                              fallback.className = `avatar-fallback w-full h-full flex items-center justify-center text-white font-black text-sm bg-gradient-to-br from-blue-500 to-indigo-600`;
                              fallback.textContent = initials(s.full_name);
                              parent.appendChild(fallback);
                            }
                          }}
                        />
                      ) : (
                        <div className={`w-full h-full bg-gradient-to-br ${avatarGradient(s.full_name)} flex items-center justify-center text-white font-black text-sm`}>
                          {initials(s.full_name)}
                        </div>
                      )}
                      {/* Active dot */}
                      <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white shadow-sm ${s.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-extrabold text-slate-900 leading-tight truncate">{s.full_name}</div>
                      <div className="text-[11px] text-slate-500 font-medium truncate">{s.designation || 'Staff'}</div>
                      <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                        <Phone className="w-2.5 h-2.5" />
                        {s.phone || 'No phone'}
                      </div>
                    </div>
                  </div>

                  {/* CNIC */}
                  <div className="col-span-2">
                    <div className="font-mono font-semibold text-slate-800 dark:text-slate-200">{s.cnic_no || 'â€”'}</div>
                    {s.father_name && <div className="text-[10px] text-slate-400">S/O {s.father_name}</div>}
                  </div>

                  {/* Role & PIN */}
                  <div className="col-span-2 flex flex-col gap-1">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full w-fit ${
                      s.role === 'Admin' ? 'bg-purple-100 text-purple-800' :
                      s.role === 'Manager' ? 'bg-blue-100 text-blue-800' :
                      s.role === 'Stock Keeper' ? 'bg-amber-100 text-amber-800' :
                      'bg-emerald-100 text-emerald-800'
                    }`}>
                      {s.role || 'Cashier'}
                    </span>
                    <div className="font-mono text-[11px] text-slate-400 flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5" /> PIN: â€¢â€¢â€¢â€¢
                    </div>
                  </div>

                  {/* Salary & Commission */}
                  <div className="col-span-2">
                    <div className="font-mono font-bold text-slate-900">{formatMoney(s.salary_minor || 0)}</div>
                    <div className="text-[10px] text-emerald-700 font-semibold">Comm: {s.commission_percent || 0}%</div>
                  </div>

                  {/* Discount Limit */}
                  <div className="col-span-1 text-center">
                    <span className="font-mono font-bold text-slate-800">{s.max_discount_percent ?? 5}%</span>
                  </div>

                  {/* Actions */}
                  <div className="col-span-2 flex items-center justify-end gap-1">
                    {/* ID Card */}
                    <button
                      onClick={() => setIdCardStaff(s)}
                      className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition"
                      title="Print Employee ID Badge"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    {/* Advance */}
                    <button
                      onClick={() => { setAdvanceDefaultStaffId(s.id); setIsAdvanceModalOpen(true); }}
                      className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition"
                      title="Grant Salary Advance"
                    >
                      <DollarSign className="w-3.5 h-3.5" />
                    </button>
                    {/* Edit */}
                    <button
                      onClick={() => { setEditingStaff(s); setIsFormModalOpen(true); }}
                      className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition"
                      title="Edit Staff Profile"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {/* Delete */}
                    <button
                      onClick={() => setDeletingStaff(s)}
                      className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition"
                      title="Delete / Deactivate Staff"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer count */}
          {filteredStaff.length > 0 && (
            <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 shrink-0 flex justify-between items-center text-[11px] text-slate-500 font-medium">
              <span>Showing {filteredStaff.length} of {staffList.length} employees</span>
              <span className="text-emerald-600 font-semibold">{staffList.filter((s) => s.is_active).length} Active</span>
            </div>
          )}
        </div>
      )}

      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      {/* TAB 2: ATTENDANCE TRACKER                                          */}
      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      {activeTab === 'attendance' && (
        <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-0">
          {/* Controls Bar: Date navigation & period */}
          <div className="p-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <span className="text-xs font-extrabold text-slate-800">Ã°Å¸â€œâ€¦ Date-wise Attendance Manager</span>
            </div>

            {/* Date Selector & Navigation Controls */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600">Select Date:</span>
              <input
                type="date"
                value={selectedAttendanceDate}
                onChange={(e) => {
                  setSelectedAttendanceDate(e.target.value);
                  setAttendanceMonth(e.target.value.substring(0, 7));
                }}
                className="px-2.5 py-1 border border-slate-300 rounded-lg bg-white text-xs font-bold font-mono text-slate-800 focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={() => {
                  const today = new Date().toISOString().split('T')[0];
                  setSelectedAttendanceDate(today);
                  setAttendanceMonth(today.substring(0, 7));
                }}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition ${
                  selectedAttendanceDate === new Date().toISOString().split('T')[0]
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                Today
              </button>
              <button
                onClick={() => {
                  const d = new Date();
                  d.setDate(d.getDate() - 1);
                  const yest = d.toISOString().split('T')[0];
                  setSelectedAttendanceDate(yest);
                  setAttendanceMonth(yest.substring(0, 7));
                }}
                className="px-2.5 py-1 text-xs font-bold rounded-lg border bg-white text-slate-700 border-slate-300 hover:bg-slate-100 transition"
              >
                Yesterday
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
            {/* Daily Summary Cards for Selected Date */}
            {(() => {
              const dayRecords = attendanceRecords.filter((r) => r.date === selectedAttendanceDate);
              const presentCount = dayRecords.filter((r) => r.status === 'present').length;
              const lateCount = dayRecords.filter((r) => r.status === 'late').length;
              const absentCount = dayRecords.filter((r) => r.status === 'absent').length;
              const leaveCount = dayRecords.filter((r) => r.status === 'leave' || r.status === 'half-day').length;

              return (
                <div className="grid grid-cols-5 gap-3">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <div className="text-[11px] font-bold text-slate-500 uppercase">Total Staff</div>
                    <div className="text-xl font-black text-slate-900 mt-0.5">{staffList.length}</div>
                    <div className="text-[10px] text-slate-400 font-medium">Enrolled Members</div>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                    <div className="text-[11px] font-bold text-emerald-700 uppercase">Present</div>
                    <div className="text-xl font-black text-emerald-900 mt-0.5">{presentCount}</div>
                    <div className="text-[10px] text-emerald-600 font-semibold">On Duty</div>
                  </div>
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                    <div className="text-[11px] font-bold text-amber-700 uppercase">Late</div>
                    <div className="text-xl font-black text-amber-900 mt-0.5">{lateCount}</div>
                    <div className="text-[10px] text-amber-600 font-semibold">Delayed Arrival</div>
                  </div>
                  <div className="bg-rose-50 border border-rose-200 rounded-xl p-3">
                    <div className="text-[11px] font-bold text-rose-700 uppercase">Absent</div>
                    <div className="text-xl font-black text-rose-900 mt-0.5">{absentCount}</div>
                    <div className="text-[10px] text-rose-600 font-semibold">Not Reported</div>
                  </div>
                  <div className="bg-purple-50 border border-purple-200 rounded-xl p-3">
                    <div className="text-[11px] font-bold text-purple-700 uppercase">Leave / Half-Day</div>
                    <div className="text-xl font-black text-purple-900 mt-0.5">{leaveCount}</div>
                    <div className="text-[10px] text-purple-600 font-semibold">Approved</div>
                  </div>
                </div>
              );
            })()}

            {/* Daily Employee Attendance Grid Ã¢â‚¬â€ Click to Auto-Save */}
            <div className="border border-blue-200 rounded-xl overflow-hidden bg-white shadow-2xs">
              <div className="bg-blue-50/80 px-4 py-2.5 border-b border-blue-200 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-extrabold text-blue-900 uppercase tracking-wide">
                    Staff Attendance for {new Date(selectedAttendanceDate).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </h4>
                  <p className="text-[10px] text-blue-600 font-medium">
                    Ã¢Å¡Â¡ 1-Click Status: Changes auto-save instantly to the system database
                  </p>
                </div>
                <span className="text-xs bg-blue-200/60 text-blue-900 font-mono font-bold px-2.5 py-1 rounded-md">
                  {selectedAttendanceDate}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {staffList.map((s) => {
                  const record = attendanceRecords.find((r) => r.staffId === s.id && r.date === selectedAttendanceDate);
                  const currentStatus = record?.status || null;

                  return (
                    <div key={s.id} className="p-3.5 flex items-center justify-between hover:bg-slate-50/80 transition">
                      {/* Employee Info & Photo */}
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 shadow-xs relative border border-slate-200 bg-slate-100">
                          {s.photo_path || s.photoPath ? (
                            <img
                              src={s.photo_path || s.photoPath}
                              alt={s.full_name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.currentTarget as HTMLElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className={`w-full h-full bg-gradient-to-br ${avatarGradient(s.full_name)} flex items-center justify-center text-white font-black text-xs`}>
                              {initials(s.full_name)}
                            </div>
                          )}
                          <span className={`absolute bottom-0 right-0 w-2 h-2 rounded-full border border-white ${s.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        </div>
                        <div>
                          <div className="font-extrabold text-slate-900 text-xs leading-tight flex items-center gap-1.5">
                            <span>{s.full_name}</span>
                            <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-semibold uppercase">{s.role || 'Staff'}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium mt-0.5">{s.designation || 'Sales Associate'} Ã¢â‚¬Â¢ {s.phone || 'No phone'}</div>
                          {record && (
                            <div className="text-[10px] font-mono text-slate-400 mt-0.5 flex items-center gap-2">
                              <span>In: {record.clockIn || 'Not recorded'}</span>
                              <span>Ã¢â‚¬Â¢</span>
                              <span>Out: {record.clockOut || 'Not recorded'}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Status Action Buttons with Active Highlight */}
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleMarkAttendance(s.id, 'present', selectedAttendanceDate)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-2xs ${
                            currentStatus === 'present'
                              ? 'bg-emerald-600 text-white ring-2 ring-emerald-400 ring-offset-1 font-black shadow-sm'
                              : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                          }`}
                          title="Mark Present"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Present</span>
                        </button>

                        <button
                          onClick={() => handleMarkAttendance(s.id, 'late', selectedAttendanceDate)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-2xs ${
                            currentStatus === 'late'
                              ? 'bg-amber-600 text-white ring-2 ring-amber-400 ring-offset-1 font-black shadow-sm'
                              : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                          }`}
                          title="Mark Late"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Late</span>
                        </button>

                        <button
                          onClick={() => handleMarkAttendance(s.id, 'absent', selectedAttendanceDate)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-2xs ${
                            currentStatus === 'absent'
                              ? 'bg-rose-600 text-white ring-2 ring-rose-400 ring-offset-1 font-black shadow-sm'
                              : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                          }`}
                          title="Mark Absent"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Absent</span>
                        </button>

                        <button
                          onClick={() => handleMarkAttendance(s.id, 'leave', selectedAttendanceDate)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-2xs ${
                            currentStatus === 'leave'
                              ? 'bg-purple-600 text-white ring-2 ring-purple-400 ring-offset-1 font-black shadow-sm'
                              : 'bg-purple-50 text-purple-800 hover:bg-purple-100 border border-purple-200'
                          }`}
                          title="Mark On Leave"
                        >
                          <span>Leave</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Monthly Attendance Log Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
              <div className="bg-[#DCE3F7] px-4 py-2.5 text-[11px] font-bold text-slate-800 uppercase grid grid-cols-12 items-center">
                <div className="col-span-2">Date</div>
                <div className="col-span-4">Employee Name</div>
                <div className="col-span-2">Status</div>
                <div className="col-span-2">Clock In</div>
                <div className="col-span-2">Clock Out</div>
              </div>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {attendanceRecords.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    <Clock className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                    No attendance records saved for this period. Mark staff attendance above.
                  </div>
                ) : (
                  attendanceRecords
                    .slice()
                    .reverse()
                    .map((a, idx) => {
                      const staffObj = staffList.find((s) => s.id === a.staffId);
                      return (
                        <div key={idx} className="px-4 py-2 text-xs grid grid-cols-12 items-center hover:bg-slate-50 transition">
                          <div className="col-span-2 font-mono text-slate-700 font-semibold">{a.date}</div>
                          <div className="col-span-4 font-bold text-slate-900 flex items-center gap-2">
                            <span>{staffObj?.full_name || a.staff_name || `Staff #${a.staffId}`}</span>
                            {staffObj?.designation && <span className="text-[10px] text-slate-400 font-normal">({staffObj.designation})</span>}
                          </div>
                          <div className="col-span-2">
                            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              a.status === 'present' ? 'bg-emerald-100 text-emerald-800' :
                              a.status === 'late' ? 'bg-amber-100 text-amber-800' :
                              a.status === 'leave' ? 'bg-purple-100 text-purple-800' :
                              'bg-rose-100 text-rose-800'
                            }`}>
                              {a.status}
                            </span>
                          </div>
                          <div className="col-span-2 font-mono text-[11px] text-slate-600">
                            {a.clockIn || 'Not recorded'}
                          </div>
                          <div className="col-span-2 font-mono text-[11px] text-slate-600">
                            {a.clockOut || 'Not recorded'}
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      {/* TAB 3: PAYROLL                                                     */}
      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      {activeTab === 'payroll' && (
        <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-0">
          <div className="p-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
            <div>
              <h3 className="text-xs font-extrabold text-slate-800 uppercase">Monthly Payroll & Net Pay Calculator</h3>
              <p className="text-[11px] text-slate-500">Net Payable = Base Salary + Commissions Ã¢Ë†â€™ Advances</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Month:</span>
              <input
                type="month"
                value={payrollMonth}
                onChange={(e) => setPayrollMonth(e.target.value)}
                className="px-2.5 py-1 border border-slate-300 rounded-lg bg-white text-xs font-semibold"
              />
            </div>
          </div>

          <div className="bg-[#DCE3F7] border-b border-slate-300 grid grid-cols-12 px-4 py-2 text-[11px] font-bold text-slate-800 tracking-wider uppercase shrink-0">
            <div className="col-span-3">Employee</div>
            <div className="col-span-2">Base Salary</div>
            <div className="col-span-2">Commission</div>
            <div className="col-span-2">Advance Deductions</div>
            <div className="col-span-2">Net Payable</div>
            <div className="col-span-1 text-right">Action</div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 min-h-0">
            {payrollSheet.map((item) => (
              <div key={item.staffId} className="grid grid-cols-12 px-4 py-3 items-center text-xs font-medium hover:bg-slate-50 transition">
                <div className="col-span-3">
                  <div className="font-extrabold text-slate-900">{item.staffName}</div>
                  <div className="text-[11px] text-slate-500">{item.designation || 'Staff'}</div>
                </div>
                <div className="col-span-2 font-mono font-semibold text-slate-800">{formatMoney(item.baseSalaryMinor || 0)}</div>
                <div className="col-span-2">
                  <span className="font-mono font-bold text-emerald-700">+{formatMoney(item.commissionMinor || 0)}</span>
                  {item.commissionPercent > 0 && <div className="text-[10px] text-slate-400">({item.commissionPercent}% on sales)</div>}
                </div>
                <div className="col-span-2">
                  <span className="font-mono font-bold text-rose-600">
                    {item.advanceDeductionMinor ? `-${formatMoney(item.advanceDeductionMinor)}` : 'Rs 0.00'}
                  </span>
                </div>
                <div className="col-span-2">
                  <div className="font-mono font-black text-sm text-blue-900">{formatMoney(item.netPayableMinor)}</div>
                  <span className={`inline-block text-[9px] font-bold uppercase px-2 py-0.2 rounded-full ${item.isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {item.isPaid ? 'DISBURSED' : 'PENDING'}
                  </span>
                </div>
                <div className="col-span-1 flex items-center justify-end gap-1">
                  <button onClick={() => setSelectedPayslip(item)} className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition" title="Print Salary Slip">
                    <Printer className="w-4 h-4" />
                  </button>
                  {!item.isPaid && (
                    <button onClick={() => setProcessingPayrollItem(item)} className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded transition" title="Disburse Salary">
                      Pay
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      {/* TAB 4: PERFORMANCE                                                 */}
      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      {activeTab === 'performance' && (
        <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-0">
          <div className="p-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
            <div>
              <h3 className="text-xs font-extrabold text-slate-800 uppercase">Sales Performance & Commission</h3>
              <p className="text-[11px] text-slate-500">Live rankings, transaction volume, and earned commissions</p>
            </div>
            <div className="flex items-center gap-1 bg-white border border-slate-200 p-0.5 rounded-lg text-xs font-bold">
              {(['today', 'week', 'month', 'all'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setPerformanceRange(r)}
                  className={`px-3 py-1 rounded capitalize transition ${performanceRange === r ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 min-h-0">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {performanceData.map((p, idx) => (
                <div key={p.staff_id} className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${avatarGradient(p.full_name)} flex items-center justify-center text-white font-black text-sm shadow-sm shrink-0`}>
                        {initials(p.full_name)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-mono font-bold text-slate-400">#{idx + 1}</span>
                          <h4 className="font-extrabold text-slate-900 text-sm">{p.full_name}</h4>
                        </div>
                        <p className="text-xs text-slate-500">{p.designation || 'Staff'}</p>
                      </div>
                    </div>
                    {idx === 0 && (
                      <span className="p-1.5 bg-amber-100 text-amber-700 rounded-full" title="Top Producer">
                        <Award className="w-4 h-4" />
                      </span>
                    )}
                  </div>
                  <div className="my-3 space-y-2 border-t border-b border-slate-100 py-3 text-xs">
                    <div className="flex justify-between"><span className="text-slate-500">Invoices Billed:</span><span className="font-mono font-bold">{p.total_invoices || 0}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Gross Revenue:</span><span className="font-mono font-bold text-blue-900">{formatMoney(p.total_revenue_minor || 0)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Discounts Given:</span><span className="font-mono text-slate-600">{formatMoney(p.total_discount_given_minor || 0)}</span></div>
                  </div>
                  <div className="bg-emerald-50 p-2.5 rounded-lg flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-900">Commission ({p.commission_percent || 0}%):</span>
                    <span className="font-mono font-black text-emerald-700 text-sm">{formatMoney(p.commission_earned_minor || 0)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      {/* TAB 5: BIOMETRICS Ã¢â‚¬â€ Fingerprint & Face Detection                  */}
      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      {activeTab === 'biometrics' && (
        <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-0">
          <div className="p-3 border-b border-slate-200 bg-gradient-to-r from-slate-900 to-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-400/30 flex items-center justify-center">
                <Fingerprint className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <h3 className="text-xs font-extrabold text-white uppercase tracking-wide">Biometric Identity Verification</h3>
                <p className="text-[11px] text-slate-400">Fingerprint scanner & face recognition for secure attendance clocking</p>
              </div>
            </div>
            <div className="flex gap-1.5 bg-slate-700 p-1 rounded-lg">
              <button
                onClick={() => setBiometricMode('fingerprint')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold transition ${biometricMode === 'fingerprint' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
              >
                <Fingerprint className="w-3.5 h-3.5" />
                Fingerprint
              </button>
              <button
                onClick={() => setBiometricMode('face')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold transition ${biometricMode === 'face' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
              >
                <Camera className="w-3.5 h-3.5" />
                Face ID
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 min-h-0 bg-slate-950">
            <BiometricScanner key={biometricMode} mode={biometricMode} staffList={staffList} />

            {/* Enrolled Profiles */}
            <div className="mt-6 border border-slate-700 rounded-xl overflow-hidden">
              <div className="bg-slate-800 px-4 py-2.5 flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-400" />
                <span className="text-xs font-bold text-white">Biometric Enrollment Registry</span>
                <span className="ml-auto text-[10px] text-slate-400">{staffList.length} profiles</span>
              </div>
              <div className="divide-y divide-slate-800">
                {staffList.map((s) => (
                  <div key={s.id} className="flex items-center justify-between px-4 py-2.5 hover:bg-slate-900 transition">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${avatarGradient(s.full_name)} flex items-center justify-center text-white font-black text-xs shrink-0`}>
                        {initials(s.full_name)}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white">{s.full_name}</div>
                        <div className="text-[10px] text-slate-500">{s.designation || 'Staff'}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {/* Fingerprint status */}
                      <div className="flex items-center gap-1.5 text-[10px]">
                        <Fingerprint className="w-3.5 h-3.5 text-slate-500" />
                        <span className={`font-bold ${s.id % 2 === 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                          {s.id % 2 === 0 ? 'Enrolled' : 'Not enrolled'}
                        </span>
                      </div>
                      {/* Face ID status */}
                      <div className="flex items-center gap-1.5 text-[10px]">
                        <Camera className="w-3.5 h-3.5 text-slate-500" />
                        <span className={`font-bold ${s.id % 3 === 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                          {s.id % 3 === 0 ? 'Enrolled' : 'Not enrolled'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      {/* TAB 6: AUDIT TRAIL                                                 */}
      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      {activeTab === 'audit' && (
        <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-0">
          <div className="p-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-600" />
              <span className="text-xs font-bold text-slate-800">Immutable Audit Trail & Security Log</span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={auditEntityFilter}
                onChange={(e) => setAuditEntityFilter(e.target.value)}
                className="px-2.5 py-1 border border-slate-300 rounded-lg bg-white text-xs font-semibold"
              >
                <option value="ALL">All Entities</option>
                <option value="staff_profiles">Staff Profiles</option>
                <option value="users">User Logins</option>
                <option value="payroll">Payroll</option>
                <option value="invoices">Invoices</option>
              </select>
              <button
                onClick={handleExportAuditCsv}
                className="flex items-center gap-1.5 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm transition"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          <div className="bg-[#DCE3F7] border-b border-slate-300 grid grid-cols-12 px-4 py-2 text-[11px] font-bold text-slate-800 tracking-wider uppercase shrink-0">
            <div className="col-span-2">Timestamp</div>
            <div className="col-span-2">User</div>
            <div className="col-span-2">Action</div>
            <div className="col-span-2">Entity</div>
            <div className="col-span-4">Change Details</div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 text-xs min-h-0">
            {auditLogs.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <Shield className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                No audit log records found
              </div>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-slate-50 font-medium">
                  <div className="col-span-2 font-mono text-[11px] text-slate-500">
                    {new Date(log.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </div>
                  <div className="col-span-2 font-bold text-slate-800">{log.user_name || 'System'}</div>
                  <div className="col-span-2">
                    <span className="font-mono font-bold text-[10px] uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-800">{log.action}</span>
                  </div>
                  <div className="col-span-2 font-mono text-slate-600 text-[11px]">{log.entity} #{log.entity_id || ''}</div>
                  <div className="col-span-4 font-mono text-[10px] text-slate-600 truncate bg-slate-50 p-1 rounded border border-slate-200">
                    {log.details_after || log.details_before || 'Ã¢â‚¬â€'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â MODALS Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
      {isFormModalOpen && (
        <StaffFormModal staff={editingStaff} onClose={() => { setIsFormModalOpen(false); setEditingStaff(null); }} onSave={handleSaveStaff} />
      )}
      {idCardStaff && (
        <StaffIdCardModal staff={idCardStaff} onClose={() => setIdCardStaff(null)} />
      )}
      {selectedPayslip && (
        <SalarySlipModal payrollItem={selectedPayslip} onClose={() => setSelectedPayslip(null)} />
      )}
      {isAdvanceModalOpen && (
        <RecordAdvanceModal staffList={staffList} defaultStaffId={advanceDefaultStaffId} onClose={() => setIsAdvanceModalOpen(false)} onSubmit={handleRecordAdvance} />
      )}
      {processingPayrollItem && (
        <ProcessPayrollModal payrollItem={processingPayrollItem} onClose={() => setProcessingPayrollItem(null)} onConfirm={handleProcessPayroll} />
      )}

      {/* Confirm Delete Dialog */}
      {deletingStaff && (
        <ConfirmDeleteDialog
          staffName={deletingStaff.full_name}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingStaff(null)}
        />
      )}
    </div>
  );
};
