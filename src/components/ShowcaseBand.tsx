import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { findBankByBin } from '../data/banks';
import { EASE_IN_FAST, EASE_OUT_EXPO, SPRING_CRISP } from '../lib/motion';
import type { SettlementResult } from '../lib/settlement';
import {
  buildVietQrPayload,
  formatVnd,
  generateVietQrDataUrl,
  sanitizeMemo,
} from '../lib/vietqr';
import type { SplitSession } from '../types/split';

interface ShowcaseBandProps {
  session: SplitSession;
  settlement: SettlementResult;
  isPro: boolean;
  onOpenPro: () => void;
}

export function ShowcaseBand({
  session,
  settlement,
  isPro,
  onOpenPro,
}: ShowcaseBandProps) {
  const [selectedId, setSelectedId] = useState<string>(() => {
    return settlement.transfers[0]?.fromId ?? session.members[0]?.id ?? '';
  });
  const [qrUrl, setQrUrl] = useState<string>('');

  useEffect(() => {
    const exists = session.members.some((m) => m.id === selectedId);
    if (!exists) {
      setSelectedId(settlement.transfers[0]?.fromId ?? session.members[0]?.id ?? '');
    }
  }, [session.members, settlement.transfers, selectedId]);

  const memberMap = new Map(session.members.map((m) => [m.id, m]));
  const selectedMember = memberMap.get(selectedId);
  const firstOutgoing = settlement.transfers.find((t) => t.fromId === selectedId);
  const myBalance = settlement.balances.find((b) => b.memberId === selectedId);
  const receiver = firstOutgoing ? memberMap.get(firstOutgoing.toId) : undefined;
  const receiverBank = findBankByBin(receiver?.bankBin);

  useEffect(() => {
    let active = true;
    if (!firstOutgoing || !receiverBank || !receiver?.accountNumber) {
      setQrUrl('');
      return;
    }
    try {
      const payload = buildVietQrPayload({
        bankBin: receiverBank.bin,
        accountNumber: receiver.accountNumber,
        amount: firstOutgoing.amount,
        memo: sanitizeMemo(
          `CHIAQR ${session.title} ${selectedMember?.name ?? ''} TRA ${receiver.name}`,
          50,
        ),
      });
      generateVietQrDataUrl(payload, 180).then((url) => {
        if (active) setQrUrl(url);
      });
    } catch {
      if (active) setQrUrl('');
    }
    return () => {
      active = false;
    };
  }, [
    firstOutgoing,
    receiverBank,
    receiver?.accountNumber,
    receiver?.name,
    selectedMember?.name,
    session.title,
  ]);

  let labelText = 'Đã cân bằng';
  let amountText = '0đ';
  let subText = 'Không cần chuyển thêm';

  if (firstOutgoing && receiver) {
    labelText = `Chuyển cho ${receiver.name}`;
    amountText = formatVnd(firstOutgoing.amount);
    subText =
      receiverBank && receiver.accountNumber
        ? `${receiverBank.code} · ${receiver.accountNumber}`
        : `${receiver.name} chưa gắn STK`;
  } else if (myBalance && myBalance.netBalance > 0) {
    labelText = 'Được nhận lại';
    amountText = `+${formatVnd(myBalance.netBalance)}`;
    subText = 'Không cần chuyển thêm';
  }

  return (
    <section className="showcase-band" aria-labelledby="showcase-heading">
      <div className="container showcase-grid">
        <div className="phone-frame" aria-label="Minh họa màn hình bạn bè mở link Zalo">
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--accent-primary)' }}>
            BẠN LÀ AI TRONG NHÓM?
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {session.members.slice(0, 8).map((m) => (
              <button
                key={m.id}
                type="button"
                className={`guest-chip ${selectedId === m.id ? 'is-active' : ''}`}
                onClick={() => setSelectedId(m.id)}
              >
                {selectedId === m.id && (
                  <motion.span
                    layoutId="showcase-guest-pill"
                    className="sliding-pill guest-chip-pill"
                    transition={SPRING_CRISP}
                    aria-hidden="true"
                  />
                )}
                {m.name}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={selectedId}
              initial={{ opacity: 0, y: 6 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: 0.22, ease: EASE_OUT_EXPO },
              }}
              exit={{
                opacity: 0,
                y: -4,
                transition: { duration: 0.14, ease: EASE_IN_FAST },
              }}
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '18px',
                padding: '18px',
                textAlign: 'center',
                display: 'grid',
                gap: '10px',
                justifyItems: 'center',
              }}
            >
              <div style={{ fontSize: '14px', color: 'var(--text-on-showcase-muted)' }}>
                {labelText} {selectedMember ? `(${selectedMember.name})` : ''}
              </div>
              <div
                className="amount-num"
                style={{ fontSize: '32px', fontWeight: 900, color: 'var(--text-on-showcase)' }}
              >
                {amountText}
              </div>
              {qrUrl && (
                <div className="qr-frame">
                  <img
                    src={qrUrl}
                    alt={`VietQR cho ${selectedMember?.name ?? ''}`}
                    width={128}
                    height={128}
                  />
                </div>
              )}
              <div className="mono-code" style={{ fontSize: '13px', color: 'var(--accent-primary)' }}>
                {subText}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div>
          <h2
            id="showcase-heading"
            style={{
              margin: 0,
              fontSize: 'clamp(28px, 3.5vw, 42px)',
              fontWeight: 900,
              lineHeight: 1.15,
              letterSpacing: '-0.025em',
            }}
          >
            Mở link trong Zalo là quét được ngay.
          </h2>
          <p
            style={{
              margin: '16px 0 0',
              fontSize: '17px',
              lineHeight: '27px',
              color: 'var(--text-on-showcase-muted)',
              maxWidth: '46ch',
            }}
          >
            Toàn bộ dữ liệu buổi đi chơi được nén thẳng vào đường dẫn. Bạn bè chạm đúng tên
            mình, quét mã VietQR điền sẵn số tiền và nội dung, không cần cài thêm ứng dụng.
          </p>

          <div
            style={{
              marginTop: '28px',
              paddingTop: '20px',
              borderTop: '1px solid rgba(255, 255, 255, 0.14)',
              fontSize: '14px',
              color: 'var(--text-on-showcase-muted)',
              display: 'grid',
              gap: '12px',
              justifyItems: 'start',
            }}
          >
            <div>
              <strong style={{ color: 'var(--accent-primary)' }}>
                ChiaQR Pro (49.000đ trọn đời)
              </strong>
              : Lưu không giới hạn đội Pickleball / văn phòng, ảnh PNG bỏ watermark, và tách
              VAT / Phí phục vụ / Tip.
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenPro}>
              {isPro ? 'Đã kích hoạt ChiaQR Pro' : 'Mở khóa Pro 49.000đ'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
