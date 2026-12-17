import { z } from 'zod';
const text = z.string().trim().min(1).max(6000);
const id = z.uuid();
const optionalText = z.string().trim().max(6000).optional().default('');
export const passwordSchema = z.string().min(8, 'Parola en az 8 karakter olmalıdır.').max(128);
export const detailsSchema = z.object({
  level: optionalText,
  grade: text,
  subject: text,
  outcome: optionalText,
  difficulty: text,
  activity: optionalText,
  quantity: z.coerce.number().int().min(1).max(10000),
  size: optionalText,
  color: optionalText,
  accessibility: optionalText,
  needed_on: z
    .union([z.iso.date(), z.literal('')])
    .optional()
    .default(''),
  conditions: optionalText,
});
export const applicationSchema = z.object({
  school_id: id.optional(),
  school_name: text,
  province: text,
  district: text,
  level: text,
  code: z
    .string()
    .regex(/^[0-9]{6}$/)
    .optional()
    .or(z.literal('')),
  website: z.url().refine((s) => s.startsWith('https://'), 'HTTPS adresi girin'),
  email: z.email(),
  full_name: text,
  consent: z.literal(true),
});
const base = { request_id: id };
const draftDetails = z.record(z.string(), z.union([z.string().max(6000), z.number()]));
export const actionSchemas = {
  request: z.object({
    title: z.string().trim().min(5).max(200),
    details: draftDetails,
    school_id: id.optional(),
  }),
  save: z.object({ ...base, title: z.string().trim().min(5).max(200), details: draftDetails }),
  status: z.object({
    ...base,
    status: text,
    sets: z.coerce.number().int().positive().optional(),
    date: z.iso.date().optional(),
  }),
  assign: z.object({ ...base, assigned_to: id, brief: text }),
  comment: z.object({ ...base, content: text, internal: z.boolean().default(false) }),
  review: z.object({
    ...base,
    version_id: id.optional(),
    kind: z.enum(['safety', 'pilot']),
    content: text,
    checks: z
      .object({
        safe: z.boolean(),
        age: z.boolean(),
        dimensions: z.boolean(),
        function: z.boolean(),
      })
      .optional(),
  }),
  version: z.object({
    ...base,
    file_id: id,
    notes: text,
    print_settings: text,
    duration_minutes: z.coerce.number().int().min(1),
    filament_grams: z.coerce.number().positive(),
  }),
  publish: z.object({
    ...base,
    version_id: id,
    rights_confirmed: z.literal(true),
    license: z.enum(['CC BY 4.0', 'CC BY-SA 4.0', 'CC0 1.0']),
    assets: z.array(id).max(20).optional(),
    attribution: text,
    teacher_guide: text,
    student_task: text,
    rubric: text,
  }),
  revoke: z.object({ id }),
  unpublish: z.object({ id }),
  notify_read: z.object({ id }),
  approve_application: z.object({ id, status: z.enum(['approved', 'rejected']) }),
  school: z.object({
    code: z.string().regex(/^[0-9]{6}$/),
    name: text,
    level: text,
    province: text,
    district: text,
    source_url: z.url(),
  }),
  resolve_school: z.object({ id, school_id: id }),
};
