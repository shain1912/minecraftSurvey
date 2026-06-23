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

// Team Allocation Algorithm (10 teams)
async function allocateTeams(studentsList) {
  // Sort by total_score descending
  const sorted = [...studentsList].sort((a, b) => b.total_score - a.total_score);
  const n = sorted.length;
  if (n === 0) return;

  // Split into 3 Tiers (top 1/3 netherite, middle 1/3 diamond, bottom 1/3 iron)
  const netheriteCount = Math.ceil(n / 3);
  const diamondCount = Math.ceil((n - netheriteCount) / 2);

  const mapped = sorted.map((student, index) => {
    let tier;
    if (index < netheriteCount) {
      tier = "netherite";
    } else if (index < netheriteCount + diamondCount) {
      tier = "diamond";
    } else {
      tier = "iron";
    }
    return { ...student, tier };
  });

  const netherites = mapped.filter(s => s.tier === "netherite");
  const diamonds = mapped.filter(s => s.tier === "diamond");
  const irons = mapped.filter(s => s.tier === "iron");

  const totalTeams = 10;
  const teams = Array.from({ length: totalTeams }, () => []);

  // Distribute netherite leaders
  netherites.forEach((student, index) => {
    const teamIdx = index % totalTeams;
    teams[teamIdx].push({ ...student, team_number: teamIdx + 1 });
  });

  // Distribute diamonds and irons to the team with the smallest size
  [...diamonds, ...irons].forEach((student) => {
    const minTeamIdx = teams.reduce((accIdx, currentTeam, currentIdx) => {
      return currentTeam.length < teams[accIdx].length ? currentIdx : accIdx;
    }, 0);
    teams[minTeamIdx].push({ ...student, team_number: minTeamIdx + 1 });
  });

  const flattened = teams.flat();
  console.log("Allocating Tiers/Teams. Flattened data:", flattened);

  // Save allocations to Database in parallel
  const updatePromises = flattened.map(s => {
    console.log(`Queueing update for ${s.name} (ID: ${s.id}) -> Tier: ${s.tier}, Team: ${s.team_number}`);
    return supabase
      .from("students")
      .update({ tier: s.tier, team_number: s.team_number })
      .eq("id", s.id);
  });

  const results = await Promise.all(updatePromises);
  
  // Check for any errors
  for (let idx = 0; idx < results.length; idx++) {
    const res = results[idx];
    if (res.error) {
      console.error(`Failed to update student ${flattened[idx].name}:`, res.error);
      throw res.error;
    }
  }
  console.log("All student records updated successfully!");
}

// Reset allocations
async function resetAllocations() {
  const { error } = await supabase
    .from("students")
    .update({ tier: null, team_number: null })
    .neq("id", "00000000-0000-0000-0000-000000000000"); // Safety check to not target dummy
  if (error) throw error;
}

