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

// Team Allocation Algorithm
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
    console.log("Auto-allocate button clicked. Students list:", students);
    console.log("Starting auto-allocation process...");
    setProcessing(true);
    setErrorMessage(null);
    try {
      await allocateTeams(students);
      console.log("Allocation successfully saved to DB. Refreshing dashboard list...");
      await fetchStudents();
      console.log("Dashboard list refreshed.");
    } catch (err) {
      console.error("Auto allocation process failed:", err);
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
      console.log("Reset successfully saved to DB. Refreshing dashboard list...");
      await fetchStudents();
      console.log("Dashboard list refreshed.");
    } catch (err) {
      console.error("Reset process failed:", err);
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
      console.log(`Deleted student ${name} from DB. Updating local state...`);
      setStudents(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      console.error("Delete process failed:", err);
      setErrorMessage(err instanceof Error ? err.message : "삭제 실패");
    }
  };

  if (!isAdmin) {
    return (
      <div className="text-center py-24 space-y-4">
        <div className="text-5xl">🔒</div>
        <h2 className="text-xl font-bold text-gray-700">관리자 전용 페이지</h2>
        <p className="text-gray-500">오른쪽 상단의 관리자 로그인을 이용해주세요.</p>
      </div>
    );
  }

  if (loading) {
    return <div className="text-center py-16 text-gray-500">불러오는 중...</div>;
  }

  const hasAllocations = students.some(s => s.tier !== null);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">관리자 대시보드</h1>
          <p className="text-gray-500 mt-0.5">
            총 <strong className="text-gray-800">{students.length}</strong>명 응답 완료
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchStudents}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors"
          >
            새로고침
          </button>
          {hasAllocations && (
            <button
              onClick={handleReset}
              disabled={processing}
              className="px-3 py-2 border border-red-200 text-red-600 rounded-lg text-sm hover:bg-red-50 disabled:opacity-50 transition-colors"
            >
              초기화
            </button>
          )}
          <button
            onClick={handleAutoAllocate}
            disabled={processing || students.length === 0}
            className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
          >
            {processing ? "처리 중..." : "티어/팀 자동 배정"}
          </button>
        </div>
      </div>

      {errorMessage && (
        <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-2">
          {errorMessage}
        </p>
      )}

      {/* Tier Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {Object.entries(TIER_META).map(([tierKey, meta]) => {
          const count = students.filter(s => s.tier === tierKey).length;
          return (
            <div key={tierKey} className={`rounded-xl border p-4 text-center ${meta.bg}`}>
              <div className="text-xl mb-1">{meta.emoji}</div>
              <div className={`text-xs font-semibold ${meta.color}`}>{meta.label}</div>
              <div className={`text-2xl font-black mt-1 ${meta.color}`}>{count}</div>
              <div className={`text-xs mt-0.5 ${meta.color} opacity-75`}>{meta.role}</div>
            </div>
          );
        })}
      </div>

      {/* Submissions Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-4 py-3 font-semibold text-gray-600 w-8">#</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">이름</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">학번</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">마크</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">비마크</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">총점</th>
              <th className="text-center px-4 py-3 font-semibold text-gray-600">티어</th>
              <th className="text-center px-4 py-3 font-semibold text-gray-600">역할</th>
              <th className="text-center px-4 py-3 font-semibold text-gray-600">팀</th>
              <th className="px-4 py-3 w-12"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {students.map((student, index) => {
              const tier = student.tier;
              const meta = tier ? TIER_META[tier] : null;
              const isTopThree = index < 3;
              return (
                <tr
                  key={student.id}
                  className={`transition-colors hover:bg-gray-50 ${
                    isTopThree ? 'bg-amber-50/40' : ''
                  }`}
                >
                  <td className="px-4 py-3 text-gray-400 font-mono text-xs">
                    {isTopThree ? ["🥇", "🥈", "🥉"][index] : <span className="pl-1">{index + 1}</span>}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">{student.name}</td>
                  <td className="px-4 py-3 text-gray-400 font-mono text-xs">{student.student_id}</td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-cyan-700 font-medium">{student.minecraft_score}</span>
                    <span className="text-gray-300 text-xs">/10</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-blue-600 font-medium">{student.non_minecraft_score}</span>
                    <span className="text-gray-300 text-xs">/10</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="font-bold text-gray-900">
                      {student.total_score !== undefined ? Number(student.total_score).toFixed(1) : "0.0"}
                    </span>
                    <span className="text-gray-300 text-xs">/10</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {meta ? (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${meta.bg} ${meta.color}`}
                      >
                        <span>{meta.emoji}</span>
                        {meta.label}
                      </span>
                    ) : (
                      <span className="text-gray-300 text-xs">미배정</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {meta ? (
                      <span className={`text-xs font-medium ${meta.color}`}>{meta.role}</span>
                    ) : (
                      <span className="text-gray-300">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {student.team_number ? (
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-green-100 text-green-800 text-xs font-bold">
                        {student.team_number}
                      </span>
                    ) : (
                      <span className="text-gray-300">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => handleDelete(student.id, student.name)}
                      className="text-gray-300 hover:text-red-500 transition-colors text-xs"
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
          <div className="text-center py-16 text-gray-400">
            <div className="text-3xl mb-2">📋</div>
            아직 응답이 없습니다.
          </div>
        )}
      </div>
    </div>
  );
}
