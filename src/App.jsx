import React, { useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import Survey from './components/Survey';
import TeamResults from './components/TeamResults';
import AdminDashboard from './components/AdminDashboard';
import logoImg from './assets/logo.png';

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

  return (
    <>
      {/* Background Floating Pixel Clouds */}
      <div className="clouds-container">
        <div className="cloud cloud-1"></div>
        <div className="cloud cloud-2"></div>
        <div className="cloud cloud-3"></div>
      </div>

      <div className="app-container">
        {/* Header Section */}
        <header className="app-header">
          <img
            src={logoImg}
            alt="Minecraft Team Building"
            className="mc-hero-banner max-w-lg mx-auto"
            style={{ maxHeight: '180px', marginBottom: '15px' }}
          />
          <p>마인크래프트 설문 및 자동 팀 배정 시스템</p>
        </header>

        {/* Minecraft Pixel Navigation */}
        <div className="mc-nav mb-4">
          <Link
            to="/"
            className={`mc-btn mc-nav-btn ${
              location.pathname === '/' ? 'btn-primary' : 'btn-secondary'
            }`}
          >
            설문 참여
          </Link>
          <Link
            to="/teams"
            className={`mc-btn mc-nav-btn ${
              location.pathname === '/teams' ? 'btn-primary' : 'btn-secondary'
            }`}
          >
            팀 결과
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className={`mc-btn mc-nav-btn ${
                location.pathname === '/admin' ? 'btn-primary' : 'btn-secondary'
              }`}
            >
              관리자
            </Link>
          )}
          {isAdmin ? (
            <button
              onClick={() => setIsAdmin(false)}
              className="mc-btn btn-danger mc-nav-btn"
            >
              로그아웃
            </button>
          ) : (
            <button
              onClick={() => setIsLoginModalOpen(true)}
              className="mc-btn btn-secondary mc-nav-btn"
            >
              🔑 관리자
            </button>
          )}
        </div>

        {/* Main Content Area */}
        <main className="app-main">
          <Routes>
            <Route path="/" element={<Survey />} />
            <Route path="/teams" element={<TeamResults />} />
            <Route path="/admin" element={<AdminDashboard isAdmin={isAdmin} />} />
          </Routes>
        </main>
      </div>

      {/* Chest/GUI-styled Admin Login Modal */}
      {isLoginModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
          onClick={handleModalClose}
        >
          <div
            className="MC-container w-full max-w-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>🔑 관리자 로그인</h2>
            <form onSubmit={handleLoginSubmit} className="mc-form">
              <div className="mc-input-group">
                <label htmlFor="adminPassword">비밀번호를 입력하세요</label>
                <input
                  id="adminPassword"
                  type="password"
                  value={adminPasswordInput}
                  onChange={(e) => {
                    setAdminPasswordInput(e.target.value);
                    setPasswordError(false);
                  }}
                  placeholder="비밀번호"
                  autoFocus
                  className="mc-input text-center"
                />
              </div>
              {passwordError && (
                <div className="error-msg">
                  비밀번호가 올바르지 않습니다.
                </div>
              )}
              <div className="flex gap-2.5 mt-2.5">
                <button
                  type="button"
                  onClick={handleModalClose}
                  className="mc-btn btn-danger flex-1"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="mc-btn btn-success flex-1"
                >
                  로그인
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
