import { generateNextCode } from '../models/helpers.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, parsePaginationAndSort } from '../utils/pagination.js';

export function createCrudController({
  Model,
  codePrefix,
  codeStart = 101,
  entityName = 'Record',
  searchFields = [],
  filterFields = [],
  allowedSortFields = ['createdAt', 'code'],
  defaultSort = '-createdAt',
  beforeSave = null,
  afterDelete = null,
}) {
  return {
    list: asyncHandler(async (req, res) => {
      const filter = {};
      filterFields.forEach((field) => {
        if (req.query[field] && req.query[field] !== 'All') {
          filter[field] = req.query[field];
        }
      });

      if (req.query.q && searchFields.length) {
        const regex = new RegExp(escapeRegex(req.query.q), 'i');
        filter.$or = searchFields.map((field) => ({ [field]: regex }));
      }

      const { hasPagination, page, limit, skip, sort } = parsePaginationAndSort(
        req.query,
        allowedSortFields,
        defaultSort
      );

      if (hasPagination) {
        const [items, total] = await Promise.all([
          Model.find(filter).sort(sort).skip(skip).limit(limit),
          Model.countDocuments(filter),
        ]);
        return res.status(200).json({
          success: true,
          data: items.map((doc) => doc.toJSON()),
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
          },
        });
      }

      const items = await Model.find(filter).sort(sort);
      return res.status(200).json({
        success: true,
        data: items.map((doc) => doc.toJSON()),
      });
    }),

    getById: asyncHandler(async (req, res) => {
      const doc = await Model.findById(req.params.id);
      if (!doc) {
        throw new AppError(`${entityName} not found.`, 404, 'NOT_FOUND');
      }
      res.status(200).json({ success: true, data: doc.toJSON() });
    }),

    create: asyncHandler(async (req, res) => {
      let payload = { ...req.body };
      if (beforeSave) {
        payload = await beforeSave(payload, req, null);
      }
      if (codePrefix && !payload.code) {
        payload.code = await generateNextCode(Model, codePrefix, codeStart);
      }
      const created = await Model.create(payload);
      res.status(201).json({ success: true, data: created.toJSON() });
    }),

    update: asyncHandler(async (req, res) => {
      const existing = await Model.findById(req.params.id);
      if (!existing) {
        throw new AppError(`${entityName} not found.`, 404, 'NOT_FOUND');
      }
      let payload = { ...req.body };
      if (beforeSave) {
        payload = await beforeSave(payload, req, existing);
      }
      Object.assign(existing, payload);
      await existing.save();
      res.status(200).json({ success: true, data: existing.toJSON() });
    }),

    remove: asyncHandler(async (req, res) => {
      const existing = await Model.findById(req.params.id);
      if (!existing) {
        throw new AppError(`${entityName} not found.`, 404, 'NOT_FOUND');
      }
      if (afterDelete) {
        await afterDelete(existing, req);
      }
      await existing.deleteOne();
      res.status(200).json({ success: true, data: { deletedId: req.params.id } });
    }),
  };
}
