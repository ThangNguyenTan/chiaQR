import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Maximize2,
  Smartphone,
  X,
} from 'lucide-react';
import { findBankByBin } from '../data/banks';
import {
  buildBankAppDeeplink,
  findBankPayApp,
  getPreferredPayAppId,
  type BankPayApp,
} from '../lib/bankDeeplink';
import { downloadTransferQrCardPng } from '../lib/export';
import { buildMemberColorMap, memberColorVars } from '../lib/memberColors';
import { BankAppPayModal } from './BankAppPayModal';
import {
  DRAWER_VARIANTS,
  EASE_IN_FAST,
  EASE_OUT_EXPO,
  SPRING_POP,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
} from '../lib/motion';
import {
  getMemberExpenseBreakdown,
  type SettlementResult,
} from '../lib/settlement';
import {
  buildVietQrPayload,
  formatVnd,
  generateVietQrDataUrl,
  sanitizeMemo,
} from '../lib/vietqr';
import type { Member, SplitSession, Transfer } from '../types/split';
import { AnimatedModal } from './AnimatedModal';
import { BankLogo } from './BankPickerField';

interface GuestPayViewProps {
  session: SplitSession | null;
  settlement: SettlementResult | null;
  linkError: string | null;
  isPreview?: boolean;
  onExitPreview?: () => void;
  onCreateNew: () => void;
  onEditCopy: (session: SplitSession) => void;
  onNotify: (msg: string) => void;
}

