import mongoose from 'mongoose';

const appPreferenceSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'default',
    },
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
      maxlength: [150, 'Business name cannot exceed 150 characters'],
      default: 'Prime Rope',
    },
  },
  {
    timestamps: true,
  }
);

appPreferenceSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const AppPreference = mongoose.model(
  'AppPreference',
  appPreferenceSchema
);
