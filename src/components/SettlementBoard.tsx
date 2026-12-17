import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowsClockwise,
  BellRinging,
  ChatCircleText,
  Check,
  CheckCircle,
  Copy,
  DeviceMobile,
  DownloadSimple,
  Image,
  PaperPlaneTilt,
} from '@phosphor-icons/react';
import { findBankByBin } from '../data/banks';
import { getPreferredPayAppId } from '../lib/bankDeeplink';
import { downloadTransferQrCardPng } from '../lib/export';
import { buildMemberColorMap, memberColorVars } from '../lib/memberColors';
import { DRAWER_VARIANTS, EASE_OUT_EXPO } from '../lib/motion';
import { BankAppPayModal } from './BankAppPayModal';
import type { SettlementResult } from '../lib/settlement';
import {
  buildVietQrPayload,
  formatVnd,
  generateVietQrDataUrl,
  sanitizeMemo,
} from '../lib/vietqr';
import type { Member, SplitSession, Transfer } from '../types/split';
import { AnimatedVnd } from './AnimatedVnd';
import { BankLogo } from './BankPickerField';
import { SelectField } from './SelectField';

interface SettlementBoardProps {
  session: SplitSession;
  settlement: SettlementResult;
  calcRunId: number;
  isCalculating: boolean;
  calcStepIndex: number;
  onTriggerCalculate: () => void;
  onTogglePaid: (transferId: string) => void;
  onChangeHub: (memberId: string) => void;
  onFocusMemberBank: (memberId: string) => void;
  onCopyZaloText: () => void;
  onCopyUnpaidReminder: () => void;
  onSharePaymentLink: () => void;
  onOpenZaloCard: () => void;
  onNotify: (msg: string) => void;
}

interface TransferQrSpotlightProps {
  sessionTitle: string;
  transfer: Transfer;
  fromMember?: Member;
  toMember?: Member;
  onFocusMemberBank: (memberId: string) => void;
  onNotify: (msg: string) => void;
}

