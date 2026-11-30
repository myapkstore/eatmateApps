import QRCode from 'qrcode';
/** QR code picture (data URL) for a link. */
export const qrDataUrl = (text: string) => QRCode.toDataURL(text, { margin: 1, width: 480, errorCorrectionLevel: 'M' });
