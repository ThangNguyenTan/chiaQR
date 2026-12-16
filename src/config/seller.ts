export interface SellerConfig {
  brandName: string;
  domain: string;
  bankBin: string;
  accountNumber: string;
  accountName: string;
  zaloLink: string;
  proPriceVnd: number;
  licenseSalt: string;
}

export const SELLER_CONFIG: SellerConfig = {
  brandName: 'ChiaQR',
  domain: 'chiaqr.vn',
  bankBin: '970422',
  accountNumber: '0901234567',
  accountName: 'CHIAQR PRO',
  zaloLink: 'https://zalo.me/0901234567',
  proPriceVnd: 49000,
  licenseSalt: 'CHIAQR-VN-2026-SALT-9F3A',
};
