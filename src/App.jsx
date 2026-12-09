import React, { Suspense, useEffect, useState } from "react";
import { supabase } from "./shared/supabase.js";
import { MODULES } from "./modules/index.js";
import ProfilePicker from "./shell/ProfilePicker.jsx";
import Home from "./shell/Home.jsx";

// Khung ứng dụng: chọn hồ sơ (dùng chung) → trang chủ các module → mở module.
export default function App() {
  const [profiles, setProfiles] = useState([]);
  const [profile, setProfile] = useState(null);
  const [moduleId, setModuleId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("profiles")
      .select("*")
      .order("created_at")
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else {
          setProfiles(data);
          const found = data.find((x) => x.id === localStorage.getItem("lc_profile"));
          if (found) setProfile(found);
        }
        setLoading(false);
      });
  }, []);

  function chooseProfile(p) {
    if (p) localStorage.setItem("lc_profile", p.id);
    else localStorage.removeItem("lc_profile");
    setProfile(p);
    setModuleId(null);
  }

  if (loading) return <div className="h-full grid place-items-center text-stone-500">Đang tải…</div>;
  if (error)
    return (
      <div className="p-6 max-w-md mx-auto">
        <h1 className="font-semibold mb-2">Không kết nối được Supabase</h1>
        <p className="text-sm text-stone-600 break-words">{error}</p>
        <p className="text-sm text-stone-500 mt-3">Kiểm tra VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY.</p>
      </div>
    );

  if (!profile) return <ProfilePicker profiles={profiles} onPick={chooseProfile} />;

  const active = MODULES.find((m) => m.id === moduleId);
  if (active) {
    const Mod = active.component;
    return (
      <Suspense fallback={<div className="h-full grid place-items-center text-stone-500">Đang tải…</div>}>
        <Mod profile={profile} onExit={() => setModuleId(null)} />
      </Suspense>
    );
  }
  return <Home profile={profile} onOpen={setModuleId} onSwitch={() => chooseProfile(null)} />;
}
