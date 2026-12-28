import { FormEvent, useState } from 'react';
import { useParkly } from '../../context/ParklyContext';

export function ProfilePage() {
  const { currentUser, updateProfile, navigate, logout } = useParkly();
  const [name, setName] = useState(currentUser?.name ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [city, setCity] = useState(currentUser?.city ?? 'Bengaluru');
  const [company, setCompany] = useState(currentUser?.company ?? '');

  if (!currentUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Sign in to view your profile</h1>
        <button
          type="button"
          onClick={() => navigate('auth')}
          className="px-5 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    updateProfile({ name, phone, city, company });
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <p className="text-xs font-semibold text-purple-700 capitalize uppercase tracking-wider">
          {currentUser.role} Profile
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-1">{currentUser.name}</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          {currentUser.email} · Joined {currentUser.joinedDate}
        </p>
      </div>

      <form onSubmit={handleSave} className="rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Full name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">City</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Company</label>
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            />
          </div>
        </div>
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={logout}
            className="text-xs font-semibold text-rose-600 hover:underline"
          >
            Sign out
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
          >
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
