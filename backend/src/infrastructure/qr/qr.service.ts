import { Injectable } from '@nestjs/common';
import * as QRCode from 'qrcode';

export interface QrGenerateResult {
  /** Base64-encoded PNG data URL */
  dataUrl: string;
  /** Raw SVG string */
  svg: string;
}

@Injectable()
export class QrService {
  /**
   * Generate a QR code image from the given text payload.
   * Returns both a base64 data URL (for embedding in emails/API) and SVG.
   */
  async generate(payload: string): Promise<QrGenerateResult> {
    const [dataUrl, svg] = await Promise.all([
      QRCode.toDataURL(payload, {
        width: 300,
        margin: 2,
        color: { dark: '#000000', light: '#FFFFFF' },
        errorCorrectionLevel: 'M',
      }),
      QRCode.toString(payload, { type: 'svg', margin: 2 }),
    ]);
    return { dataUrl, svg };
  }
}
