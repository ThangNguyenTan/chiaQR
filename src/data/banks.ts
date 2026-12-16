import { stripVietnameseDiacritics } from '../lib/vietqr';

export interface BankInfo {
  bin: string;
  code: string;
  shortName: string;
  name: string;
  logo: string;
  brandColor: string;
  kind?: 'bank' | 'ewallet';
  popular?: boolean;
  aliases?: string;
}

export const VIETNAM_BANKS: BankInfo[] = [
  {
    bin: '970436',
    code: 'VCB',
    shortName: 'Vietcombank',
    name: 'Ngân hàng TMCP Ngoại thương Việt Nam',
    logo: 'https://cdn.vietqr.io/img/VCB.png',
    brandColor: '#006838',
    popular: true,
  },
  {
    bin: '970407',
    code: 'TCB',
    shortName: 'Techcombank',
    name: 'Ngân hàng TMCP Kỹ thương Việt Nam',
    logo: 'https://cdn.vietqr.io/img/TCB.png',
    brandColor: '#ed1c24',
    popular: true,
  },
  {
    bin: '970422',
    code: 'MB',
    shortName: 'MB Bank',
    name: 'Ngân hàng TMCP Quân đội',
    logo: 'https://cdn.vietqr.io/img/MB.png',
    brandColor: '#141ed2',
    popular: true,
    aliases: 'MBBank',
  },
  {
    bin: '970415',
    code: 'VTB',
    shortName: 'VietinBank',
    name: 'Ngân hàng TMCP Công thương Việt Nam',
    logo: 'https://cdn.vietqr.io/img/ICB.png',
    brandColor: '#0056a6',
    popular: true,
    aliases: 'ICB Vietin',
  },
  {
    bin: '970418',
    code: 'BIDV',
    shortName: 'BIDV',
    name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam',
    logo: 'https://cdn.vietqr.io/img/BIDV.png',
    brandColor: '#00529c',
    popular: true,
  },
  {
    bin: '970416',
    code: 'ACB',
    shortName: 'ACB',
    name: 'Ngân hàng TMCP Á Châu',
    logo: 'https://cdn.vietqr.io/img/ACB.png',
    brandColor: '#005baa',
    popular: true,
  },
  {
    bin: '970432',
    code: 'VPB',
    shortName: 'VPBank',
    name: 'Ngân hàng TMCP Việt Nam Thịnh Vượng',
    logo: 'https://cdn.vietqr.io/img/VPB.png',
    brandColor: '#00a859',
    popular: true,
  },
  {
    bin: '970423',
    code: 'TPB',
    shortName: 'TPBank',
    name: 'Ngân hàng TMCP Tiên Phong',
    logo: 'https://cdn.vietqr.io/img/TPB.png',
    brandColor: '#5c2d91',
    popular: true,
  },
  {
    bin: '971025',
    code: 'MOMO',
    shortName: 'MoMo',
    name: 'Ví điện tử MoMo (M_Service)',
    logo: 'https://cdn.vietqr.io/img/momo.png',
    brandColor: '#a50064',
    kind: 'ewallet',
    popular: true,
    aliases: 'Vi MoMo MService Vi dien tu',
  },
  {
    bin: '971101',
    code: 'ZALOPAY',
    shortName: 'ZaloPay',
    name: 'Ví điện tử ZaloPay',
    logo: 'https://cdn.vietqr.io/img/ZALOPAY.png',
    brandColor: '#0068ff',
    kind: 'ewallet',
    popular: true,
    aliases: 'Vi ZaloPay Zalo Pay Zion Vi dien tu',
  },
  {
    bin: '970405',
    code: 'VBA',
    shortName: 'Agribank',
    name: 'Ngân hàng Nông nghiệp và Phát triển Nông thôn',
    logo: 'https://cdn.vietqr.io/img/VBA.png',
    brandColor: '#9e1b32',
  },
  {
    bin: '970403',
    code: 'STB',
    shortName: 'Sacombank',
    name: 'Ngân hàng TMCP Sài Gòn Thương Tín',
    logo: 'https://cdn.vietqr.io/img/SACOMBANK.png',
    brandColor: '#004b93',
  },
  {
    bin: '970437',
    code: 'HDB',
    shortName: 'HDBank',
    name: 'Ngân hàng TMCP Phát triển TP.HCM',
    logo: 'https://cdn.vietqr.io/img/HDB.png',
    brandColor: '#be1e2d',
  },
  {
    bin: '970441',
    code: 'VIB',
    shortName: 'VIB',
    name: 'Ngân hàng TMCP Quốc tế Việt Nam',
    logo: 'https://cdn.vietqr.io/img/VIB.png',
    brandColor: '#0066b3',
  },
  {
    bin: '970443',
    code: 'SHB',
    shortName: 'SHB',
    name: 'Ngân hàng TMCP Sài Gòn Hà Nội',
    logo: 'https://cdn.vietqr.io/img/SHB.png',
    brandColor: '#f37021',
  },
  {
    bin: '970431',
    code: 'EIB',
    shortName: 'Eximbank',
    name: 'Ngân hàng TMCP Xuất Nhập khẩu Việt Nam',
    logo: 'https://cdn.vietqr.io/img/EIB.png',
    brandColor: '#0072bc',
  },
  {
    bin: '970426',
    code: 'MSB',
    shortName: 'MSB',
    name: 'Ngân hàng TMCP Hàng Hải Việt Nam',
    logo: 'https://cdn.vietqr.io/img/MSB.png',
    brandColor: '#f26522',
  },
  {
    bin: '970448',
    code: 'OCB',
    shortName: 'OCB',
    name: 'Ngân hàng TMCP Phương Đông',
    logo: 'https://cdn.vietqr.io/img/OCB.png',
    brandColor: '#008c44',
  },
  {
    bin: '970440',
    code: 'SEAB',
    shortName: 'SeABank',
    name: 'Ngân hàng TMCP Đông Nam Á',
    logo: 'https://cdn.vietqr.io/img/SEAB.png',
    brandColor: '#c8102e',
  },
  {
    bin: '970449',
    code: 'LPB',
    shortName: 'LPBank',
    name: 'Ngân hàng TMCP Lộc Phát Việt Nam',
    logo: 'https://cdn.vietqr.io/img/LPBANK.png',
    brandColor: '#f7941d',
  },
  {
    bin: '970428',
    code: 'NAB',
    shortName: 'Nam A Bank',
    name: 'Ngân hàng TMCP Nam Á',
    logo: 'https://cdn.vietqr.io/img/NAB.png',
    brandColor: '#005596',
  },
  {
    bin: '970414',
    code: 'OJB',
    shortName: 'OceanBank',
    name: 'Ngân hàng TMCP Đại Dương (MBV)',
    logo: 'https://cdn.vietqr.io/img/MBV.png',
    brandColor: '#0071bb',
    aliases: 'MBV',
  },
  {
    bin: '970406',
    code: 'DAB',
    shortName: 'DongA Bank',
    name: 'Ngân hàng TMCP Đông Á (Vikki)',
    logo: 'https://cdn.vietqr.io/img/DOB.png',
    brandColor: '#004f9f',
    aliases: 'Vikki DOB',
  },
  {
    bin: '970429',
    code: 'SCB',
    shortName: 'SCB',
    name: 'Ngân hàng TMCP Sài Gòn',
    logo: 'https://cdn.vietqr.io/img/SCB.png',
    brandColor: '#005a9e',
  },
  {
    bin: '970425',
    code: 'ABB',
    shortName: 'ABBANK',
    name: 'Ngân hàng TMCP An Bình',
    logo: 'https://cdn.vietqr.io/img/ABB.png',
    brandColor: '#008c99',
  },
  {
    bin: '970409',
    code: 'BAB',
    shortName: 'Bac A Bank',
    name: 'Ngân hàng TMCP Bắc Á',
    logo: 'https://cdn.vietqr.io/img/BAB.png',
    brandColor: '#fdb913',
  },
  {
    bin: '970438',
    code: 'BVB',
    shortName: 'BVBank',
    name: 'Ngân hàng TMCP Bản Việt (BaoViet)',
    logo: 'https://cdn.vietqr.io/img/BVB.png',
    brandColor: '#0072bc',
  },
  {
    bin: '970454',
    code: 'VCCB',
    shortName: 'VietCapital',
    name: 'Ngân hàng TMCP Bản Việt (BVBank Timo)',
    logo: 'https://cdn.vietqr.io/img/VCCB.png',
    brandColor: '#6d2c91',
    aliases: 'Timo',
  },
  {
    bin: '970424',
    code: 'SHBVN',
    shortName: 'Shinhan Bank',
    name: 'Ngân hàng TNHH MTV Shinhan Việt Nam',
    logo: 'https://cdn.vietqr.io/img/SHBVN.png',
    brandColor: '#0046ff',
  },
];

export function findBankByBin(bin?: string): BankInfo | undefined {
  if (!bin) return undefined;
  return VIETNAM_BANKS.find((b) => b.bin === bin);
}

export function isEwalletBin(bin?: string): boolean {
  return findBankByBin(bin)?.kind === 'ewallet';
}

export function searchBanks(query: string): BankInfo[] {
  const normalized = stripVietnameseDiacritics(query).toLowerCase().trim();
  if (!normalized) return VIETNAM_BANKS;
  return VIETNAM_BANKS.filter((bank) => {
    const haystack = stripVietnameseDiacritics(
      `${bank.code} ${bank.shortName} ${bank.name} ${bank.bin} ${bank.aliases ?? ''}`,
    ).toLowerCase();
    return haystack.includes(normalized);
  });
}