function TransferQrSpotlight({
  sessionTitle,
  transfer,
  fromMember,
  toMember,
  onFocusMemberBank,
  onNotify,
}: TransferQrSpotlightProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<'stk' | 'memo' | null>(null);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [preferredAppId, setPreferredAppId] = useState<string | null>(() =>
    getPreferredPayAppId(),
  );

  const bank = findBankByBin(toMember?.bankBin);
  const hasBank = Boolean(bank && toMember?.accountNumber?.trim());
  const fromName = fromMember?.name ?? 'Bạn';
  const toName = toMember?.name ?? 'Bạn';
  const memo = sanitizeMemo(`CHIAQR ${sessionTitle} ${fromName} TRA ${toName}`, 50);

  useEffect(() => {
    if (!copiedKey) return;
    const timer = window.setTimeout(() => setCopiedKey(null), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedKey]);

  useEffect(() => {
    let active = true;
    if (!hasBank || !bank || !toMember?.accountNumber) {
      setQrDataUrl('');
      setQrError(null);
      return;
    }
    try {
      const payload = buildVietQrPayload({
        bankBin: bank.bin,
        accountNumber: toMember.accountNumber,
        amount: transfer.amount,
        memo,
      });
      generateVietQrDataUrl(payload, 220)
        .then((url) => {
          if (active) {
            setQrDataUrl(url);
            setQrError(null);
          }
        })
        .catch(() => {
          if (active) setQrError('Không tạo được mã QR.');
        });
    } catch {
      setQrError('Thông tin ngân hàng chưa hợp lệ.');
    }
    return () => {
      active = false;
    };
  }, [hasBank, bank, toMember?.accountNumber, transfer.amount, memo]);

  const copyText = async (key: 'stk' | 'memo', text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify(`Đã sao chép ${label}.`);
    } catch {
      onNotify('Trình duyệt không cho phép sao chép tự động.');
    }
  };

  const handleDownloadQr = async () => {
    if (!qrDataUrl || !bank || !toMember?.accountNumber) return;
    try {
      await downloadTransferQrCardPng({
        qrDataUrl,
        fromName,
        toName,
        bankCode: bank.code,
        accountNumber: toMember.accountNumber,
        accountName: toMember.accountName,
        amount: transfer.amount,
        memo,
        filename: `ChiaQR-${sanitizeMemo(fromName)}-${sanitizeMemo(toName)}.png`,
      });
      onNotify('Đã tải ảnh VietQR.');
    } catch {
      onNotify('Không thể tải ảnh QR lúc này.');
    }
  };

  if (!hasBank || !bank || !toMember?.accountNumber) {
    return (
      <div
        className="status-pill status-warning"
        style={{
          marginTop: '12px',
          borderRadius: '12px',
          padding: '12px 14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <span>
          <strong>{toName}</strong> chưa có số tài khoản để tạo mã VietQR.
        </span>
        {toMember && (
          <button
            type="button"
            onClick={() => onFocusMemberBank(toMember.id)}
            style={{
              border: 'none',
              background: 'none',
              padding: 0,
              color: 'inherit',
              fontWeight: 700,
              textDecoration: 'underline',
            }}
          >
            Nhập STK của {toName}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="qr-spotlight">
      <div className="qr-spotlight-left">
        <div className="qr-frame" style={{ width: '140px', height: '140px' }}>
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`Mã VietQR chuyển ${formatVnd(transfer.amount)} cho ${toName}`}
              width={124}
              height={124}
            />
          ) : (
            <span style={{ fontSize: '12px', color: '#454745' }}>
              {qrError ?? 'Đang tạo QR...'}
            </span>
          )}
        </div>

        <button
          type="button"
          className="action-chip-btn"
          style={{ width: '100%' }}
          onClick={handleDownloadQr}
          disabled={!qrDataUrl}
        >
          <DownloadSimple size={15} weight="bold" aria-hidden="true" />
          Tải QR
        </button>
      </div>

      <div className="qr-spotlight-right">
        <div className="qr-spotlight-bank">
          <BankLogo bank={bank} size="sm" />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '14px', fontWeight: 700, lineHeight: 1.2 }}>
              {bank.code === bank.shortName
                ? bank.shortName
                : `${bank.code} · ${bank.shortName}`}
            </div>
            {toMember.accountName && (
              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                  marginTop: '2px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {toMember.accountName.toUpperCase()}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          className={`qr-copy-tile ${copiedKey === 'stk' ? 'is-copied' : ''}`}
          title="Chạm để sao chép số tài khoản"
          onClick={() => copyText('stk', toMember.accountNumber ?? '', 'số tài khoản')}
        >
          <div style={{ minWidth: 0 }}>
            <div className="qr-copy-tile-label">Số tài khoản</div>
            <div className="mono-code" style={{ fontSize: '15px', fontWeight: 700 }}>
              {toMember.accountNumber}
            </div>
          </div>
          {copiedKey === 'stk' ? (
            <Check size={15} weight="bold" aria-hidden="true" />
          ) : (
            <Copy size={15} aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          className={`qr-copy-tile ${copiedKey === 'memo' ? 'is-copied' : ''}`}
          title="Chạm để sao chép nội dung chuyển khoản"
          onClick={() => copyText('memo', memo, 'nội dung CK')}
        >
          <div style={{ minWidth: 0 }}>
            <div className="qr-copy-tile-label">Nội dung CK</div>
            <div
              className="mono-code"
              style={{ fontSize: '12px', fontWeight: 600, wordBreak: 'break-word' }}
            >
              {memo}
            </div>
          </div>
          {copiedKey === 'memo' ? (
            <Check size={15} weight="bold" style={{ flexShrink: 0 }} aria-hidden="true" />
          ) : (
            <Copy size={15} style={{ flexShrink: 0 }} aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          style={{ width: '100%', borderRadius: '12px', minHeight: '42px' }}
          onClick={() => setPayModalOpen(true)}
        >
          <DeviceMobile size={16} weight="duotone" aria-hidden="true" />
          Mở app ngân hàng thanh toán
        </button>
      </div>

      <BankAppPayModal
        open={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        toName={toName}
        bankLabel={bank.shortName}
        recipientBankBin={bank.bin}
        accountNumber={toMember.accountNumber ?? ''}
        accountName={toMember.accountName}
        amount={transfer.amount}
        memo={memo}
        qrDataUrl={qrDataUrl}
        fromName={fromName}
        bankCode={bank.code}
        preferredAppId={preferredAppId}
        onSelectApp={(app) => setPreferredAppId(app.appId)}
        onNotify={onNotify}
      />
    </div>
  );
}

export function SettlementBoard({
  session,
  settlement,
  calcRunId,
  isCalculating,
  calcStepIndex,
  onTriggerCalculate,
  onTogglePaid,
  onChangeHub,
  onFocusMemberBank,
  onCopyZaloText,
  onCopyUnpaidReminder,
  onSharePaymentLink,
  onOpenZaloCard,
  onNotify,
}: SettlementBoardProps) {
  const [activeTransferId, setActiveTransferId] = useState<string | null>(null);

  useEffect(() => {
    if (settlement.transfers.length === 0) {
      setActiveTransferId(null);
      return;
    }
    const stillExists = settlement.transfers.some((t) => t.id === activeTransferId);
    if (!stillExists) {
      const firstUnpaid = settlement.transfers.find((t) => !t.paid);
      setActiveTransferId((firstUnpaid ?? settlement.transfers[0]).id);
    }
  }, [settlement.transfers, activeTransferId]);

  const memberMap = new Map(session.members.map((m) => [m.id, m]));
  const colorMap = useMemo(() => buildMemberColorMap(session.members), [session.members]);
  const hubName =
    (settlement.hubMemberId && memberMap.get(settlement.hubMemberId)?.name) || '';
  const collectTransfers = settlement.transfers.filter((t) => t.kind !== 'reimburse');
  const reimburseTransfers = settlement.transfers.filter((t) => t.kind === 'reimburse');
  const totalCount = settlement.transfers.length;
  const paidTransfers = settlement.transfers.filter((t) => t.paid);
  const paidCount = paidTransfers.length;
  const unpaidCount = totalCount - paidCount;
  const totalAmount = settlement.transfers.reduce((sum, t) => sum + t.amount, 0);
  const paidAmount = paidTransfers.reduce((sum, t) => sum + t.amount, 0);
  const progressRatio = totalAmount > 0 ? paidAmount / totalAmount : totalCount > 0 ? paidCount / totalCount : 0;

  const renderTransferRow = (tr: Transfer, index: number, subtitle?: string) => {
    const fromMember = memberMap.get(tr.fromId);
    const toMember = memberMap.get(tr.toId);
    const fromName = fromMember?.name ?? 'Bạn';
    const toName = toMember?.name ?? 'Bạn';
    const isActive = activeTransferId === tr.id;

    return (
      <article
        key={`${tr.id}-${calcRunId}`}
        className={`flat-row ${calcRunId > 0 ? 'transfer-reveal' : ''}`}
        style={{
          opacity: tr.paid ? 0.65 : 1,
          animationDelay: calcRunId > 0 ? `${index * 65}ms` : undefined,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTransferId(isActive ? null : tr.id)}
            style={{
              border: 'none',
              background: 'none',
              padding: 0,
              textAlign: 'left',
              flex: 1,
            }}
          >
            {subtitle && (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '2px' }}>
                {subtitle}
              </div>
            )}
            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              {fromName} -&gt; {toName}
            </div>
            <AnimatedVnd
              amount={tr.amount}
              animateFromZeroKey={calcRunId}
              delayMs={index * 70}
              durationMs={560}
              style={{
                display: 'inline-block',
                fontSize: isActive ? '24px' : '20px',
                fontWeight: isActive ? 900 : 800,
                color: tr.paid ? 'var(--positive)' : 'var(--text-primary)',
              }}
            />
          </button>

          <button
            type="button"
            className={`paid-pill ${tr.paid ? 'is-paid' : ''}`}
            onClick={() => onTogglePaid(tr.id)}
          >
            <CheckCircle
              size={15}
              weight={tr.paid ? 'fill' : 'regular'}
              aria-hidden="true"
            />
            {tr.paid ? 'Đã chuyển' : 'Đánh dấu đã chuyển'}
          </button>
        </div>

        <AnimatePresence initial={false}>
          {isActive && (
            <motion.div
              key={`qr-${tr.id}`}
              variants={DRAWER_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <TransferQrSpotlight
                sessionTitle={session.title}
                transfer={tr}
                fromMember={fromMember}
                toMember={toMember}
                onFocusMemberBank={onFocusMemberBank}
                onNotify={onNotify}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </article>
    );
  };

  const calcSteps = [
    `Đang tổng hợp ${session.expenses.length} khoản chi...`,
    `Đang cân đối số dư ${session.members.length} thành viên...`,
    `Đang gom về 1 người nhận tối ưu...`,
  ];
  const calcProgress = calcStepIndex === 0 ? 35 : calcStepIndex === 1 ? 72 : 100;

  const hasExpenses = session.expenses.length > 0;

  return (
    <section
      id="settlement-section"
      className="workspace-panel workspace-panel-sticky"
      aria-labelledby="settlement-heading"
    >
      <div className="block-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span className="step-num" aria-hidden="true">3</span>
            <h2 id="settlement-heading" className="block-title">
              {!hasExpenses
                ? 'Thanh toán'
                : settlement.transfers.length === 0
                  ? 'Không cần chuyển khoản'
                  : `${settlement.transfers.length} lượt chuyển khoản`}
            </h2>
          </div>
          {hasExpenses && (
            <p className="section-subheading" style={{ marginTop: '6px' }}>
              {settlement.hubMemberId
                ? `Gom về 1 người nhận: ${hubName}${
                    reimburseTransfers.length > 0
                      ? `, sau đó ${hubName} hoàn lại cho ${reimburseTransfers.length} người ứng chung`
                      : ''
                  }.`
                : 'Tối ưu để giảm tối đa số người nhận tiền.'}
            </p>
          )}
        </div>

        {hasExpenses && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="action-chip-btn"
              disabled={isCalculating}
              onClick={onTriggerCalculate}
            >
              <ArrowsClockwise size={15} weight="bold" aria-hidden="true" />
              {isCalculating ? 'Đang tính...' : 'Tính lại'}
            </button>

            {settlement.creditorIds.length > 1 && settlement.hubMemberId && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <label htmlFor="hub-select" className="field-label">
                  Đầu mối:
                </label>
                <SelectField
                  id="hub-select"
                  value={settlement.hubMemberId}
                  options={settlement.creditorIds.map((id) => ({
                    value: id,
                    label: memberMap.get(id)?.name ?? id,
                    avatarStyle: memberColorVars(colorMap.get(id)),
                  }))}
                  onChange={onChangeHub}
                  compact
                  showAvatar
                />
              </div>
            )}
          </div>
        )}
      </div>

      <AnimatePresence initial={false}>
        {isCalculating && (
          <motion.div
            key="calc-stage"
            variants={DRAWER_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            className="calc-stage"
            role="status"
            aria-live="polite"
          >
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {calcSteps[Math.min(calcStepIndex, calcSteps.length - 1)]}
            </div>
            <div className="calc-progress-track">
              <div className="calc-progress-bar" style={{ width: `${calcProgress}%` }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!isCalculating && calcRunId > 0 && settlement.transfers.length > 0 && (
        <div style={{ marginBottom: '12px' }}>
          <span className="status-pill status-positive">
            Đã tính xong · Tối ưu 1 người nhận
          </span>
        </div>
      )}

      {hasExpenses && (settlement.balances.length > 0 || settlement.transfers.length > 0) && (
        <div className="settlement-summary-card">
          {settlement.transfers.length > 0 && (
            <div className="collection-meter" aria-label="Tiến độ thu tiền">
              <div className="collection-meter-head">
                <div>
                  <div className="collection-meter-eyebrow">Tiến độ thu tiền</div>
                  <div className="collection-meter-figure">
                    <span
                      className={`collection-meter-paid amount-num ${
                        paidCount === totalCount ? 'is-complete' : ''
                      }`}
                    >
                      {formatVnd(paidAmount)}
                    </span>
                    <span className="collection-meter-total amount-num">
                      / {formatVnd(totalAmount)}
                    </span>
                  </div>
                </div>
                <span
                  className={`collection-count-pill ${
                    paidCount === totalCount ? 'is-complete' : ''
                  }`}
                >
                  {paidCount === totalCount ? (
                    <>
                      <CheckCircle size={14} weight="fill" aria-hidden="true" />
                      Hoàn tất
                    </>
                  ) : (
                    `${paidCount}/${totalCount} lượt`
                  )}
                </span>
              </div>

              {totalCount <= 8 ? (
                <div className="collection-segments" aria-hidden="true">
                  {Array.from({ length: totalCount }, (_, index) => {
                    const filled = index < paidCount;
                    return (
                      <div key={index} className="collection-segment">
                        <motion.div
                          className={`collection-segment-fill ${
                            paidCount === totalCount ? 'is-complete' : ''
                          }`}
                          initial={false}
                          animate={{ scaleX: filled ? 1 : 0 }}
                          transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                        />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="collection-progress-track">
                  <motion.div
                    className="collection-progress-fill"
                    initial={false}
                    animate={{ scaleX: progressRatio }}
                    transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
                    style={{
                      backgroundColor:
                        paidCount === totalCount ? 'var(--positive)' : 'var(--accent-primary)',
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {settlement.balances.length > 0 && (
            <div className="balance-grid" aria-label="Chênh lệch từng thành viên">
              {settlement.balances.map((b, idx) => {
                const name = memberMap.get(b.memberId)?.name ?? 'Bạn';
                const colorStyle = memberColorVars(colorMap.get(b.memberId));
                const isPos = b.netBalance > 0;
                const isNeg = b.netBalance < 0;
                const matchingTransfer =
                  settlement.transfers.find((tr) => tr.fromId === b.memberId && !tr.paid) ??
                  settlement.transfers.find((tr) => tr.fromId === b.memberId);

                const content = (
                  <>
                    <span className="balance-tile-person">
                      <span
                        className="balance-tile-avatar mc-avatar"
                        style={colorStyle}
                        aria-hidden="true"
                      >
                        {name.trim().charAt(0).toUpperCase() || '?'}
                      </span>
                      <span className="balance-tile-name mc-name" style={colorStyle}>
                        {name}
                      </span>
                    </span>
                    <AnimatedVnd
                      amount={b.netBalance}
                      prefix={isPos ? '+' : ''}
                      animateFromZeroKey={calcRunId}
                      delayMs={idx * 45}
                      durationMs={480}
                      className="balance-tile-amount"
                      style={{
                        color: isPos
                          ? 'var(--positive)'
                          : isNeg
                            ? 'var(--negative)'
                            : 'var(--text-muted)',
                      }}
                    />
                  </>
                );

                if (matchingTransfer) {
                  return (
                    <button
                      key={b.memberId}
                      type="button"
                      className="balance-tile is-interactive"
                      title={`Xem mã VietQR của ${name}`}
                      onClick={() => setActiveTransferId(matchingTransfer.id)}
                    >
                      {content}
                    </button>
                  );
                }

                return (
                  <div key={b.memberId} className="balance-tile">
                    {content}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {!hasExpenses ? (
        <div className="workspace-empty-box">
          <p style={{ margin: 0, fontWeight: 700 }}>
            Chưa có khoản chuyển nào.
          </p>
          <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.6, color: 'var(--text-secondary)', maxWidth: '40ch' }}>
            Kết quả chia tiền và mã VietQR sẽ tự hiện ở đây sau khi bạn nhập khoản chi đầu tiên.
          </p>
        </div>
      ) : settlement.transfers.length === 0 ? (
        <div className="workspace-empty-box">
          <p style={{ margin: 0, fontWeight: 700 }}>
            Cả nhóm đã cân bằng, không cần chuyển thêm.
          </p>
        </div>
      ) : (
        <div style={{ opacity: isCalculating ? 0.4 : 1, transition: 'opacity 180ms ease' }}>
          {collectTransfers.map((tr, idx) => renderTransferRow(tr, idx))}
          {reimburseTransfers.map((tr, idx) =>
            renderTransferRow(
              tr,
              collectTransfers.length + idx,
              `${hubName} hoàn lại người ứng chung`,
            ),
          )}
        </div>
      )}

      {hasExpenses && (
        <div className="settlement-panel-footer">
          <motion.button
            type="button"
            className="btn btn-primary settlement-primary-cta"
            whileTap={{ scale: 0.98 }}
            disabled={settlement.transfers.length === 0}
            onClick={onSharePaymentLink}
          >
            <PaperPlaneTilt size={16} weight="bold" aria-hidden="true" />
            Gửi link đóng tiền
          </motion.button>

          <div className="settlement-secondary-grid">
            <button type="button" className="action-chip-btn" onClick={onOpenZaloCard}>
              <Image size={16} weight="duotone" aria-hidden="true" />
              Xuất ảnh PNG
            </button>
            <button type="button" className="action-chip-btn" onClick={onCopyZaloText}>
              <ChatCircleText size={16} weight="duotone" aria-hidden="true" />
              Copy tin Zalo
            </button>
            {unpaidCount > 0 && (
              <button type="button" className="action-chip-btn" onClick={onCopyUnpaidReminder}>
                <BellRinging size={16} weight="duotone" aria-hidden="true" />
                Nhắc ({unpaidCount})
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
