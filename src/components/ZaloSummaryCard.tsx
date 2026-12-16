import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { findBankByBin } from '../data/banks';
import { exportNodeToPng } from '../lib/export';
import type { SettlementResult } from '../lib/settlement';
import {
  buildVietQrPayload,
  formatVnd,
  generateVietQrDataUrl,
  sanitizeMemo,
} from '../lib/vietqr';
import type { SplitSession, SummaryCardTheme } from '../types/split';
import { AnimatedModal } from './AnimatedModal';

interface ZaloSummaryCardProps {
  open: boolean;
  session: SplitSession;
  settlement: SettlementResult;
  isPro: boolean;
  onClose: () => void;
  onOpenPro: () => void;
  onNotify: (msg: string) => void;
}

const THEMES: Array<{
  id: SummaryCardTheme;
  label: string;
  proOnly: boolean;
  bg: string;
  cardBg: string;
  text: string;
  muted: string;
}> = [
  {
    id: 'wise-sage',
    label: 'Wise Sage',
    proOnly: false,
    bg: '#e8ebe6',
    cardBg: '#ffffff',
    text: '#0e0f0c',
    muted: '#454745',
  },
  {
    id: 'wise-dark',
    label: 'Wise Dark',
    proOnly: true,
    bg: '#0e0f0c',
    cardBg: '#1b1d18',
    text: '#ffffff',
    muted: '#c7cbc2',
  },
  {
    id: 'clean-white',
    label: 'Trắng Tối Giản',
    proOnly: true,
    bg: '#ffffff',
    cardBg: '#f6f7f4',
    text: '#0e0f0c',
    muted: '#454745',
  },
  {
    id: 'forest-mint',
    label: 'Xanh Rừng',
    proOnly: true,
    bg: '#163300',
    cardBg: '#ffffff',
    text: '#0e0f0c',
    muted: '#454745',
  },
];

