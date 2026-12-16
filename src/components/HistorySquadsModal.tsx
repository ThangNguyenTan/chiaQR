import { useState } from 'react';
import { CloudCheck, WarningCircle } from '@phosphor-icons/react';
import { X } from 'lucide-react';
import {
  exportBackupJson,
  FREE_LIMITS,
  importBackupJson,
} from '../lib/storage';
import { formatVnd } from '../lib/vietqr';
import type { SavedSquad, SplitSession } from '../types/split';
import { AnimatedModal } from './AnimatedModal';

interface HistorySquadsModalProps {
  open: boolean;
  isPro: boolean;
  userEmail: string | null;
  squads: SavedSquad[];
  sessions: SplitSession[];
  onClose: () => void;
  onOpenAuth: () => void;
  onLoadSquad: (squad: SavedSquad) => void;
  onDeleteSquad: (id: string) => void;
  onSaveCurrentSession: () => void;
  onLoadSession: (session: SplitSession) => void;
  onDeleteSession: (id: string) => void;
  onDataImported: () => void;
  onOpenPro: () => void;
  onNotify: (msg: string) => void;
}

export function HistorySquadsModal({
  open,
  isPro,
  userEmail,
  squads,
  sessions,
  onClose,
  onOpenAuth,
  onLoadSquad,
  onDeleteSquad,
  onSaveCurrentSession,
  onLoadSession,
  onDeleteSession,
  onDataImported,
  onOpenPro,
  onNotify,
}: HistorySquadsModalProps) {
  const [tab, setTab] = useState<'sessions' | 'squads'>('sessions');

  const handleExportBackup = () => {
    if (!isPro) {
      onOpenPro();
      return;
    }
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ChiaQR-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('Đã tải tệp sao lưu JSON.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importBackupJson(text);
    if (!res.ok) {
      onNotify(res.error ?? 'Nhập dữ liệu thất bại.');
      return;
    }
    onDataImported();
    onNotify(`Đã khôi phục ${res.squadsCount} đội và ${res.sessionsCount} sự kiện.`);
    e.target.value = '';
  };

  return (
    <AnimatedModal
      open={open}
      onClose={onClose}
      ariaLabelledBy="history-modal-title"
    >
      <div className="modal-header">
          <div>
            <h2 id="history-modal-title" className="section-heading">
              Lịch sử sự kiện &amp; Đội đã lưu
            </h2>
            <p className="section-subheading">
              Lưu lại các kèo đi chơi hoặc danh sách đội Pickleball / văn phòng để dùng lại.
            </p>
          </div>
          <button
            type="button"
            className="link-btn"
            aria-label="Đóng cửa sổ"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {!userEmail ? (
          <div className="guest-storage-banner" role="note">
            <div className="guest-storage-banner-text">
              <WarningCircle size={18} weight="fill" aria-hidden="true" />
              <span>
                <strong>Chế độ khách:</strong> Dữ liệu chỉ lưu cục bộ trên thiết bị này và có thể
                bị xóa bất ngờ nếu bạn dọn trình duyệt hoặc đổi máy.
              </span>
            </div>
            <button
              type="button"
              className="btn btn-sm guest-banner-cta"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
            >
              Đăng nhập sao lưu
            </button>
          </div>
        ) : (
          <div className="cloud-sync-banner">
            <CloudCheck size={17} weight="fill" aria-hidden="true" />
            <span>
              Đã bật đồng bộ Cloud cho <strong>{userEmail}</strong>.
            </span>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
            marginBottom: '16px',
          }}
        >
          <div className="segmented" role="tablist" aria-label="Chọn danh mục">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'sessions'}
              className={`segmented-btn ${tab === 'sessions' ? 'is-active' : ''}`}
              onClick={() => setTab('sessions')}
            >
              Sự kiện ({sessions.length}
              {!isPro ? `/${FREE_LIMITS.maxSavedSessions}` : ''})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'squads'}
              className={`segmented-btn ${tab === 'squads' ? 'is-active' : ''}`}
              onClick={() => setTab('squads')}
            >
              Đội đã lưu ({squads.length}
              {!isPro ? `/${FREE_LIMITS.maxSquads}` : ''})
            </button>
          </div>

          {tab === 'sessions' && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onSaveCurrentSession}
            >
              Lưu buổi hiện tại
            </button>
          )}
        </div>

        {tab === 'sessions' && (
          <div>
            {sessions.length === 0 ? (
              <div className="inset-drawer" style={{ textAlign: 'center' }}>
                Chưa có sự kiện nào được lưu. Bấm &quot;Lưu buổi hiện tại&quot; để lưu lại kèo
                đang chia.
              </div>
            ) : (
              sessions.map((s) => {
                const total = s.expenses.reduce((acc, item) => acc + item.amount, 0);
                return (
                  <div
                    key={s.id}
                    className="flat-row"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700 }}>{s.title}</div>
                      <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                        {s.date} · {s.members.length} người ·{' '}
                        <span className="amount-num">{formatVnd(total)}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => {
                          onLoadSession(s);
                          onClose();
                        }}
                      >
                        Mở lại
                      </button>
                      <button
                        type="button"
                        className="link-btn link-btn-danger"
                        aria-label={`Xóa sự kiện ${s.title}`}
                        onClick={() => onDeleteSession(s.id)}
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'squads' && (
          <div>
            {squads.length === 0 ? (
              <div className="inset-drawer" style={{ textAlign: 'center' }}>
                Chưa có đội nào được lưu. Bấm &quot;Lưu nhóm&quot; ở mục Thành viên để lưu đội.
              </div>
            ) : (
              squads.map((sq) => (
                <div
                  key={sq.id}
                  className="flat-row"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{sq.name}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      {sq.members.map((m) => m.name).join(', ')}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => {
                        onLoadSquad(sq);
                        onClose();
                      }}
                    >
                      Nạp đội
                    </button>
                    <button
                      type="button"
                      className="link-btn link-btn-danger"
                      aria-label={`Xóa đội ${sq.name}`}
                      onClick={() => onDeleteSquad(sq.id)}
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        <div
          className="inset-drawer"
          style={{
            marginTop: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: '14px' }}>
            <strong>Sao lưu &amp; Khôi phục JSON</strong>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              {isPro
                ? 'Xuất toàn bộ đội và sự kiện sang tệp JSON.'
                : 'Tính năng dành cho ChiaQR Pro.'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleExportBackup}
            >
              {isPro ? 'Xuất JSON' : 'Xuất JSON (Pro)'}
            </button>
            {isPro && (
              <label className="btn btn-outline btn-sm">
                <span>Nhập JSON</span>
                <input
                  type="file"
                  accept="application/json"
                  className="sr-only"
                  onChange={handleImportFile}
                />
              </label>
            )}
          </div>
        </div>
    </AnimatedModal>
  );
}
