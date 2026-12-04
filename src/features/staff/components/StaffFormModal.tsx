// src/features/staff/components/StaffFormModal.tsx — Comprehensive Staff Profile & Credentials Editor
import React, { useState } from 'react';
import {
  X,
  User,
  Shield,
  Key,
  FileText,
  Camera,
  Scan,
  Upload,
  Trash2,
  AlertCircle,
  Eye,
  CheckCircle2,
  DollarSign,
  Percent,
} from 'lucide-react';
import { extractCnicFieldsFromImage, validateCnic } from '../../../shared/lib/cnicOcr';
import { toMinor, toMajor, formatMoney } from '../../../../shared/money';

interface StaffFormModalProps {
  staff?: any;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}

export const StaffFormModal: React.FC<StaffFormModalProps> = ({ staff, onClose, onSave }) => {
  const isEdit = !!staff;

  const [activeTab, setActiveTab] = useState<'bio' | 'security' | 'docs'>('bio');
  const [loading, setLoading] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [error, setError] = useState('');

  // Form State
  const [fullName, setFullName] = useState(staff?.full_name || '');
  const [fatherName, setFatherName] = useState(staff?.father_name || '');
  const [cnicNo, setCnicNo] = useState(staff?.cnic_no || '');
  const [cnicFrontImage, setCnicFrontImage] = useState(staff?.cnic_front_image || '');
  const [cnicBackImage, setCnicBackImage] = useState(staff?.cnic_back_image || '');
  const [dob, setDob] = useState(staff?.dob || '');
  const [gender, setGender] = useState<'Male' | 'Female'>(staff?.gender || 'Male');
  const [phone, setPhone] = useState(staff?.phone || '');
  const [address, setAddress] = useState(staff?.address || '');
  const [emergencyContact, setEmergencyContact] = useState(staff?.emergency_contact || '');
  const [joinDate, setJoinDate] = useState(staff?.join_date || new Date().toISOString().split('T')[0]);
  const [leaveDate, setLeaveDate] = useState(staff?.leave_date || '');
  const [designation, setDesignation] = useState(staff?.designation || 'Sales Associate');
  const [salaryRupees, setSalaryRupees] = useState(staff?.salary_minor ? String(toMajor(staff.salary_minor)) : '40000');
  const [commissionPercent, setCommissionPercent] = useState(staff?.commission_percent ? String(staff.commission_percent) : '1.5');
  const [photoPath, setPhotoPath] = useState(staff?.photo_path || '');
  const [notes, setNotes] = useState(staff?.notes || '');

  // Credentials & Security
  const [username, setUsername] = useState(staff?.username || '');
  const [role, setRole] = useState<'Admin' | 'Manager' | 'Cashier' | 'Stock Keeper'>(staff?.role || 'Cashier');
  const [pin, setPin] = useState(staff?.pin || '1234');
  const [password, setPassword] = useState('');
  const [maxDiscountPercent, setMaxDiscountPercent] = useState(staff?.max_discount_percent !== undefined ? String(staff.max_discount_percent) : '5');
  const [canVoid, setCanVoid] = useState(!!staff?.can_void);
  const [canOverridePrice, setCanOverridePrice] = useState(!!staff?.can_override_price);
  const [isActive, setIsActive] = useState(staff?.is_active !== undefined ? !!staff.is_active : true);

  // Documents array
  const [documents, setDocuments] = useState<Array<{ name: string; url: string; date: string }>>(() => {
    if (!staff?.documents_json) return [];
    try {
      return typeof staff.documents_json === 'string' ? JSON.parse(staff.documents_json) : staff.documents_json;
    } catch {
      return [];
    }
  });

  // Handle local OCR auto-fill
  const handleTriggerOcr = async (imageSrc: string) => {
    if (!imageSrc) return;
    setOcrLoading(true);
    setError('');
    try {
      const result = await extractCnicFieldsFromImage(imageSrc);
      if (result.name && !fullName) setFullName(result.name);
      if (result.fatherName && !fatherName) setFatherName(result.fatherName);
      if (result.cnicNo) setCnicNo(result.cnicNo);
      if (result.dob && !dob) setDob(result.dob);
      if (result.gender) setGender(result.gender);
    } catch (err: any) {
      setError('OCR detection failed: ' + (err?.message || 'Unknown error'));
    } finally {
      setOcrLoading(false);
    }
  };

  // Simulate file upload (converts to data URL for local persistence)
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const res = reader.result as string;
        setter(res);
        if (setter === setCnicFrontImage) {
          handleTriggerOcr(res);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddDocument = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const newDoc = {
        name: file.name,
        url: URL.createObjectURL(file),
        date: new Date().toISOString().split('T')[0],
      };
      setDocuments([...documents, newDoc]);
    }
  };

  const handleRemoveDoc = (index: number) => {
    setDocuments(documents.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim()) {
      setError('Full Name is required');
      setActiveTab('bio');
      return;
    }

    if (cnicNo.trim()) {
      const validation = validateCnic(cnicNo);
      if (!validation.isValid) {
        setError(validation.error || 'Invalid Pakistani CNIC Number');
        setActiveTab('bio');
        return;
      }
    }

    const payload = {
      fullName: fullName.trim(),
      fatherName: fatherName.trim() || null,
      cnicNo: cnicNo.trim() || null,
      cnicFrontImage: cnicFrontImage || null,
      cnicBackImage: cnicBackImage || null,
      dob: dob || null,
      gender,
      phone: phone.trim() || null,
      address: address.trim() || null,
      emergencyContact: emergencyContact.trim() || null,
      joinDate: joinDate || null,
      leaveDate: leaveDate || null,
      designation: designation.trim() || 'Sales Associate',
      salaryMinor: toMinor(parseFloat(salaryRupees) || 0),
      commissionPercent: parseFloat(commissionPercent) || 0,
      photoPath: photoPath || null,
      photo_path: photoPath || null,
      notes: notes.trim() || null,
      documentsJson: documents,
      // Security
      username: username.trim().toLowerCase() || null,
      role,
      pin: pin.trim() || '1234',
      passwordHash: password ? password : null,
      maxDiscountPercent: parseFloat(maxDiscountPercent) || 0,
      canVoid,
      canOverridePrice,
      isActive,
    };

    setLoading(true);
    try {
      await onSave(payload);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save staff record');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-200 flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">{isEdit ? `Edit Staff: ${staff.full_name}` : 'Register New Staff Member'}</h3>
              <p className="text-xs text-slate-400">Complete bio-data, credentials, permissions, and Pakistani CNIC OCR</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 shrink-0 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('bio')}
            className={`py-3 px-4 border-b-2 transition flex items-center gap-2 ${
              activeTab === 'bio'
                ? 'border-blue-600 text-blue-600 bg-white shadow-sm'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Bio-Data & Compensation</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`py-3 px-4 border-b-2 transition flex items-center gap-2 ${
              activeTab === 'security'
                ? 'border-blue-600 text-blue-600 bg-white shadow-sm'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Login & Security Controls</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('docs')}
            className={`py-3 px-4 border-b-2 transition flex items-center gap-2 ${
              activeTab === 'docs'
                ? 'border-blue-600 text-blue-600 bg-white shadow-sm'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>CNIC Images & Documents ({documents.length})</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs font-semibold text-slate-700">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* TAB 1: BIO-DATA & COMPENSATION */}
          {activeTab === 'bio' && (
            <div className="space-y-4">
              {/* Photo & Quick Banner */}
              <div className="flex items-center gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="relative group shrink-0">
                  <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-slate-300 bg-slate-200 flex items-center justify-center">
                    {photoPath ? (
                      <img src={photoPath} alt="Staff" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-8 h-8 text-slate-400" />
                    )}
                  </div>
                  <label className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 cursor-pointer transition">
                    <Camera className="w-5 h-5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageFileChange(e, setPhotoPath)}
                    />
                  </label>
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-slate-900 text-sm">{fullName || 'Staff Member Name'}</h4>
                  <p className="text-slate-500 text-[11px]">Hover above avatar to upload employee portrait or webcam snap</p>
                </div>
              </div>

              {/* Names */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-bold text-slate-800">Full Legal Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Asad Ullah Khan"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-medium"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold text-slate-800">Father's Name</label>
                  <input
                    type="text"
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder="e.g. Muhammad Aslam"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-medium"
                  />
                </div>
              </div>

              {/* CNIC with Pakistani format */}
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block mb-1 font-bold text-slate-800">Pakistani CNIC No</label>
                  <input
                    type="text"
                    maxLength={15}
                    value={cnicNo}
                    onChange={(e) => setCnicNo(e.target.value)}
                    placeholder="12345-1234567-1"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold text-slate-800">Date of Birth</label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-medium"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold text-slate-800">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-medium"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>

              {/* Phone & Emergency */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-bold text-slate-800">Mobile Phone / WhatsApp</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold text-slate-800">Emergency Contact</label>
                  <input
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="0321-7654321 (Brother)"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-medium"
                  />
                </div>
              </div>

              {/* Residential Address */}
              <div>
                <label className="block mb-1 font-bold text-slate-800">Residential Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House #, Street, Sector, City"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-medium"
                />
              </div>

              {/* Designation & Dates */}
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-200">
                <div>
                  <label className="block mb-1 font-bold text-slate-800">Designation</label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="e.g. Senior Cashier"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-medium"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold text-slate-800">Joining Date</label>
                  <input
                    type="date"
                    value={joinDate}
                    onChange={(e) => setJoinDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-medium"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold text-slate-800">Leaving Date (if any)</label>
                  <input
                    type="date"
                    value={leaveDate}
                    onChange={(e) => setLeaveDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-medium"
                  />
                </div>
              </div>

              {/* Salary & Commission */}
              <div className="grid grid-cols-2 gap-3 p-3 bg-blue-50/60 border border-blue-200 rounded-xl">
                <div>
                  <label className="block mb-1 font-bold text-blue-900">Monthly Base Salary (PKR)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 font-bold text-slate-400">Rs</span>
                    <input
                      type="number"
                      min="0"
                      step="500"
                      value={salaryRupees}
                      onChange={(e) => setSalaryRupees(e.target.value)}
                      placeholder="e.g. 50000"
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label className="block mb-1 font-bold text-blue-900">Sales Commission %</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 font-bold text-slate-400">%</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={commissionPercent}
                      onChange={(e) => setCommissionPercent(e.target.value)}
                      placeholder="e.g. 2.0"
                      className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block mb-1 font-bold text-slate-800">Staff Notes / Background Info</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Guarantor details, special skills, performance remarks..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-normal"
                />
              </div>
            </div>
          )}

          {/* TAB 2: SECURITY & PERMISSIONS */}
          {activeTab === 'security' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-bold text-slate-800">Login Username</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. asad"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Unique cashier login identifier</p>
                </div>
                <div>
                  <label className="block mb-1 font-bold text-slate-800">System Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-bold"
                  >
                    <option value="Cashier">Cashier (POS & Sales only)</option>
                    <option value="Manager">Manager (Approvals, stock adjustments, reports)</option>
                    <option value="Stock Keeper">Stock Keeper (Inventory, purchases)</option>
                    <option value="Admin">Administrator (Unrestricted access)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-bold text-slate-800">Fast 4-Digit PIN *</label>
                  <input
                    type="password"
                    maxLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="••••"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-center text-sm font-bold tracking-widest"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Used for fast terminal unlocks & register login</p>
                </div>
                <div>
                  <label className="block mb-1 font-bold text-slate-800">Desktop Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isEdit ? '(Leave blank to retain)' : 'Enter password'}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {/* Security Matrix */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-blue-600" />
                  <span>Permission Matrix & Limits</span>
                </h4>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block mb-1 font-bold text-slate-800">Maximum Discount Allowed (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={maxDiscountPercent}
                      onChange={(e) => setMaxDiscountPercent(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold"
                    />
                    <p className="text-[10px] text-slate-400 mt-0.5">Discounts above this require Manager PIN</p>
                  </div>

                  <div className="space-y-2 pt-2">
                    <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                      <input
                        type="checkbox"
                        checked={canVoid}
                        onChange={(e) => setCanVoid(e.target.checked)}
                        className="rounded text-blue-600 w-4 h-4"
                      />
                      <span>Can Void Completed Invoices</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                      <input
                        type="checkbox"
                        checked={canOverridePrice}
                        onChange={(e) => setCanOverridePrice(e.target.checked)}
                        className="rounded text-blue-600 w-4 h-4"
                      />
                      <span>Can Override Line Item Rates</span>
                    </label>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200">
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-900">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="rounded text-emerald-600 w-4 h-4"
                    />
                    <span>Account is Active (Allow login and POS assignment)</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CNIC IMAGES & DOCUMENTS */}
          {activeTab === 'docs' && (
            <div className="space-y-4">
              {/* Pakistani CNIC OCR Scanner Box */}
              <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Scan className="w-5 h-5 text-blue-700" />
                    <div>
                      <h4 className="font-extrabold text-blue-900">Offline Pakistani CNIC OCR Engine</h4>
                      <p className="text-[11px] text-blue-700">Upload front/back image of CNIC to automatically populate full name, father name, and CNIC number</p>
                    </div>
                  </div>
                  {ocrLoading && (
                    <span className="px-3 py-1 bg-blue-600 text-white text-[11px] font-bold rounded-full animate-pulse">
                      Running OCR...
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  {/* Front CNIC */}
                  <div className="border border-dashed border-blue-300 rounded-xl p-3 bg-white text-center">
                    <span className="font-bold text-xs text-slate-800 block mb-2">CNIC Front Side</span>
                    {cnicFrontImage ? (
                      <div className="relative group rounded-lg overflow-hidden border border-slate-200 h-32">
                        <img src={cnicFrontImage} alt="CNIC Front" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setCnicFrontImage('')}
                          className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center h-32 cursor-pointer hover:bg-slate-50 transition rounded-lg">
                        <Upload className="w-6 h-6 text-blue-600 mb-1" />
                        <span className="text-xs font-bold text-blue-600">Upload CNIC Front</span>
                        <span className="text-[10px] text-slate-400">Triggers Offline Auto-Detect</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleImageFileChange(e, setCnicFrontImage)}
                        />
                      </label>
                    )}
                  </div>

                  {/* Back CNIC */}
                  <div className="border border-dashed border-blue-300 rounded-xl p-3 bg-white text-center">
                    <span className="font-bold text-xs text-slate-800 block mb-2">CNIC Back Side</span>
                    {cnicBackImage ? (
                      <div className="relative group rounded-lg overflow-hidden border border-slate-200 h-32">
                        <img src={cnicBackImage} alt="CNIC Back" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setCnicBackImage('')}
                          className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center h-32 cursor-pointer hover:bg-slate-50 transition rounded-lg">
                        <Upload className="w-6 h-6 text-blue-600 mb-1" />
                        <span className="text-xs font-bold text-blue-600">Upload CNIC Back</span>
                        <span className="text-[10px] text-slate-400">JPG, PNG or Scan copy</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleImageFileChange(e, setCnicBackImage)}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {/* Additional Documents Manager */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-slate-600" />
                    <span>Employee Documents & Agreements ({documents.length})</span>
                  </h4>
                  <label className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg cursor-pointer transition shadow-sm text-xs">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Add Document</span>
                    <input type="file" className="hidden" onChange={handleAddDocument} />
                  </label>
                </div>

                {documents.length === 0 ? (
                  <p className="text-slate-400 text-center py-6">No additional documents attached. Attach resume, job contract, police character verification, etc.</p>
                ) : (
                  <div className="space-y-2">
                    {documents.map((doc, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2.5 bg-white border border-slate-200 rounded-lg">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                          <div>
                            <p className="font-bold text-slate-800 leading-tight">{doc.name}</p>
                            <p className="text-[10px] text-slate-400">Added on: {doc.date}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleRemoveDoc(idx)}
                            className="p-1.5 text-slate-400 hover:text-red-600 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border text-slate-700 font-semibold rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm disabled:opacity-50 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{loading ? 'Saving...' : isEdit ? 'Update Profile' : 'Save Staff Member'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
