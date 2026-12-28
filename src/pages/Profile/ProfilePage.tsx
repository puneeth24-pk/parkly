import { User as UserIcon } from 'lucide-react';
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
        <UserIcon className="w-10 h-10 text-slate-500 mx-auto" />
        <h1 className="text-xl font-bold text-white">Sign in to manage your profile</h1>
        <button
          type="button"
          onClick={() => navigate('auth')}
          className="px-5 py-2.5 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-semibold"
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
        <p className="text-xs font-medium text-[#22E58B] capitalize">{currentUser.role} Profile</p>
        <h1 className="text-2xl font-bold text-white mt-1">{currentUser.name}</h1>
        <p className="text-xs text-slate-400 mt-0.5">{currentUser.email} · Joined {currentUser.joinedDate}</p>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl border border-white/10 bg-[#0F172A] p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Full name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Phone number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Primary city</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Company</label>
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <button
            type="button"
            onClick={logout}
            className="text-xs text-rose-400 hover:underline"
          >
            Sign out
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#22E58B] text-[#05130C] text-sm font-semibold hover:bg-[#18C978]"
          >
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