export default function AdminDashboard({ isAdmin }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const fetchStudents = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const { data, error } = await supabase
        .from("students")
        .select("*")
        .order("total_score", { ascending: false });

      if (error) throw error;
      setStudents(data || []);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "불러오기 실패");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchStudents();
    }
  }, [isAdmin]);

  const handleAutoAllocate = async () => {
    console.log("Auto-allocate button clicked. Starting auto-allocation...");
    setProcessing(true);
    setErrorMessage(null);
    try {
      await allocateTeams(students);
      console.log("Allocation successfully saved. Refreshing dashboard...");
      await fetchStudents();
    } catch (err) {
      console.error("Auto allocation failed:", err);
      setErrorMessage(err instanceof Error ? err.message : "배정 실패");
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = async () => {
    console.log("Reset button clicked. Starting reset...");
    setProcessing(true);
    setErrorMessage(null);
    try {
      await resetAllocations();
      console.log("Reset successfully saved. Refreshing dashboard...");
      await fetchStudents();
    } catch (err) {
      console.error("Reset failed:", err);
      setErrorMessage(err instanceof Error ? err.message : "초기화 실패");
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async (id, name) => {
    console.log(`Delete button clicked for ${name} (ID: ${id})`);
    setErrorMessage(null);
    try {
      const { error } = await supabase.from("students").delete().eq("id", id);
      if (error) throw error;
      console.log(`Deleted student ${name}. Updating local state...`);
      setStudents(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      console.error("Delete failed:", err);
      setErrorMessage(err instanceof Error ? err.message : "삭제 실패");
    }
  };

  if (!isAdmin) {
    return (
      <div className="MC-container text-center max-w-md">
        <h2>🔒 관리자 전용</h2>
        <div className="error-msg mb-4">
          접근 권한이 없습니다!
        </div>
        <p className="help-text">
          우측 상단의 '관리자' 버튼을 눌러 올바른 비밀번호를 입력해 주십시오.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="MC-container text-center">
        <p className="loading-text">로딩 중...</p>
      </div>
    );
  }

  const hasAllocations = students.some(s => s.tier !== null);

  return (
    <div className="MC-container wide">
      <h2>관리자 대시보드</h2>

      <div className="admin-actions mt-4 mb-4 flex justify-between items-center flex-wrap gap-4">
        <div className="font-bold text-gray-800">
          총 <strong className="text-green-700">{students.length}</strong>명 응답 완료
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={fetchStudents}
            className="mc-btn btn-secondary text-sm px-4 py-2"
          >
            새로고침
          </button>
          {hasAllocations && (
            <button
              onClick={handleReset}
              disabled={processing}
              className="mc-btn btn-danger text-sm px-4 py-2"
            >
              초기화
            </button>
          )}
          <button
            onClick={handleAutoAllocate}
            disabled={processing || students.length === 0}
            className="mc-btn btn-primary text-sm px-4 py-2"
          >
            {processing ? "처리 중..." : "티어/팀 자동 배정"}
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="error-msg mb-4">
          {errorMessage}
        </div>
      )}

      {/* Tier Summary stats bar */}
      <div className="stats-box mb-6">
        {Object.entries(TIER_META).map(([tierKey, meta]) => {
          const count = students.filter(s => s.tier === tierKey).length;
          return (
            <div key={tierKey} className="stat-item">
              <span>{meta.emoji} {meta.label}</span>
              <strong className="text-gold">{count}명</strong>
              <small className="text-xs text-gray-400 font-bold">{meta.role}</small>
            </div>
          );
        })}
      </div>

      {/* Submissions Table */}
      <div className="table-responsive">
        <table className="mc-table">
          <thead>
            <tr>
              <th style={{ width: '60px' }}>#</th>
              <th>이름</th>
              <th>학번</th>
              <th className="text-right">마크</th>
              <th className="text-right">비마크</th>
              <th className="text-right">총점</th>
              <th className="text-center">티어</th>
              <th className="text-center">역할</th>
              <th className="text-center">팀조</th>
              <th style={{ width: '80px' }}></th>
            </tr>
          </thead>
          <tbody>
            {students.map((student, index) => {
              const tier = student.tier;
              const meta = tier ? TIER_META[tier] : null;
              const isTopThree = index < 3;
              return (
                <tr key={student.id}>
                  <td className="font-mono text-sm">
                    {isTopThree ? ["🥇", "🥈", "🥉"][index] : index + 1}
                  </td>
                  <td className="font-bold">{student.name}</td>
                  <td className="font-mono text-xs text-gray-400">{student.student_id}</td>
                  <td className="text-right text-[#55ffff] font-bold">
                    {student.minecraft_score}
                  </td>
                  <td className="text-right text-[#d1a3ff] font-bold">
                    {student.non_minecraft_score}
                  </td>
                  <td className="text-right text-[#ffff55] font-bold">
                    {student.total_score !== undefined ? Number(student.total_score).toFixed(1) : "0.0"}
                  </td>
                  <td className="text-center">
                    {meta ? (
                      <span 
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 border border-black text-xs font-bold ${meta.bg} ${meta.color}`}
                        style={{ textShadow: '1px 1px 0 rgba(0,0,0,0.8)' }}
                      >
                        {meta.emoji} {meta.label}
                      </span>
                    ) : (
                      <span className="text-gray-500 text-xs">미배정</span>
                    )}
                  </td>
                  <td className="text-center">
                    {meta ? (
                      <span className={`text-xs font-bold ${meta.color}`} style={{ textShadow: '1px 1px 0 rgba(0,0,0,0.8)' }}>
                        {meta.role}
                      </span>
                    ) : (
                      <span className="text-gray-500">-</span>
                    )}
                  </td>
                  <td className="text-center font-black text-[#55ff55]">
                    {student.team_number ? `${student.team_number}조` : "-"}
                  </td>
                  <td className="text-center">
                    <button
                      onClick={() => handleDelete(student.id, student.name)}
                      className="mc-btn btn-danger text-xs"
                      style={{ fontSize: '10px', padding: '4px 8px' }}
                    >
                      삭제
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {students.length === 0 && (
          <div className="text-center py-16 text-gray-500 font-bold">
            <div className="text-3xl mb-2">📋</div>
            아직 설문 응답이 없습니다.
          </div>
        )}
      </div>
    </div>
  );
}
