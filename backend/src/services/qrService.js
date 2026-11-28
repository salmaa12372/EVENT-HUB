const QRCode = require('qrcode');

// Returns a PNG data URL ("data:image/png;base64,...") encoding the ticket code.
exports.ticketQr = (ticketCode) =>
  QRCode.toDataURL(ticketCode, { width: 240, margin: 1 });
