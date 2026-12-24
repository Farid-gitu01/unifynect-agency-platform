import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const USER_ROLES = ['Admin', 'Manager', 'Developer', 'Staff', 'Client'];

const userSchema = new mongoose.Schema(
  {
    code: { type: String, trim: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: 'Staff', index: true },
    designation: { type: String, trim: true, default: '' },
    avatarInitials: { type: String, trim: true, maxlength: 4, default: 'UN' },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null, index: true },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active', index: true },
    lastLoginAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

userSchema.methods.verifyPassword = function verifyPassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

export const User = mongoose.model('User', userSchema);
export { USER_ROLES };
