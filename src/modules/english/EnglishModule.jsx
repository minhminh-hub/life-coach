import React, { useEffect, useState } from "react";
import { supabase } from "../../shared/supabase.js";
import { T } from "./lib/tables.js";
import LessonList from "./components/LessonList.jsx";
import Practice from "./components/Practice.jsx";

// Module Tiếng Anh: nhận profile đang học từ khung ứng dụng, onExit để về trang chủ.
export default function EnglishModule({ profile, onExit }) {
  const [lessons, setLessons] = useState([]);
  const [lesson, setLesson] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from(T.lessons)
      .select("*")
      .order("id")
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setLessons(data);
        setLoading(false);
      });
  }, []);

  if (loading) return <div className="h-full grid place-items-center text-stone-500">Đang tải bài học…</div>;
  if (error)
    return (
      <div className="p-6 max-w-md mx-auto">
        <button onClick={onExit} className="text-crema text-sm mb-4">← Trang chủ</button>
        <p className="font-semibold">Không tải được bài học</p>
        <p className="text-sm text-stone-600 break-words mt-1">{error}</p>
      </div>
    );

  if (lesson) return <Practice key={lesson.id} lesson={lesson} profile={profile} onBack={() => setLesson(null)} />;
  return <LessonList lessons={lessons} profile={profile} onOpen={setLesson} onExit={onExit} />;
}
