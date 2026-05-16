"use client";

import React, { useState, useTransition } from 'react';
import { Navbar } from '@/components/navbar';
import { Shield, UserPlus, Loader2, CheckCircle2, ChevronDown, Trash2, Pencil } from 'lucide-react';
import { getAllUsers, updateUserRole, deleteUser } from '@/app/actions/auth-actions';
import { RegisterUserModal } from '@/components/modals/register-user-modal';
import { EditUserModal } from '@/components/modals/edit-user-modal';
import { ResetPasswordModal } from '@/components/modals/reset-password-modal';
import { cn } from '@/lib/utils';
import { Key } from 'lucide-react';

interface UserProfile {
  id: string;
  name?: string;
  email: string;
  joined?: string;
  role: number;
}

import { getCurrentUser } from '@/app/actions/auth-actions';
import { useRouter } from 'next/navigation';
import { UserCredential } from '@/types/vehicle';

export default function UsersPage() {
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<UserProfile | null>(null);
  const [userToReset, setUserToReset] = useState<UserProfile | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [user, setUser] = useState<UserCredential | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const loadUsers = React.useCallback(async () => {
    setIsLoadingData(true);
    const result = await getAllUsers();
    if (result.error) {
      setError(result.error);
    } else if (result.users) {
      setUsersList(result.users);
      setError(null);
    }
    setIsLoadingData(false);
  }, []);

  const handleEditClick = (user: UserProfile) => {
    setUserToEdit(user);
    setIsEditModalOpen(true);
  };

  const handleResetClick = (user: UserProfile) => {
    setUserToReset(user);
    setIsResetModalOpen(true);
  };

  React.useEffect(() => {
    let isMounted = true;
    const checkAuthAndLoad = async () => {
      const { user: authUser } = await getCurrentUser();
      
      if (!authUser) {
        router.push('/login');
        return;
      }

      // ROLE PROTECTION: Only Admin (0) can access this page
      if (authUser.role !== 0) {
        router.push('/dashboard');
        return;
      }

      if (isMounted) {
        setUser(authUser);
        await loadUsers();
      }
    };

    checkAuthAndLoad();
    return () => { isMounted = false; };
  }, [router, loadUsers]);

  const handleRoleChange = async (userId: string, newRole: string) => {
    const roleNum = parseInt(newRole);
    setUpdatingId(userId);
    try {
      const result = await updateUserRole(userId, roleNum);
      if (result.success) {
        await loadUsers();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Role update error:', error);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Are you sure you want to permanently delete user "${userName}"? This action cannot be undone.`)) {
      return;
    }

    setUpdatingId(userId);
    try {
      const result = await deleteUser(userId);
      if (result.success) {
        await loadUsers();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Delete user error:', error);
    } finally {
      setUpdatingId(null);
    }
  };

  const getRoleLabel = (role: number) => {
    switch (role) {
      case 0: return 'Admin';
      case 1: return 'Sales';
      case 2: return 'Service';
      case 3: return 'Detailer';
      default: return 'User';
    }
  };

  return (
    <main className="relative min-h-screen pt-24 pb-16 px-4 sm:px-6 md:px-12 bg-slate-50 font-sans" style={{ background: 'radial-gradient(circle at top right, #f8fafc, #e2e8f0)' }}>
      <Navbar isLoggedIn={!!user} />

      <div className="max-w-6xl mx-auto relative z-10 space-y-10 font-sans">

        {/* Main Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-white shadow-sm flex items-center justify-center text-ford shrink-0 border border-slate-100">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-ford tracking-tight leading-none">User Governance &amp; Administration</h2>
              <p className="text-xs text-slate-400 font-bold tracking-tight mt-1">Manage platform credentials and assign dynamic service roles</p>
            </div>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-6 py-3 bg-ford hover:bg-ford/90 text-white rounded-2xl text-[0.65rem] font-black uppercase tracking-widest transition-all shadow-lg shadow-ford/10 flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            Register New User
          </button>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/80 overflow-hidden transition-all">
          <div className="px-8 py-6 border-b border-slate-50 bg-slate-50/30 flex items-center justify-between">
            <div>
              <span className="text-xs font-black text-slate-800 uppercase tracking-widest">Active Dealership Identities</span>
              <p className="text-[0.6rem] font-bold text-slate-400 mt-0.5 uppercase tracking-tighter">Real-time database sync active</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-[0.65rem] font-bold text-emerald-600 tracking-tight uppercase">Live</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[900px]">
              <thead className="bg-slate-50/50">
                <tr className="border-b border-slate-100">
                  <th className="pl-8 py-5 text-[0.6rem] font-black uppercase tracking-[0.2em] text-slate-400">Identity</th>
                  <th className="py-5 text-[0.6rem] font-black uppercase tracking-[0.2em] text-slate-400">Joined</th>
                  <th className="py-5 text-[0.6rem] font-black uppercase tracking-[0.2em] text-slate-400 text-center">Status</th>
                  <th className="py-5 text-[0.6rem] font-black uppercase tracking-[0.2em] text-slate-400 text-center">Role</th>
                  <th className="pr-8 py-5 text-[0.6rem] font-black uppercase tracking-[0.2em] text-slate-400 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {isLoadingData ? (
                  <tr>
                    <td colSpan={5} className="py-20 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="w-8 h-8 text-slate-200 animate-spin" />
                        <p className="text-slate-400 text-xs font-medium italic">Synchronizing identities...</p>
                      </div>
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={5} className="py-20 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Shield className="w-8 h-8 text-rose-200" />
                        <p className="text-rose-400 text-xs font-black uppercase tracking-widest">{error}</p>
                      </div>
                    </td>
                  </tr>
                ) : usersList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-20 text-center">
                      <p className="text-slate-400 text-xs font-medium italic">No users found</p>
                    </td>
                  </tr>
                ) : (
                  usersList.map((user, i) => (
                    <tr key={user.id} className="group hover:bg-slate-50/60 transition-colors">
                      <td className="pl-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-ford/5 text-ford flex items-center justify-center font-black text-xs uppercase">
                            {(user.name || user.email).substring(0, 2)}
                          </div>
                          <div>
                            <p className="text-xs font-black text-ford uppercase tracking-tight">{user.name || 'System User'}</p>
                            <p className="text-[0.65rem] text-slate-400 font-bold mt-0.5">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-5">
                        <span className="text-[0.65rem] text-slate-500 font-black uppercase tracking-tight">
                          {user.joined ? new Date(user.joined).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          }) : 'PENDING'}
                        </span>
                      </td>
                      <td className="py-5 text-center">
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-600 text-[0.6rem] font-black uppercase tracking-widest border border-emerald-100/50">Active</span>
                      </td>
                      <td className="py-5 text-center">
                        <div className="relative inline-block w-32 mx-auto">
                          {updatingId === user.id ? (
                            <div className="flex items-center justify-center py-1">
                              <Loader2 className="w-4 h-4 text-ford animate-spin" />
                            </div>
                          ) : (
                            <select
                              value={user.role}
                              onChange={(e) => handleRoleChange(user.id, e.target.value)}
                              className="w-full appearance-none bg-ford/5 text-ford text-[0.6rem] font-black uppercase tracking-widest border border-ford/10 px-3 py-1.5 rounded-full outline-none focus:ring-2 focus:ring-ford/20 cursor-pointer text-center"
                            >
                              <option value="0">Admin</option>
                              <option value="1">Sales</option>
                              <option value="2">Service</option>
                              <option value="3">Detailer</option>
                            </select>
                          )}
                        </div>
                      </td>
                      <td className="pr-8 py-5 text-right">
                        <div className="flex items-center justify-end gap-3.5">
                          <button
                            onClick={() => handleEditClick(user)}
                            className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-100/50 shadow-[0_4px_12px_-2px_rgba(217,119,6,0.1)] hover:bg-amber-100 hover:scale-110 active:scale-95 transition-all flex items-center justify-center group"
                            title="Edit Identity"
                          >
                            <Pencil className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                          </button>
                          
                          <button
                            onClick={() => handleResetClick(user)}
                            className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100/50 shadow-[0_4px_12px_-2px_rgba(5,150,105,0.1)] hover:bg-emerald-100 hover:scale-110 active:scale-95 transition-all flex items-center justify-center group"
                            title="Reset Credentials"
                          >
                            <Key className="w-4 h-4 group-hover:-rotate-12 transition-transform" />
                          </button>

                          <button
                            onClick={() => handleDeleteUser(user.id, user.name || user.email)}
                            disabled={updatingId === user.id}
                            className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-100/50 shadow-[0_4px_12px_-2px_rgba(225,29,72,0.1)] hover:bg-rose-100 hover:scale-110 active:scale-95 transition-all flex items-center justify-center group disabled:opacity-50"
                            title="Delete Identity"
                          >
                            <Trash2 className="w-4 h-4 group-hover:shake transition-transform" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <RegisterUserModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={loadUsers}
      />

      <EditUserModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSuccess={loadUsers}
        user={userToEdit}
      />

      <ResetPasswordModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        user={userToReset}
      />
    </main>
  );
}
