import mongoose from 'mongoose';

const gstPartySchema = new mongoose.Schema(
  {
    partyName: {
      type: String,
      required: [true, 'Party name is required'],
      trim: true,
      maxlength: [150, 'Party name cannot exceed 150 characters'],
    },
    gstNumber: {
      type: String,
      required: [true, 'GST number is required'],
      trim: true,
      uppercase: true,
      maxlength: [20, 'GST number cannot exceed 20 characters'],
    },
    address: {
      type: String,
      required: [true, 'Party address is required'],
      trim: true,
      maxlength: [500, 'Address cannot exceed 500 characters'],
    },
  },
  {
    timestamps: true,
  }
);

gstPartySchema.index({ partyName: 1 });
gstPartySchema.index({ gstNumber: 1 });

export const GstParty = mongoose.model('GstParty', gstPartySchema);
