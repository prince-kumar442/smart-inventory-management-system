import React, { useEffect, useState } from 'react';
import { LogOut, ShieldCheck, UserPlus, Users, X } from 'lucide-react';
import { inventoryApi } from '../services/inventoryService';
import { StaffUser, UserRole } from '../types/inventory';

interface AccountModalProps {
  isOpen: boolean;
  hasUsers: boolean;
  currentUser: StaffUser | null;
  authToken: string | null;
  onClose: () => void;
  onAuthSuccess: (user: StaffUser, token: string, message: string) => void;
  onLogout: () => void;
  onError: (title: string, message: string) => void;
}

export function AccountModal({
  isOpen,
  hasUsers,
  currentUser,
  authToken,
  onClose,
  onAuthSuccess,
  onLogout,
  onError,
}: AccountModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(
    hasUsers ? 'login' : 'register'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('assistant');
  const [staffList, setStaffList] = useState<StaffUser[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (!hasUsers) {
      setMode('register');
      setRole('owner');
    } else if (currentUser?.role === 'owner') {
      setMode('register');
      setRole('assistant');
    } else {
      setMode('login');
    }
    setPassword('');
  }, [isOpen, hasUsers, currentUser]);

  useEffect(() => {
    if (!isOpen || !authToken || !currentUser) {
      setStaffList([]);
      return;
    }
    inventoryApi
      .fetchStaffDirectory(authToken)
      .then(setStaffList)
      .catch(() => setStaffList([]));
  }, [isOpen, authToken, currentUser]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (mode === 'register') {
        const res = await inventoryApi.registerUser(
          {
            name: name.trim(),
            email: email.trim(),
            password,
            role: hasUsers ? role : 'owner',
          },
          authToken
        );
        setName('');
        setEmail('');
        setPassword('');
        if (!currentUser) {
          onAuthSuccess(
            res.user,
            res.token,
            `Welcome, ${res.user.name}. Store Owner account created and signed in.`
          );
        } else {
          // Owner created another staff member; refresh directory and keep owner signed in
          const updatedStaff = authToken
            ? await inventoryApi.fetchStaffDirectory(authToken)
            : [];
          setStaffList(updatedStaff);
          onAuthSuccess(
            currentUser,
            authToken || res.token,
            `Staff account created for ${res.user.name} (${res.user.role}).`
          );
        }
      } else {
        const res = await inventoryApi.loginUser({
          email: email.trim(),
          password,
        });
        setEmail('');
        setPassword('');
        onAuthSuccess(
          res.user,
          res.token,
          `Signed in as ${res.user.name} (${res.user.role}).`
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Authentication request failed.';
      onError('Account Action Failed', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#0F2140]" />
            <div>
              <h2
                id="account-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                Store Staff Accounts
              </h2>
              <p className="text-xs text-slate-500">
                Manage Store Owner &amp; Assistant credentials stored in SQLite
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
            aria-label="Close staff accounts modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Active Session Summary */}
          {currentUser && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {currentUser.name}
                </p>
                <p className="text-xs text-slate-600 truncate">
                  {currentUser.email} ·{' '}
                  <span className="font-semibold capitalize text-[#0F2140]">
                    {currentUser.role === 'owner' ? 'Store Owner' : 'Store Assistant'}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}

          {/* Mode Tabs when users already exist and not signed in as non-owner */}
          {hasUsers && (!currentUser || currentUser.role === 'owner') && (
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  mode === 'login'
                    ? 'bg-white text-[#0F2140] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              {(!hasUsers || currentUser?.role === 'owner') && (
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    mode === 'register'
                      ? 'bg-white text-[#0F2140] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Add Staff Account
                </button>
              )}
            </div>
          )}

          {!hasUsers && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
              No staff accounts are registered yet. Create the first{' '}
              <strong>Store Owner</strong> account below (password is securely hashed with PBKDF2-SHA256 on the server).
            </div>
          )}

          {/* Login / Register Form */}
          {(!currentUser || (currentUser.role === 'owner' && mode === 'register')) && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="staff-name"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="staff-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rajesh Kumar"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2140] focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="staff-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="staff-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@gla.ac.in"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2140] focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="staff-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Password {mode === 'register' && '(min 8 characters)'}
                </label>
                <input
                  id="staff-password"
                  type="password"
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2140] focus:outline-none focus:ring-2 focus:ring-[#0F2140]/20"
                />
              </div>

              {mode === 'register' && hasUsers && (
                <div>
                  <label
                    htmlFor="staff-role"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Role
                  </label>
                  <select
                    id="staff-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2140] focus:outline-none"
                  >
                    <option value="assistant">Store Assistant</option>
                    <option value="owner">Store Owner</option>
                  </select>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0F2140] hover:bg-[#19335E] rounded-lg transition-colors disabled:opacity-50"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? 'Processing...'
                      : mode === 'register'
                        ? hasUsers
                          ? 'Create Staff Account'
                          : 'Claim Owner Account'
                        : 'Sign In'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* Staff Directory when signed in */}
          {currentUser && staffList.length > 0 && (
            <div className="pt-4 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <Users className="w-3.5 h-3.5 text-[#0F2140]" />
                <span>Registered Store Staff ({staffList.length})</span>
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg max-h-40 overflow-y-auto">
                {staffList.map((staff) => (
                  <div
                    key={staff.id}
                    className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        {staff.name}
                      </p>
                      <p className="text-slate-500 truncate">{staff.email}</p>
                    </div>
                    <span className="font-mono text-[11px] text-slate-600 whitespace-nowrap shrink-0">
                      {staff.userId} · {staff.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
