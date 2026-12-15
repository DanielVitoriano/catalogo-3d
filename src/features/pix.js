import qrcode from 'qrcode-generator';
import { formatBRL, state } from './common.js';

const pixKey = 'b53c402f-b8ca-446c-8bf9-bfedaeead527';

function field(id, value) {
  return id + String(value.length).padStart(2, '0') + value;
}

// CRC-16/CCITT-FALSE do BR Code, incluindo o identificador e tamanho do CRC.
function checksum(payload) {
  let crc = 0xffff;
  for (const character of payload) {
    crc ^= character.charCodeAt(0) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
    }
  }
  return crc.toString(16).padStart(4, '0').toUpperCase();
}

function pixPayload(total) {
  const point = state.dealer;
  const account = field('00', 'br.gov.bcb.pix') + field('01', point ? point.chave : pixKey);
  const payload = [
    field('00', '01'),
    field('26', account),
    field('52', '0000'),
    field('53', '986'),
    field('54', total.toFixed(2)),
    field('58', 'BR'),
    field('59', point ? point.titular : 'CASCAVEL 3D MAKER'),
    field('60', point ? point.cidade : 'CASCAVEL'),
    field('62', field('05', '***')),
    '6304',
  ].join('');
  return payload + checksum(payload);
}

export function showPix(total) {
  document.getElementById('pix-recipient').textContent = state.dealer ? state.dealer.titular : 'Cascavel 3D Maker';
  const payload = pixPayload(total);
  const qr = qrcode(0, 'M');
  qr.addData(payload);
  qr.make();
  const dialog = document.getElementById('pix-dialog');
  const code = document.getElementById('pix-code');
  code.value = payload;
  code.hidden = true;
  dialog.dataset.amount = String(total);
  document.getElementById('pix-status').textContent = '';
  document.getElementById('pix-image').src = qr.createDataURL(8, 32);
  document.getElementById('pix-total').textContent = formatBRL(total);
  dialog.showModal();
}
