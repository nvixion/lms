const { z } = require('zod');

const VALID_TRACK_CODES = ['UI_UX', 'FRONTEND', 'BACKEND'];

const createTrackSchema = {
  body: z.object({
    code: z.enum(VALID_TRACK_CODES, {
      invalid_type_error: `Invalid track code. Allowed codes are: ${VALID_TRACK_CODES.join(', ')}`,
    }).optional(),
    name: z.enum(VALID_TRACK_CODES, {
      invalid_type_error: `Invalid track name. Allowed names are: ${VALID_TRACK_CODES.join(', ')}`,
    }).optional(),
    description: z.string().trim().optional().nullable(),
    isActive: z.boolean().optional().default(true),
  }).refine((data) => data.code || data.name, {
    message: 'Either track code or name is required (UI_UX, FRONTEND, BACKEND).',
    path: ['name'],
  }),
};

const updateTrackSchema = {
  params: z.object({
    id: z.string().min(1, 'Track ID or code is required'),
  }),
  body: z.object({
    name: z.enum(VALID_TRACK_CODES).optional(),
    description: z.string().trim().optional().nullable(),
    isActive: z.boolean().optional(),
  }),
};

const getTrackByIdSchema = {
  params: z.object({
    id: z.string().min(1, 'Track ID or code is required'),
  }),
};

const deleteTrackSchema = {
  params: z.object({
    id: z.string().min(1, 'Track ID or code is required'),
  }),
};

const listTracksSchema = {
  query: z.object({
    isActive: z.enum(['true', 'false']).optional(),
  }),
};

module.exports = {
  VALID_TRACK_CODES,
  createTrackSchema,
  updateTrackSchema,
  getTrackByIdSchema,
  deleteTrackSchema,
  listTracksSchema,
};
