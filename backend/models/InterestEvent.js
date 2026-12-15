const mongoose = require('mongoose');

/** Willingness-to-pay test: who was shown an offer and who tapped it. One row per person, group and offer. */
const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
    offer: { type: String, required: true, maxlength: 40 },
    seenAt: { type: Date },
    tappedAt: { type: Date },
  },
  { timestamps: true }
);
schema.index({ user: 1, group: 1, offer: 1 }, { unique: true });
module.exports = mongoose.model('InterestEvent', schema);
