import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Building2, Check, ChevronDown, Search, X } from 'lucide-react';
import {
  findBankByBin,
  searchBanks,
  VIETNAM_BANKS,
  type BankInfo,
} from '../data/banks';
import { SPRING_POP } from '../lib/motion';
import { AnimatedModal } from './AnimatedModal';

interface BankLogoProps {
  bank: BankInfo;
  size?: 'sm' | 'md' | 'lg';
}

export function BankLogo({ bank, size = 'md' }: BankLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span className={`bank-logo-box bank-logo-${size}`}>
      {!imgFailed ? (
        <img
          src={bank.logo}
          alt={bank.shortName}
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span
          className="bank-logo-fallback"
          style={{ backgroundColor: bank.brandColor }}
        >
          {bank.code}
        </span>
      )}
    </span>
  );
}

interface BankPickerFieldProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (bankBin: string) => void;
  placeholder?: string;
}

export function BankPickerField({
  id,
  label = 'Ngân hàng / Ví nhận',
  value,
  onChange,
  placeholder = 'Chọn ngân hàng hoặc ví MoMo, ZaloPay...',
}: BankPickerFieldProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedBank = findBankByBin(value);
  const ewallets = VIETNAM_BANKS.filter((b) => b.kind === 'ewallet');
  const popularBanks = VIETNAM_BANKS.filter((b) => b.popular && b.kind !== 'ewallet');
  const filteredBanks = searchBanks(query);
  const isSearching = query.trim().length > 0;

  useEffect(() => {
    if (!open) return;
    const isDesktop =
      typeof window !== 'undefined' &&
      window.innerWidth >= 768 &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isDesktop) return;
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open]);

  const handleSelect = (bin: string) => {
    onChange(bin);
    setOpen(false);
    setQuery('');
  };

  return (
    <div className="field-group">
      {label && (
        <label htmlFor={id} className="field-label">
          {label}
        </label>
      )}

      <button
        id={id}
        type="button"
        className={`bank-picker-trigger ${selectedBank ? 'has-value' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span className="bank-picker-trigger-main">
          {selectedBank ? (
            <>
              <BankLogo bank={selectedBank} size="sm" />
              <span className="bank-picker-trigger-text">
                <strong>{selectedBank.shortName}</strong>
                <span className="bank-code-tag">{selectedBank.code}</span>
              </span>
            </>
          ) : (
            <>
              <span className="bank-picker-placeholder-icon" aria-hidden="true">
                <Building2 size={18} />
              </span>
              <span className="bank-picker-placeholder">{placeholder}</span>
            </>
          )}
        </span>
        <ChevronDown size={17} className="bank-picker-chevron" aria-hidden="true" />
      </button>

      <AnimatedModal
        open={open}
        onClose={() => {
          setOpen(false);
          setQuery('');
        }}
        ariaLabel="Chọn ngân hàng và ví điện tử nhận"
        className="modal-card bank-picker-modal"
      >
        <div className="modal-header" style={{ marginBottom: '12px' }}>
          <div>
            <h2 className="section-heading" style={{ fontSize: '20px' }}>
              Chọn ngân hàng &amp; ví điện tử
            </h2>
            <p className="section-subheading">
              Chạm vào logo ngân hàng hoặc ví MoMo, ZaloPay để điền chuẩn mã VietQR.
            </p>
          </div>
          <button
            type="button"
            className="link-btn"
            aria-label="Đóng chọn ngân hàng"
            onClick={() => {
              setOpen(false);
              setQuery('');
            }}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="bank-search-wrap">
          <Search size={16} className="bank-search-icon" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="text"
            className="text-input bank-search-input"
            placeholder="Tìm ngân hàng hoặc ví (VCB, MB, MoMo, ZaloPay...)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="bank-search-clear"
              aria-label="Xóa từ khóa tìm ngân hàng"
              onClick={() => setQuery('')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="bank-picker-scroll">
          {!isSearching && ewallets.length > 0 && (
            <div>
              <div className="field-label" style={{ marginBottom: '8px' }}>
                Ví điện tử (MoMo, ZaloPay)
              </div>
              <div className="bank-popular-grid">
                {ewallets.map((bank) => {
                  const isSelected = value === bank.bin;
                  return (
                    <motion.button
                      key={bank.bin}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      className={`bank-popular-card ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => handleSelect(bank.bin)}
                    >
                      {isSelected && (
                        <motion.span
                          className="identity-check"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={SPRING_POP}
                          aria-hidden="true"
                        >
                          <Check size={12} strokeWidth={3} />
                        </motion.span>
                      )}
                      <BankLogo bank={bank} size="lg" />
                      <span className="bank-popular-name">{bank.shortName}</span>
                      <span className="bank-popular-code">{bank.code}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          {!isSearching && (
            <div>
              <div className="field-label" style={{ marginBottom: '8px' }}>
                Ngân hàng phổ biến
              </div>
              <div className="bank-popular-grid">
                {popularBanks.map((bank) => {
                  const isSelected = value === bank.bin;
                  return (
                    <motion.button
                      key={bank.bin}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      className={`bank-popular-card ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => handleSelect(bank.bin)}
                    >
                      {isSelected && (
                        <motion.span
                          className="identity-check"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={SPRING_POP}
                          aria-hidden="true"
                        >
                          <Check size={12} strokeWidth={3} />
                        </motion.span>
                      )}
                      <BankLogo bank={bank} size="lg" />
                      <span className="bank-popular-name">{bank.shortName}</span>
                      <span className="bank-popular-code">{bank.code}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <div className="field-label" style={{ marginBottom: '8px' }}>
              {isSearching
                ? `Kết quả tìm kiếm (${filteredBanks.length})`
                : `Tất cả ngân hàng & ví (${VIETNAM_BANKS.length})`}
            </div>
            {filteredBanks.length === 0 ? (
              <div className="inset-drawer" style={{ marginTop: 0, textAlign: 'center' }}>
                <div style={{ fontWeight: 700 }}>Không tìm thấy ngân hàng hoặc ví phù hợp</div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Thử tìm theo tên như VCB, TCB, MB, MoMo hoặc ZaloPay.
                </div>
              </div>
            ) : (
              <div className="bank-list-grid">
                {filteredBanks.map((bank) => {
                  const isSelected = value === bank.bin;
                  return (
                    <button
                      key={bank.bin}
                      type="button"
                      className={`bank-list-item ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => handleSelect(bank.bin)}
                    >
                      <BankLogo bank={bank} size="md" />
                      <span className="bank-list-info">
                        <span className="bank-list-title">
                          <strong>{bank.shortName}</strong>
                          <span className="bank-code-tag">{bank.code}</span>
                        </span>
                        <span className="bank-list-fullname">{bank.name}</span>
                      </span>
                      {isSelected && (
                        <Check
                          size={17}
                          strokeWidth={2.5}
                          className="bank-list-check"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {selectedBank && (
          <div
            style={{
              marginTop: '12px',
              paddingTop: '10px',
              borderTop: '1px solid var(--border-hairline)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Đang chọn: <strong style={{ color: 'var(--text-primary)' }}>{selectedBank.shortName}</strong>
            </span>
            <button
              type="button"
              className="link-btn link-btn-danger"
              onClick={() => handleSelect('')}
            >
              Bỏ chọn ngân hàng / ví
            </button>
          </div>
        )}
      </AnimatedModal>
    </div>
  );
}
