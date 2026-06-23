import React, { useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import Survey from './components/Survey';
import TeamResults from './components/TeamResults';
import AdminDashboard from './components/AdminDashboard';

export default function App() {
  const location = useLocation();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState(false);

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (adminPasswordInput === '1912') {
      setIsAdmin(true);
      setIsLoginModalOpen(false);
      setAdminPasswordInput('');
      setPasswordError(false);
    } else {
      setPasswordError(true);
    }
  };

  const handleModalClose = () => {
    setIsLoginModalOpen(false);
    setAdminPasswordInput('');
    setPasswordError(false);
  };

  const navLink = (to, label) => {
    const isActive = location.pathname === to;
    return (
      <Link
        to={to}
        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
          isActive
            ? 'bg-green-700 text-white'
            : 'text-green-100 hover:bg-green-700/50'
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-green-800 shadow-md">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="text-white font-bold text-lg">MC 팀 빌딩</span>
            <div className="flex gap-2">
              {navLink('/', '설문 참여')}
              {navLink('/teams', '팀 결과')}
              {isAdmin && navLink('/admin', '관리자')}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-green-200 bg-green-700/50 px-2 py-1 rounded">
                  관리자 모드
                </span>
                <button
                  onClick={() => setIsAdmin(false)}
                  className="text-xs text-green-200 hover:text-white px-2 py-1 rounded hover:bg-green-700/50 transition-colors"
                >
                  로그아웃
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsLoginModalOpen(true)}
                className="text-xs text-green-200 hover:text-white px-3 py-1.5 rounded border border-green-600 hover:border-green-400 transition-colors flex items-center gap-1.5"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-3.5 h-3.5"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                    clipRule="evenodd"
                  />
                </svg>
                관리자 로그인
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<Survey />} />
          <Route path="/teams" element={<TeamResults />} />
          <Route path="/admin" element={<AdminDashboard isAdmin={isAdmin} />} />
        </Routes>
      </main>

      {isLoginModalOpen && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={handleModalClose}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl p-8 w-80"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-gray-800 mb-1">
              관리자 로그인
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              관리자 비밀번호를 입력하세요
            </p>
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <input
                type="password"
                value={adminPasswordInput}
                onChange={(e) => {
                  setAdminPasswordInput(e.target.value);
                  setPasswordError(false);
                }}
                placeholder="비밀번호"
                autoFocus
                className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                  passwordError ? 'border-red-400 bg-red-50' : 'border-gray-300'
                }`}
              />
              {passwordError && (
                <p className="text-xs text-red-600">
                  비밀번호가 올바르지 않습니다.
                </p>
              )}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleModalClose}
                  className="flex-1 py-2.5 border border-gray-300 text-gray-600 rounded-lg text-sm hover:bg-gray-50 transition-colors"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
                >
                  로그인
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