export function ZaloSummaryCard({
  open,
  session,
  settlement,
  isPro,
  onClose,
  onOpenPro,
  onNotify,
}: ZaloSummaryCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [themeId, setThemeId] = useState<SummaryCardTheme>('wise-sage');
  const [hideWatermark, setHideWatermark] = useState<boolean>(isPro);
  const [miniQrs, setMiniQrs] = useState<Record<string, string>>({});
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setHideWatermark(isPro);
  }, [isPro]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const memberMap = new Map(session.members.map((m) => [m.id, m]));

    Promise.all(
      settlement.transfers.slice(0, 6).map(async (tr) => {
        const toMember = memberMap.get(tr.toId);
        const fromMember = memberMap.get(tr.fromId);
        if (!toMember?.bankBin || !toMember.accountNumber) {
          return [tr.id, ''] as const;
        }
        try {
          const payload = buildVietQrPayload({
            bankBin: toMember.bankBin,
            accountNumber: toMember.accountNumber,
            amount: tr.amount,
            memo: sanitizeMemo(
              `CHIAQR ${session.title} ${fromMember?.name ?? ''} TRA ${toMember.name}`,
              50,
            ),
          });
          const dataUrl = await generateVietQrDataUrl(payload, 140);
          return [tr.id, dataUrl] as const;
        } catch {
          return [tr.id, ''] as const;
        }
      }),
    ).then((pairs) => {
      if (active) {
        setMiniQrs(Object.fromEntries(pairs));
      }
    });

    return () => {
      active = false;
    };
  }, [open, session, settlement.transfers]);

  const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];
  const memberMap = new Map(session.members.map((m) => [m.id, m]));

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    try {
      await exportNodeToPng(
        cardRef.current,
        `ChiaQR-${sanitizeMemo(session.title) || 'tong-ket'}.png`,
      );
      onNotify('Đã xuất ảnh PNG tổng kết gửi Zalo.');
    } catch {
      onNotify('Không thể xuất ảnh PNG lúc này. Thử lại nhé.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <AnimatedModal
      open={open}
      onClose={onClose}
      ariaLabelledBy="zalo-card-modal-title"
    >
      <div className="modal-header">
          <div>
            <h2 id="zalo-card-modal-title" className="section-heading">
              Ảnh tổng kết gửi nhóm Zalo
            </h2>
            <p className="section-subheading">
              Xuất ảnh dọc sắc nét kèm mã VietQR thu gọn để gửi thẳng vào nhóm chat.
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

        <div className="chip-row" style={{ marginBottom: '14px' }}>
          {THEMES.map((t) => {
            const locked = t.proOnly && !isPro;
            return (
              <button
                key={t.id}
                type="button"
                className={`chip-toggle ${themeId === t.id ? 'is-selected' : ''}`}
                onClick={() => {
                  if (locked) {
                    onOpenPro();
                    return;
                  }
                  setThemeId(t.id);
                }}
              >
                {t.label}
                {locked ? ' (Pro)' : ''}
              </button>
            );
          })}
        </div>

        {isPro && (
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '14px',
              fontSize: '14px',
              fontWeight: 600,
            }}
          >
            <input
              type="checkbox"
              checked={hideWatermark}
              onChange={(e) => setHideWatermark(e.target.checked)}
            />
            <span>Ẩn dòng chữ ChiaQR.vn ở cuối ảnh (Pro)</span>
          </label>
        )}

        <div style={{ overflowX: 'auto', paddingBottom: '8px' }}>
          <div style={{ width: '100%', maxWidth: '440px', marginInline: 'auto' }}>
            <div
              ref={cardRef}
              style={{
                width: '100%',
                margin: 0,
                boxSizing: 'border-box',
                backgroundColor: theme.bg,
                padding: '24px',
                borderRadius: '24px',
                color:
                  theme.id === 'wise-dark' || theme.id === 'forest-mint'
                    ? '#ffffff'
                    : '#0e0f0c',
              }}
            >
            <div style={{ marginBottom: '16px' }}>
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  color:
                    theme.id === 'wise-dark' || theme.id === 'forest-mint'
                      ? '#9fe870'
                      : '#454745',
                }}
              >
                TỔNG KẾT CHIA TIỀN ({session.date || 'HÔM NAY'})
              </div>
              <div
                style={{
                  fontSize: '26px',
                  fontWeight: 900,
                  lineHeight: '30px',
                  marginTop: '4px',
                }}
              >
                {session.title}
              </div>
              <div style={{ fontSize: '14px', marginTop: '6px', opacity: 0.9 }}>
                Tổng chi: <strong className="amount-num">{formatVnd(settlement.totalSpend)}</strong> ·{' '}
                {session.members.length} người
              </div>
            </div>

            <div style={{ display: 'grid', gap: '10px' }}>
              {settlement.transfers.length === 0 ? (
                <div
                  style={{
                    backgroundColor: theme.cardBg,
                    color: theme.text,
                    borderRadius: '16px',
                    padding: '16px',
                    textAlign: 'center',
                    fontWeight: 600,
                  }}
                >
                  Nhóm đã cân bằng, không cần chuyển thêm.
                </div>
              ) : (
                settlement.transfers.map((tr) => {
                  const fromName = memberMap.get(tr.fromId)?.name ?? 'Bạn';
                  const toMember = memberMap.get(tr.toId);
                  const toName = toMember?.name ?? 'Bạn';
                  const bank = findBankByBin(toMember?.bankBin);
                  const qr = miniQrs[tr.id];

                  return (
                    <div
                      key={tr.id}
                      style={{
                        backgroundColor: theme.cardBg,
                        color: theme.text,
                        borderRadius: '16px',
                        padding: '14px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '15px' }}>
                          {fromName} -&gt; {toName}
                        </div>
                        <div
                          className="amount-num"
                          style={{ fontWeight: 900, fontSize: '20px', marginTop: '2px' }}
                        >
                          {formatVnd(tr.amount)}
                        </div>
                        {bank && toMember?.accountNumber && (
                          <div
                            className="mono-code"
                            style={{ fontSize: '12px', color: theme.muted, marginTop: '2px' }}
                          >
                            {bank.code} {toMember.accountNumber}
                          </div>
                        )}
                      </div>

                      {qr && (
                        <img
                          src={qr}
                          alt={`QR ${toName}`}
                          width={72}
                          height={72}
                          style={{
                            borderRadius: '8px',
                            backgroundColor: '#ffffff',
                            padding: '4px',
                            flexShrink: 0,
                          }}
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {!hideWatermark && (
              <div
                style={{
                  marginTop: '16px',
                  textAlign: 'center',
                  fontSize: '12px',
                  fontWeight: 700,
                  opacity: 0.85,
                }}
              >
                Chia nhanh bằng ChiaQR.vn
              </div>
            )}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            marginTop: '16px',
            flexWrap: 'wrap',
          }}
        >
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={exporting}
            onClick={handleDownload}
          >
            {exporting ? 'Đang tạo ảnh...' : 'Tải ảnh PNG'}
          </button>
        </div>
    </AnimatedModal>
  );
}
