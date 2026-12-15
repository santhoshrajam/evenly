const env = require('../config/env');
const { asyncHandler, badRequest, parseWith } = require('../utils/http');
const { z, objectId } = require('../utils/validators');
const { GroupMember } = require('../models');
const { requireMember } = require('../services/groupAccess');
const { readBill } = require('../services/aiBillService');
const { sniff } = require('../services/fileStorage');
const { scanReceipt } = require('../services/ocrService');

/** GET /api/ocr/status */
const status = asyncHandler(async (req, res) => {
  let available = env.ocr.provider !== 'none';
  if (env.ocr.provider === 'tesseract') {
    try {
      require.resolve('tesseract.js');
    } catch (e) {
      available = false;
    }
  }
  if (env.ocr.provider === 'google' && !env.ocr.googleVisionKey) available = false;
  res.json({ provider: env.ocr.provider, available, ai: env.ai.enabled });
});

/** POST /api/ocr/scan (multipart: receipt) → extracted fields for the user to review */
const scan = asyncHandler(async (req, res) => {
  if (!req.file) throw badRequest('Choose a photo of the bill');
  const kind = sniff(req.file.buffer, ['image/jpeg', 'image/png', 'application/pdf']);
  const result = await scanReceipt(req.file.buffer, kind.mime);
  res.json(result);
});

/**
 * POST /api/uploads/ai/bill (multipart: receipt?, data = { groupId, sentence? }) → items, tax and who had what.
 * Nothing is saved: the person reviews and edits the suggestion first.
 */
const aiBill = asyncHandler(async (req, res) => {
  const { groupId, sentence } = parseWith(z.object({ groupId: objectId, sentence: z.string().trim().max(400, 'Keep the note under 400 characters').default('') }), req.body);
  if (!req.file && sentence.length < 5) throw badRequest('Add a bill photo, or describe the bill in a sentence');
  const { group } = await requireMember(groupId, req.user._id);
  const kind = req.file ? sniff(req.file.buffer, ['image/jpeg', 'image/png']) : null;
  const rows = await GroupMember.find({ group: group._id, status: 'active' }).populate('user', 'name').lean();
  const me = String(req.user._id);
  const members = rows.filter((m) => m.user).map((m) => ({ id: String(m.user._id), name: m.user.name })).sort((a, b) => (b.id === me) - (a.id === me)); // "me" is person 1
  res.json(await readBill({ photo: req.file && req.file.buffer, mime: kind && kind.mime, sentence, members }));
});

module.exports = { status, scan, aiBill };
