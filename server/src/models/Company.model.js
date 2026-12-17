import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    aliases: {
      type: [{ type: String, trim: true, maxlength: 120 }],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

companySchema.index({ isActive: 1, name: 1 });

const Company = mongoose.model('Company', companySchema);

export default Company;
