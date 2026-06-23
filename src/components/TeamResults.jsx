import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const TIER_META = {
  netherite: {
    label: "네더라이트",
    emoji: "🔮",
    color: "text-[#d1a3ff]",
    bg: "bg-[#2d1b4e] border-[#5a3b8e]",
    role: "메인 리더"
  },
  diamond: {
    label: "다이아몬드",
    emoji: "💎",
    color: "text-[#55ffff]",
    bg: "bg-[#1b434e] border-[#3b7e8e]",
    role: "빌더"
  },
  iron: {
    label: "철광석",
    emoji: "🪨",
    color: "text-[#dddddd]",
    bg: "bg-[#3f3f3f] border-[#6b6b6b]",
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
    return (
      <div className="MC-container text-center">
        <p className="loading-text">데이터를 불러오는 중...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="MC-container text-center">
        <div className="error-msg">{error}</div>
      </div>
    );
  }

  const allocated = students.filter(s => s.team_number !== null);
  const unallocated = students.filter(s => s.team_number === null);

  if (allocated.length === 0) {
    return (
      <div className="MC-container text-center max-w-md">
        <h2>⏳ 팀 미배정</h2>
        <div className="error-msg mb-4">
          아직 팀이 배정되지 않았습니다!
        </div>
        <p className="help-text">
          관리자가 팀 자동 배정을 완료하면 이 페이지에서 결과를 조회할 수 있습니다.
        </p>
        {unallocated.length > 0 && (
          <p className="text-sm text-gray-700 font-bold mt-4">
            현재 설문 완료 인원: {unallocated.length}명
          </p>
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
    <div className="MC-container wide">
      <h2>팀 배정 결과</h2>
      <div className="help-text mb-6">
        총 {maxTeamNumber}개 팀 / 배정된 인원 {allocated.length}명
      </div>

      {/* Tier explanation bar */}
      <div className="flex flex-wrap justify-center gap-3 mb-6">
        {Object.entries(TIER_META).map(([key, meta]) => (
          <span
            key={key}
            className={`px-3 py-1.5 border-2 border-black text-xs font-bold flex items-center gap-1.5 ${meta.bg} ${meta.color}`}
            style={{ textShadow: '1px 1px 0 rgba(0,0,0,0.8)' }}
          >
            <span>{meta.emoji}</span>
            <span>{meta.label} ({meta.role})</span>
          </span>
        ))}
      </div>

      {/* Teams Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {Object.entries(teams).map(([teamNo, members]) => (
          <div
            key={teamNo}
            className="bg-[#c6c6c6] border-4 border-black overflow-hidden shadow-[inset_-3px_-3px_0_#555,inset_3px_3px_0_#fff]"
          >
            {/* Minecraft Grass Block Top Header style */}
            <div className="bg-[#5b8731] border-b-4 border-black text-white px-4 py-3 flex justify-between items-center shadow-[inset_0_3px_0_#83b652]">
              <span className="font-bold text-lg" style={{ textShadow: '2px 2px 0 #3f5f22' }}>
                {teamNo}조
              </span>
              <span className="text-[#ffff55] text-sm font-bold" style={{ textShadow: '1.5px 1.5px 0 #000' }}>
                {members.length}명
              </span>
            </div>

            {/* List of members inside card */}
            <div className="divide-y-2 divide-dashed divide-[#9e9e9e] p-2 bg-[#dbdbdb]">
              {members.map(member => {
                const tier = member.tier;
                const meta = tier ? TIER_META[tier] : null;
                return (
                  <div key={member.id} className="p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {meta && <span className="text-base">{meta.emoji}</span>}
                      <div>
                        <span className="font-bold text-[#212121]">{member.name}</span>
                        {meta && (
                          <p 
                            className={`text-[10px] font-bold ${meta.color}`}
                            style={{ 
                              textShadow: '1px 1px 0 rgba(0,0,0,0.8)',
                              backgroundColor: 'rgba(0,0,0,0.3)',
                              padding: '2px 4px',
                              marginTop: '2px'
                            }}
                          >
                            {meta.role}
                          </p>
                        )}
                      </div>
                    </div>
                    {meta && (
                      <span 
                        className={`px-2 py-0.5 border-2 border-black text-[10px] font-bold ${meta.bg} ${meta.color}`} 
                        style={{ textShadow: '1px 1px 0 rgba(0,0,0,0.8)' }}
                      >
                        {meta.label}
                      </span>
                    )}
                  </div>
                );
              })}
              {members.length === 0 && (
                <div className="text-center py-4 text-gray-500 font-bold text-sm">
                  비어있음
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
