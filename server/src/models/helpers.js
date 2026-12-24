export const defaultSchemaOptions = {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform(_doc, ret) {
      ret.id = ret._id.toString();
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
};

export async function generateNextCode(Model, prefix, startAt = 101) {
  const existing = await Model.find({ code: new RegExp(`^${prefix}-\\d+$`) })
    .select('code')
    .lean();
  const nums = existing
    .map((doc) => {
      const m = String(doc.code || '').match(/(\d+)$/);
      return m ? Number(m[1]) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  const next = nums.length ? Math.max(...nums) + 1 : startAt;
  return `${prefix}-${String(next).padStart(3, '0')}`;
}