function GuestTransferQr({
  sessionTitle,
  transfer,
  fromName,
  fromColorStyle,
  toMember,
  toColorStyle,
  onNotify,
}: {
  sessionTitle: string;
  transfer: Transfer;
  fromName: string;
  fromColorStyle?: CSSProperties;
  toMember?: Member;
  toColorStyle?: CSSProperties;
  onNotify: (msg: string) => void;
}) {
  const [qrUrl, setQrUrl] = useState('');
  const [copiedField, setCopiedField] = useState<'stk' | 'amount' | 'memo' | null>(null);
  const [markedDone, setMarkedDone] = useState(false);
  const [qrZoomOpen, setQrZoomOpen] = useState(false);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [handoffApp, setHandoffApp] = useState<BankPayApp | null>(null);
  const [preferredAppId, setPreferredAppId] = useState<string | null>(() =>
    getPreferredPayAppId(),
  );

  const bank = findBankByBin(toMember?.bankBin);
  const hasBank = Boolean(bank && toMember?.accountNumber?.trim());
  const toName = toMember?.name ?? 'Bạn';
  const memo = sanitizeMemo(`CHIAQR ${sessionTitle} ${fromName} TRA ${toName}`, 50);
  const preferredApp = findBankPayApp(preferredAppId);
  const directDeeplinkUrl =
    hasBank && bank && preferredApp
      ? buildBankAppDeeplink({
          appId: preferredApp.appId,
          recipientBankBin: bank.bin,
          accountNumber: toMember?.accountNumber ?? '',
          amount: transfer.amount,
          memo,
          accountName: toMember?.accountName,
        })
      : '';

  useEffect(() => {
    setMarkedDone(false);
    setCopiedField(null);
  }, [transfer.id]);

  useEffect(() => {
    if (!copiedField) return;
    const timer = window.setTimeout(() => setCopiedField(null), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedField]);

  useEffect(() => {
    let active = true;
    if (!hasBank || !bank || !toMember?.accountNumber) {
      setQrUrl('');
      return;
    }
    try {
      const payload = buildVietQrPayload({
        bankBin: bank.bin,
        accountNumber: toMember.accountNumber,
        amount: transfer.amount,
        memo,
      });
      generateVietQrDataUrl(payload, 280).then((url) => {
        if (active) setQrUrl(url);
      });
    } catch {
      if (active) setQrUrl('');
    }
    return () => {
      active = false;
    };
  }, [hasBank, bank, toMember?.accountNumber, transfer.amount, memo]);

  const copyField = async (
    field: 'stk' | 'amount' | 'memo',
    value: string,
    label: string,
  ) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      onNotify(`Đã sao chép ${label}.`);
    } catch {
      onNotify('Trình duyệt không cho phép sao chép tự động.');
    }
  };

  const bankLabel =
    bank && (bank.code === bank.shortName ? bank.shortName : `${bank.code} · ${bank.shortName}`);

  return (
    <article className={`pay-pass ${markedDone ? 'is-done' : ''}`}>
      {/* Top Ticket Half: Bank Header + Route + Hero Amount */}
      <div className="pay-pass-head">
        <div className="pay-pass-meta">
          <div className="guest-bank-row" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {bank ? (
              <>
                <BankLogo bank={bank} size="sm" />
                <span style={{ fontWeight: 700, fontSize: '14px' }}>{bankLabel}</span>
              </>
            ) : (
              <span style={{ fontWeight: 700, fontSize: '14px' }}>Chuyển khoản nhanh</span>
            )}
          </div>

          {markedDone ? (
            <span className="status-pill status-positive">
              <Check size={12} strokeWidth={3} aria-hidden="true" />
              Đã chuyển khoản
            </span>
          ) : (
            <span className="pay-pass-napas">
              <span className="pay-pass-live-dot" aria-hidden="true" />
              VietQR · NAPAS 247
            </span>
          )}
        </div>

        <div className="pay-pass-summary">
          <div className="pay-pass-route" aria-label={`Từ ${fromName} đến ${toName}`}>
            <span className="pay-pass-person">
              <span className="pay-pass-avatar mc-avatar" style={fromColorStyle} aria-hidden="true">
                {fromName.slice(0, 1).toUpperCase()}
              </span>
              <span className="mc-name" style={fromColorStyle}>
                {fromName}
              </span>
            </span>
            <ArrowRight size={15} className="pay-pass-arrow" aria-hidden="true" />
            <span className="pay-pass-person is-receiver">
              <span className="pay-pass-avatar mc-avatar" style={toColorStyle} aria-hidden="true">
                {toName.slice(0, 1).toUpperCase()}
              </span>
              <span className="mc-name" style={toColorStyle}>
                {toName}
              </span>
            </span>
          </div>

          <button
            type="button"
            className="pay-pass-amount-btn amount-num"
            title="Chạm để sao chép số tiền"
            onClick={() => copyField('amount', String(transfer.amount), 'số tiền')}
          >
            {formatVnd(transfer.amount)}
          </button>
        </div>
      </div>

      {/* Perforated Ticket Tear-Line */}
      <div className="pay-pass-divider" aria-hidden="true">
        <span className="pay-pass-dash" />
      </div>

      {/* Bottom Ticket Half */}
      {hasBank && bank && toMember?.accountNumber ? (
        <div className="pay-pass-body">
          <div className="pay-pass-grid">
            {/* QR Viewfinder Stage */}
            <button
              type="button"
              className="pay-pass-qr-stage"
              disabled={!qrUrl}
              aria-label="Phóng to mã VietQR để quét"
              onClick={() => setQrZoomOpen(true)}
            >
              <div className="qr-viewfinder">
                <span className="qr-corner is-tl" aria-hidden="true" />
                <span className="qr-corner is-tr" aria-hidden="true" />
                <span className="qr-corner is-bl" aria-hidden="true" />
                <span className="qr-corner is-br" aria-hidden="true" />

                <div className="qr-frame" style={{ width: '176px', height: '176px', padding: '6px' }}>
                  {qrUrl ? (
                    <img
                      src={qrUrl}
                      alt={`Mã VietQR chuyển ${formatVnd(transfer.amount)} cho ${toName}`}
                      width={164}
                      height={164}
                    />
                  ) : (
                    <span style={{ fontSize: '12px', color: '#454745' }}>
                      Đang tạo mã QR...
                    </span>
                  )}
                </div>

                {markedDone && (
                  <div className="qr-done-overlay">
                    <span className="status-pill status-positive">Đã thanh toán</span>
                  </div>
                )}
              </div>

              <span className="pay-pass-qr-hint">
                <Maximize2 size={12} aria-hidden="true" />
                Chạm để phóng to QR
              </span>
            </button>

            {/* Interactive Tap-to-Copy Details */}
            <div className="pay-pass-fields">
              <button
                type="button"
                className={`pay-copy-row ${copiedField === 'stk' ? 'is-copied' : ''}`}
                onClick={() =>
                  copyField('stk', toMember.accountNumber ?? '', 'số tài khoản')
                }
              >
                <div className="pay-copy-meta">
                  <span className="pay-copy-label">Số tài khoản</span>
                  <span className="pay-copy-value mono-code">{toMember.accountNumber}</span>
                  {toMember.accountName && (
                    <span className="pay-copy-sub">
                      {toMember.accountName.toUpperCase()}
                    </span>
                  )}
                </div>
                <span className="pay-copy-badge">
                  {copiedField === 'stk' ? (
                    <motion.span
                      initial={{ scale: 0.7 }}
                      animate={{ scale: 1 }}
                      transition={SPRING_POP}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <Check size={13} strokeWidth={3} />
                      Đã chép
                    </motion.span>
                  ) : (
                    <>
                      <Copy size={13} />
                      Copy
                    </>
                  )}
                </span>
              </button>

              <button
                type="button"
                className={`pay-copy-row ${copiedField === 'amount' ? 'is-copied' : ''}`}
                onClick={() => copyField('amount', String(transfer.amount), 'số tiền')}
              >
                <div className="pay-copy-meta">
                  <span className="pay-copy-label">Số tiền chính xác</span>
                  <span className="pay-copy-value amount-num">
                    {formatVnd(transfer.amount)}
                  </span>
                </div>
                <span className="pay-copy-badge">
                  {copiedField === 'amount' ? (
                    <motion.span
                      initial={{ scale: 0.7 }}
                      animate={{ scale: 1 }}
                      transition={SPRING_POP}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <Check size={13} strokeWidth={3} />
                      Đã chép
                    </motion.span>
                  ) : (
                    <>
                      <Copy size={13} />
                      Copy
                    </>
                  )}
                </span>
              </button>

              <button
                type="button"
                className={`pay-copy-row ${copiedField === 'memo' ? 'is-copied' : ''}`}
                onClick={() => copyField('memo', memo, 'nội dung CK')}
              >
                <div className="pay-copy-meta">
                  <span className="pay-copy-label">Nội dung chuyển khoản</span>
                  <span className="pay-copy-value mono-code" style={{ fontSize: '13px' }}>
                    {memo}
                  </span>
                </div>
                <span className="pay-copy-badge">
                  {copiedField === 'memo' ? (
                    <motion.span
                      initial={{ scale: 0.7 }}
                      animate={{ scale: 1 }}
                      transition={SPRING_POP}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <Check size={13} strokeWidth={3} />
                      Đã chép
                    </motion.span>
                  ) : (
                    <>
                      <Copy size={13} />
                      Copy
                    </>
                  )}
                </span>
              </button>
            </div>
          </div>

          <div className="pay-pass-footer">
            {preferredApp && directDeeplinkUrl ? (
              <div className="pay-launch-split">
                {preferredApp.autofill ? (
                  <a
                    href={directDeeplinkUrl}
                    className="pay-launch-main"
                    onClick={() => {
                      if (toMember.accountNumber) {
                        navigator.clipboard?.writeText(toMember.accountNumber).catch(() => {});
                      }
                      onNotify(`Đang mở ${preferredApp.shortName} với thông tin đã điền sẵn.`);
                    }}
                  >
                    <img
                      src={preferredApp.logo}
                      alt=""
                      width={22}
                      height={22}
                      className="pay-launch-app-icon"
                    />
                    <span>Mở {preferredApp.shortName} thanh toán</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                ) : (
                  <button
                    type="button"
                    className="pay-launch-main"
                    onClick={() => {
                      setHandoffApp(preferredApp);
                      setPayModalOpen(true);
                    }}
                  >
                    <img
                      src={preferredApp.logo}
                      alt=""
                      width={22}
                      height={22}
                      className="pay-launch-app-icon"
                    />
                    <span>Mở {preferredApp.shortName} thanh toán</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  className="pay-launch-switch"
                  title="Đổi ứng dụng ngân hàng"
                  onClick={() => {
                    setHandoffApp(null);
                    setPayModalOpen(true);
                  }}
                >
                  <span>Đổi</span>
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <motion.button
                type="button"
                className="pay-launch-single"
                whileTap={{ scale: 0.99 }}
                onClick={() => setPayModalOpen(true)}
              >
                <Smartphone size={17} aria-hidden="true" />
                <span>Mở app ngân hàng thanh toán</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </motion.button>
            )}

            <div className="pay-pass-utilities">
              <button
                type="button"
                className="pay-utility-btn"
                disabled={!qrUrl}
                onClick={() =>
                  downloadTransferQrCardPng({
                    qrDataUrl: qrUrl,
                    fromName,
                    toName,
                    bankCode: bank.code,
                    accountNumber: toMember.accountNumber ?? '',
                    accountName: toMember.accountName,
                    amount: transfer.amount,
                    memo,
                    filename: `ChiaQR-${sanitizeMemo(fromName)}-${sanitizeMemo(toName)}.png`,
                  })
                }
              >
                <Download size={15} aria-hidden="true" />
                Tải ảnh QR
              </button>

              <button
                type="button"
                className={`pay-utility-btn ${markedDone ? 'is-done' : ''}`}
                onClick={() => {
                  setMarkedDone((prev) => {
                    const next = !prev;
                    onNotify(
                      next
                        ? `Đã đánh dấu chuyển ${formatVnd(transfer.amount)} cho ${toName}.`
                        : 'Đã bỏ đánh dấu chuyển khoản.',
                    );
                    return next;
                  });
                }}
              >
                <Check size={15} aria-hidden="true" />
                {markedDone ? 'Đã chuyển · Hoàn tác' : 'Đánh dấu đã chuyển'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="pay-pass-body">
          <div className="inset-drawer" style={{ marginTop: 0 }}>
            <strong>{toName}</strong> chưa nhập số tài khoản trong nhóm. Hãy nhắn {toName} gửi
            STK nhé.
          </div>
        </div>
      )}

      {hasBank && bank && toMember?.accountNumber && (
        <BankAppPayModal
          open={payModalOpen}
          onClose={() => {
            setPayModalOpen(false);
            setHandoffApp(null);
          }}
          toName={toName}
          bankLabel={bankLabel || bank.shortName}
          recipientBankBin={bank.bin}
          accountNumber={toMember.accountNumber}
          accountName={toMember.accountName}
          amount={transfer.amount}
          memo={memo}
          qrDataUrl={qrUrl}
          fromName={fromName}
          bankCode={bank.code}
          preferredAppId={preferredAppId}
          initialHandoffApp={handoffApp}
          onSelectApp={(app) => setPreferredAppId(app.appId)}
          onNotify={onNotify}
        />
      )}

      {/* Full-Focus QR Zoom Modal */}
      <AnimatedModal
        open={qrZoomOpen}
        onClose={() => setQrZoomOpen(false)}
        ariaLabel="Mã VietQR phóng to"
      >
        <div className="modal-header">
          <div>
            <h2 className="section-heading" style={{ fontSize: '20px' }}>
              Quét mã VietQR
            </h2>
            <p className="section-subheading">
              Chuyển cho {toName} · {bankLabel}
            </p>
          </div>
          <button
            type="button"
            className="link-btn"
            aria-label="Đóng cửa sổ"
            onClick={() => setQrZoomOpen(false)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div style={{ display: 'grid', justifyItems: 'center', gap: '12px', textAlign: 'center' }}>
          <div className="qr-frame" style={{ width: '276px', height: '276px' }}>
            {qrUrl && (
              <img
                src={qrUrl}
                alt={`Mã VietQR phóng to chuyển ${formatVnd(transfer.amount)} cho ${toName}`}
                width={260}
                height={260}
              />
            )}
          </div>
          <div className="amount-num" style={{ fontSize: '28px', fontWeight: 900 }}>
            {formatVnd(transfer.amount)}
          </div>
          <div className="mono-code" style={{ fontSize: '15px', fontWeight: 700 }}>
            {toMember?.accountNumber}
          </div>
        </div>
      </AnimatedModal>
    </article>
  );
}

export function GuestPayView({
  session,
  settlement,
  linkError,
  isPreview,
  onExitPreview,
  onCreateNew,
  onEditCopy,
  onNotify,
}: GuestPayViewProps) {
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [showDetails, setShowDetails] = useState(false);

  const colorMap = useMemo(
    () => buildMemberColorMap(session?.members ?? []),
    [session?.members],
  );

  useEffect(() => {
    if (session && session.members.length > 0) {
      const firstDebtor = settlement?.transfers[0]?.fromId;
      setSelectedMemberId(firstDebtor ?? session.members[0].id);
    }
  }, [session, settlement]);

  if (linkError || !session || !settlement) {
    return (
      <main className="container" style={{ paddingBlock: '48px', maxWidth: '640px' }}>
        <div className="card card-signature" style={{ textAlign: 'center' }}>
          <h1 className="section-heading">Liên kết chia tiền không hợp lệ</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            {linkError ?? 'Không tìm thấy dữ liệu buổi chia tiền từ liên kết này.'}
          </p>
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: '12px' }}
            onClick={onCreateNew}
          >
            Tạo nhóm chia tiền mới
          </button>
        </div>
      </main>
    );
  }

  const memberMap = new Map(session.members.map((m) => [m.id, m]));
  const selectedMember = memberMap.get(selectedMemberId);
  const myBalance = settlement.balances.find((b) => b.memberId === selectedMemberId);
  const myOutgoing = settlement.transfers.filter((t) => t.fromId === selectedMemberId);
  const myIncoming = settlement.transfers.filter((t) => t.toId === selectedMemberId);
  const myBreakdown = selectedMember
    ? getMemberExpenseBreakdown(session, selectedMember.id)
    : [];

  return (
    <main className="container" style={{ paddingBlock: '24px 48px', maxWidth: '700px' }}>
      {isPreview && onExitPreview && (
        <div style={{ marginBottom: '14px' }}>
          <button type="button" className="link-btn" onClick={onExitPreview}>
            &lt;- Quay lại chỉnh sửa
          </button>
        </div>
      )}

      <div className="card" style={{ marginBottom: '18px' }}>
        <div
          style={{
            fontSize: '12px',
            fontWeight: 700,
            color: 'var(--text-muted)',
            letterSpacing: '0.04em',
          }}
        >
          THANH TOÁN NHANH
        </div>
        <h1
          className="section-heading"
          style={{ fontSize: '30px', lineHeight: '36px', marginTop: '6px' }}
        >
          {session.title}
        </h1>
        <div
          style={{
            marginTop: '10px',
            display: 'flex',
            gap: '16px',
            flexWrap: 'wrap',
            fontSize: '14px',
            color: 'var(--text-secondary)',
          }}
        >
          <span>Ngày: {session.date || 'Hôm nay'}</span>
          <span>
            Tổng chi:{' '}
            <strong className="amount-num" style={{ color: 'var(--text-primary)' }}>
              {formatVnd(settlement.totalSpend)}
            </strong>
          </span>
          <span>
            Mỗi người:{' '}
            <strong className="amount-num" style={{ color: 'var(--text-primary)' }}>
              {formatVnd(settlement.averagePerPerson)}
            </strong>
          </span>
        </div>
      </div>

      <section className="card" style={{ marginBottom: '18px' }} aria-labelledby="who-are-you">
        <h2 id="who-are-you" className="section-heading" style={{ fontSize: '19px' }}>
          Bạn là ai trong nhóm?
        </h2>
        <p className="section-subheading" style={{ marginBottom: '12px' }}>
          Chọn tên của bạn để xem đúng phần tiền cần chuyển.
        </p>

        <motion.div
          className="identity-grid"
          variants={STAGGER_CONTAINER}
          initial="initial"
          animate="animate"
          role="group"
          aria-label="Chọn tên của bạn"
        >
          {session.members.map((m) => {
            const isSelected = selectedMemberId === m.id;
            const cStyle = memberColorVars(colorMap.get(m.id));
            const bal = settlement.balances.find((b) => b.memberId === m.id);
            const net = bal?.netBalance ?? 0;
            const metaText =
              net < 0
                ? `Trả ${formatVnd(Math.abs(net))}`
                : net > 0
                  ? `Nhận +${formatVnd(net)}`
                  : 'Đã cân bằng';

            return (
              <motion.button
                key={m.id}
                type="button"
                variants={STAGGER_ITEM}
                whileTap={{ scale: 0.97 }}
                className={`identity-card ${isSelected ? 'is-selected' : ''}`}
                aria-pressed={isSelected}
                onClick={() => setSelectedMemberId(m.id)}
              >
                {isSelected && (
                  <motion.span
                    className="identity-check"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={SPRING_POP}
                    aria-hidden="true"
                  >
                    <Check size={13} strokeWidth={3} />
                  </motion.span>
                )}

                <span
                  className="identity-avatar mc-avatar"
                  style={cStyle}
                  aria-hidden="true"
                >
                  {m.name.slice(0, 1).toUpperCase()}
                </span>

                <div>
                  <div className="identity-name mc-name" style={cStyle}>
                    {m.name}
                  </div>
                  <div className="identity-meta amount-num">{metaText}</div>
                </div>
              </motion.button>
            );
          })}
        </motion.div>
      </section>

      <AnimatePresence mode="wait">
        {selectedMember && (
          <motion.section
            key={selectedMember.id}
            className="workspace-stack"
            aria-label="Thông tin thanh toán của bạn"
            initial={{ opacity: 0, y: 8 }}
            animate={{
              opacity: 1,
              y: 0,
              transition: { duration: 0.24, ease: EASE_OUT_EXPO },
            }}
            exit={{
              opacity: 0,
              y: -6,
              transition: { duration: 0.16, ease: EASE_IN_FAST },
            }}
          >
            {myBalance && myBalance.netBalance > 0 && (
              <div className="card" style={{ textAlign: 'center' }}>
                <span className="status-pill status-positive">Được nhận lại</span>
                <div
                  className="amount-num"
                  style={{ fontSize: '34px', fontWeight: 900, marginTop: '8px' }}
                >
                  +{formatVnd(myBalance.netBalance)}
                </div>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>
                  {myIncoming.length > 0
                    ? `${myIncoming.map((t) => `${memberMap.get(t.fromId)?.name ?? ''} (${formatVnd(t.amount)})`).join(', ')} sẽ chuyển lại cho bạn.`
                    : 'Bạn không cần chuyển thêm khoản nào.'}
                </p>
              </div>
            )}

            {myOutgoing.length > 0 ? (
              <>
                {myBalance && myBalance.netBalance > 0 && (
                  <div className="field-label" style={{ paddingLeft: '4px' }}>
                    Bạn hoàn lại cho người ứng chung:
                  </div>
                )}
                {myOutgoing.map((tr) => (
                  <GuestTransferQr
                    key={tr.id}
                    sessionTitle={session.title}
                    transfer={tr}
                    fromName={selectedMember.name}
                    fromColorStyle={memberColorVars(colorMap.get(selectedMember.id))}
                    toMember={memberMap.get(tr.toId)}
                    toColorStyle={memberColorVars(colorMap.get(tr.toId))}
                    onNotify={onNotify}
                  />
                ))}
              </>
            ) : (
              (!myBalance || myBalance.netBalance <= 0) && (
                <div className="card" style={{ textAlign: 'center' }}>
                  <div style={{ fontWeight: 700 }}>
                    {selectedMember.name} đã cân bằng, không cần chuyển thêm.
                  </div>
                </div>
              )
            )}
          </motion.section>
        )}
      </AnimatePresence>

      <div className="card" style={{ marginTop: '18px' }}>
        <button
          type="button"
          className="btn btn-ghost"
          style={{ width: '100%', justifyContent: 'space-between', paddingInline: '6px' }}
          aria-expanded={showDetails}
          onClick={() => setShowDetails((prev) => !prev)}
        >
          <span>
            Vì sao là con số này? (Chi tiết {session.expenses.length} khoản)
          </span>
          {showDetails ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>

        <AnimatePresence initial={false}>
          {showDetails && (
            <motion.div
              key="guest-breakdown"
              variants={DRAWER_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
              style={{ marginTop: '12px' }}
            >
              {myBalance && (
                <div className="breakdown-summary">
                  <div className="breakdown-stat">
                    <div className="breakdown-stat-label">Đã ứng</div>
                    <div className="breakdown-stat-value amount-num">
                      {formatVnd(myBalance.totalPaid)}
                    </div>
                  </div>
                  <div className="breakdown-stat">
                    <div className="breakdown-stat-label">Phần của bạn</div>
                    <div className="breakdown-stat-value amount-num">
                      {formatVnd(myBalance.totalOwed)}
                    </div>
                  </div>
                  <div className="breakdown-stat">
                    <div className="breakdown-stat-label">Chênh lệch</div>
                    <div
                      className="breakdown-stat-value amount-num"
                      style={{
                        color:
                          myBalance.netBalance > 0
                            ? 'var(--positive)'
                            : myBalance.netBalance < 0
                              ? 'var(--negative)'
                              : 'var(--text-primary)',
                      }}
                    >
                      {myBalance.netBalance > 0 ? '+' : ''}
                      {formatVnd(myBalance.netBalance)}
                    </div>
                  </div>
                </div>
              )}

              {myBreakdown.map((item) => (
                <div key={item.expenseId} className="flat-row">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      gap: '10px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700 }}>{item.title}</div>
                      <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                        {item.paidByName} trả tổng{' '}
                        <span className="amount-num">{formatVnd(item.expenseTotal)}</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      {item.participated ? (
                        <div className="amount-num" style={{ fontWeight: 700, fontSize: '14px' }}>
                          Phần của bạn: {formatVnd(item.memberShare)}
                        </div>
                      ) : (
                        <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                          Không tham gia · 0đ
                        </div>
                      )}
                      {item.memberPaid > 0 && (
                        <div
                          className="amount-num"
                          style={{ fontSize: '12px', color: 'var(--positive)', fontWeight: 700 }}
                        >
                          Bạn đã ứng {formatVnd(item.memberPaid)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="chip-row" style={{ marginTop: '22px', justifyContent: 'center' }}>
        <button type="button" className="btn btn-primary" onClick={onCreateNew}>
          Tạo nhóm mới của bạn
        </button>

        <button
          type="button"
          className="btn btn-outline"
          onClick={() => onEditCopy(session)}
        >
          Mở bản sao để chỉnh sửa
        </button>
      </div>
    </main>
  );
}
