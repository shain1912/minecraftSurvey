import React, { useState } from 'react';
import { supabase } from '../supabaseClient';

const VITE_ALLOWED_IDS = import.meta.env.VITE_ALLOWED_STUDENT_IDS || "";

function parseAllowedIds(rawIds) {
  const lines = rawIds.trim().split(/[\n,]+/).map(item => item.trim()).filter(Boolean);
  const idSet = new Set();
  for (const line of lines) {
    const cleanId = line.replace(/"/g, "").trim();
    if (cleanId && !/^(학번|id|student)/i.test(cleanId)) {
      idSet.add(cleanId);
    }
  }
  return idSet;
}

const allowedIdsSet = parseAllowedIds(VITE_ALLOWED_IDS);

// Check if student_id already has a response
async function checkDuplicateSubmission(studentId) {
  const { data, error } = await supabase
    .from("students")
    .select("id")
    .eq("student_id", studentId)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

// Insert response into DB
async function submitSurveyResponse(response) {
  const { error } = await supabase.from("students").insert([response]);
  if (error) throw error;
}

function QuestionRadio({ question, options, value, onChange }) {
  return (
    <div className="space-y-2">
      <p className="font-medium text-gray-800">{question}</p>
      <div className="space-y-2">
        {options.map(item => (
          <label
            key={item.value}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-colors ${
              value === item.value
                ? 'border-green-500 bg-green-50'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <input
              type="radio"
              checked={value === item.value}
              onChange={() => onChange(item.value)}
              className="accent-green-600 shrink-0"
            />
            <span className="text-sm text-gray-700">{item.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

const mcOperationsOptions = [
  { value: 0, label: "마인크래프트를 해본 적이 없어요" },
  { value: 1, label: "마인크래프트는 해봤지만 서버는 접속해본 적 없어요" },
  { value: 2, label: "공개 서버나 친구 서버에 접속해본 경험이 있어요" },
  { value: 3, label: "서버를 직접 열어본 적 있어요" },
  { value: 4, label: "플러그인이나 모드를 설치해서 운영해봤어요" },
  { value: 5, label: "플러그인/모드 서버를 직접 만들고 관리해봤어요" }
];

const mcTechnicalOptions = [
  { value: 0, label: "레드스톤이 무엇인지 잘 몰라요" },
  { value: 1, label: "간단한 레드스톤 회로를 만들어봤어요" },
  { value: 2, label: "복잡한 레드스톤 장치나 커맨드 블록을 활용해봤어요" },
  { value: 3, label: "레드스톤/커맨드 블록으로 자동화 시스템을 구현해봤어요" }
];

const mcBasicOptions = [
  { value: 0, label: "키보드+마우스 조작이 아직 익숙하지 않아요" },
  { value: 1, label: "기본 조작은 가능하지만 엔더 드래곤은 못 잡았어요" },
  { value: 2, label: "서바이벌 엔딩(엔더 드래곤 처치)을 달성한 경험이 있어요" }
];

const nmPlanningOptions = [
  { value: 0, label: "문서 작성 경험이 거의 없어요" },
  { value: 1, label: "간단한 보고서나 정리 문서를 써본 적 있어요" },
  { value: 2, label: "학교 과제 보고서를 성실히 작성한 경험이 있어요" },
  { value: 3, label: "프로젝트 기획서나 시나리오를 작성해봤어요" },
  { value: 4, label: "완성도 있는 기획서나 포트폴리오를 제작해봤어요" }
];

const nmDesignOptions = [
  { value: 0, label: "디자인 툴을 사용해본 적이 없어요" },
  { value: 1, label: "캔바, 미리캔버스 같은 기본 툴을 써본 적 있어요" },
  { value: 2, label: "홍보물, 포스터 등을 직접 만들어봤어요" },
  { value: 3, label: "포토샵·일러스트 등으로 전문적인 결과물을 만들어봤어요" }
];

const nmMediaOptions = [
  { value: 0, label: "영상 편집을 해본 적이 없어요" },
  { value: 1, label: "스마트폰 앱으로 간단한 편집을 해봤어요" },
  { value: 2, label: "PC 편집 프로그램(프리미어, 다빈치 등)으로 영상을 편집해봤어요" },
  { value: 3, label: "촬영부터 편집까지 완성도 있는 영상을 제작해봤어요" }
];

const initialSurveyState = {
  mc_operations: 0,
  mc_technical: 0,
  mc_basic: 0,
  nm_planning: 0,
  nm_design: 0,
  nm_media: 0
};

export default function Survey() {
  const [step, setStep] = useState("login"); // login, survey, done
  const [studentId, setStudentId] = useState("");
  const [name, setName] = useState("");
  const [errorMessage, setErrorMessage] = useState(null);
  const [checking, setChecking] = useState(false);
  const [answers, setAnswers] = useState(initialSurveyState);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const handleValueChange = (field) => (val) => {
    setAnswers(prev => ({
      ...prev,
      [field]: val
    }));
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!studentId.trim()) {
      setErrorMessage("학번을 입력해주세요.");
      return;
    }
    if (!name.trim()) {
      setErrorMessage("이름을 입력해주세요.");
      return;
    }
    
    // Validate student ID list if VITE_ALLOWED_STUDENT_IDS is populated
    if (allowedIdsSet.size > 0 && !allowedIdsSet.has(studentId.trim())) {
      setErrorMessage("등록되지 않은 학번입니다.");
      return;
    }

    setChecking(true);
    setErrorMessage(null);

    try {
      const alreadySubmitted = await checkDuplicateSubmission(studentId.trim());
      if (alreadySubmitted) {
        setErrorMessage("이미 설문을 완료한 학번입니다.");
        return;
      }
      setStep("survey");
    } catch (err) {
      setErrorMessage("확인 중 오류가 발생했습니다.");
    } finally {
      setChecking(false);
    }
  };

  const handleSurveySubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    // Calculate scores on client-side
    const minecraft_score = answers.mc_operations + answers.mc_technical + answers.mc_basic;
    const non_minecraft_score = answers.nm_planning + answers.nm_design + answers.nm_media;
    const total_score = (minecraft_score + non_minecraft_score) / 2.0;

    try {
      await submitSurveyResponse({
        student_id: studentId.trim(),
        name: name.trim(),
        ...answers,
        minecraft_score,
        non_minecraft_score,
        total_score
      });
      setStep("done");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "제출 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  if (step === "done") {
    return (
      <div className="text-center py-20 space-y-4">
        <div className="text-6xl">✅</div>
        <h2 className="text-2xl font-bold text-gray-800">설문이 완료되었습니다!</h2>
        <p className="text-gray-500">{name} 학생, 제출해 주셔서 감사합니다.</p>
        <p className="text-sm text-gray-400">팀 배정 결과는 관리자가 발표합니다.</p>
      </div>
    );
  }

  if (step === "login") {
    return (
      <div className="max-w-sm mx-auto pt-12">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 space-y-6">
          <div className="text-center space-y-1">
            <div className="text-4xl mb-3">🎮</div>
            <h1 className="text-xl font-bold text-gray-900">마인크래프트 팀 빌딩</h1>
            <p className="text-sm text-gray-500">학번과 이름을 입력해 설문을 시작하세요</p>
          </div>
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">학번</label>
              <input
                type="text"
                value={studentId}
                onChange={(e) => {
                  setStudentId(e.target.value);
                  setErrorMessage(null);
                }}
                placeholder="학번을 입력하세요"
                className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                  errorMessage ? 'border-red-400' : 'border-gray-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">이름</label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrorMessage(null);
                }}
                placeholder="홍길동"
                className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                  errorMessage ? 'border-red-400' : 'border-gray-300'
                }`}
              />
            </div>
            {errorMessage && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {errorMessage}
              </p>
            )}
            <button
              type="submit"
              disabled={checking}
              className="w-full py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 disabled:opacity-50 transition-colors"
            >
              {checking ? "확인 중..." : "설문 시작하기"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSurveySubmit} className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">마인크래프트 팀 빌딩 설문</h1>
        <p className="text-gray-500 mt-1">정직하게 답할수록 더 좋은 팀이 구성됩니다.</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
        <div>
          <h2 className="font-bold text-gray-800 text-lg">마인크래프트 역량</h2>
          <p className="text-sm text-gray-400">게임 플레이 및 기술 경험</p>
        </div>
        <QuestionRadio
          question="Q1. 마인크래프트 서버 운영 경험이 어느 정도인가요?"
          options={mcOperationsOptions}
          value={answers.mc_operations}
          onChange={handleValueChange("mc_operations")}
        />
        <div className="border-t border-gray-100" />
        <QuestionRadio
          question="Q2. 레드스톤 및 커맨드 블록 활용 경험이 어느 정도인가요?"
          options={mcTechnicalOptions}
          value={answers.mc_technical}
          onChange={handleValueChange("mc_technical")}
        />
        <div className="border-t border-gray-100" />
        <QuestionRadio
          question="Q3. 기본 조작 능력과 생존 경험은 어느 정도인가요?"
          options={mcBasicOptions}
          value={answers.mc_basic}
          onChange={handleValueChange("mc_basic")}
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
        <div>
          <h2 className="font-bold text-gray-800 text-lg">비마크 역량</h2>
          <p className="text-sm text-gray-400">기획, 디자인, 영상 등 제작 역량</p>
        </div>
        <QuestionRadio
          question="Q4. 기획 및 문서 작성 경험이 어느 정도인가요?"
          options={nmPlanningOptions}
          value={answers.nm_planning}
          onChange={handleValueChange("nm_planning")}
        />
        <div className="border-t border-gray-100" />
        <QuestionRadio
          question="Q5. 디자인 제작 경험이 어느 정도인가요?"
          options={nmDesignOptions}
          value={answers.nm_design}
          onChange={handleValueChange("nm_design")}
        />
        <div className="border-t border-gray-100" />
        <QuestionRadio
          question="Q6. 영상 및 사진 편집 경험이 어느 정도인가요?"
          options={nmMediaOptions}
          value={answers.nm_media}
          onChange={handleValueChange("nm_media")}
        />
      </div>

      {submitError && (
        <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-2">
          {submitError}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 disabled:opacity-50 transition-colors text-lg"
      >
        {submitting ? "제출 중..." : "설문 제출하기"}
      </button>
    </form>
  );
}
