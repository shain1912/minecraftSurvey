import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const TIER_META = {
  netherite: {
    label: "네더라이트",
    emoji: "🔮",
    color: "text-purple-800",
    bg: "bg-purple-100 border-purple-300",
    role: "메인 리더"
  },
  diamond: {
    label: "다이아몬드",
    emoji: "💎",
    color: "text-cyan-700",
    bg: "bg-cyan-100 border-cyan-300",
    role: "빌더"
  },
  iron: {
    label: "철광석",
    emoji: "🪨",
    color: "text-gray-600",
    bg: "bg-gray-100 border-gray-300",
    role: "뉴비"
  }
};

export default function TeamResults() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const { data, error: err } = await supabase
        .from("students")
        .select("*")
        .order("total_score", { ascending: false });

      if (err) throw err;
      setStudents(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "불러오기 실패");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  if (loading) {
    return <div className="text-center py-16 text-gray-500">불러오는 중...</div>;
  }

  if (error) {
    return <div className="text-center py-16 text-red-500">{error}</div>;
  }

  const allocated = students.filter(s => s.team_number !== null);
  const unallocated = students.filter(s => s.team_number === null);

  if (allocated.length === 0) {
    return (
      <div className="text-center py-16 space-y-3">
        <div className="text-4xl">⏳</div>
        <h2 className="text-xl font-bold text-gray-700">아직 팀이 배정되지 않았습니다</h2>
        <p className="text-gray-500">관리자가 팀 배정을 완료하면 결과가 표시됩니다.</p>
        {unallocated.length > 0 && (
          <p className="text-sm text-gray-400">현재 {unallocated.length}명 응답 완료</p>
        )}
      </div>
    );
  }

  const maxTeamNumber = Math.max(...allocated.map(s => s.team_number));
  const teams = {};

  for (let i = 1; i <= maxTeamNumber; i++) {
    teams[i] = allocated
      .filter(s => s.team_number === i)
      .sort((a, b) => {
        const tierOrder = { netherite: 0, diamond: 1, redstone: 2, iron: 3, sapling: 4 };
        return (tierOrder[a.tier || ""] ?? 9) - (tierOrder[b.tier || ""] ?? 9);
      });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">팀 배정 결과</h1>
        <p className="text-gray-500">{maxTeamNumber}개 팀 / 총 {allocated.length}명</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {Object.entries(TIER_META).map(([key, meta]) => (
          <span
            key={key}
            className={`px-3 py-1 rounded-full text-xs font-medium border ${meta.bg} ${meta.color}`}
          >
            {meta.emoji} {meta.label} · {meta.role}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(teams).map(([teamNo, members]) => (
          <div
            key={teamNo}
            className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm"
          >
            <div className="bg-green-700 text-white px-4 py-3 flex justify-between items-center">
              <span className="font-bold text-lg">{teamNo}조</span>
              <span className="text-green-200 text-sm">{members.length}명</span>
            </div>
            <div className="divide-y divide-gray-100">
              {members.map(member => {
                const tier = member.tier;
                const meta = tier ? TIER_META[tier] : null;
                return (
                  <div key={member.id} className="px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {meta && <span className="text-lg">{meta.emoji}</span>}
                      <div>
                        <span className="font-medium text-gray-800">{member.name}</span>
                        {meta && (
                          <p className={`text-xs font-medium ${meta.color}`}>
                            {meta.role}
                          </p>
                        )}
                      </div>
                    </div>
                    {meta && (
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${meta.bg} ${meta.color}`}>
                        {meta.label}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
