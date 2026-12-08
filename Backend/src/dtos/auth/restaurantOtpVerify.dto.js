import { z } from 'zod';
import { ValidationError } from '../../core/auth/errors.js';
import { normalizePlatform } from '../../utils/platform.js';

const schema = z.object({
    phone: z
        .string()
        .min(8, 'Phone must be at least 8 digits')
        .max(15, 'Phone must be at most 15 digits'),
    otp: z
        .string()
        .min(4, 'OTP must be 4-6 digits')
        .max(6, 'OTP must be 4-6 digits'),
    fcmToken: z.string().optional().nullable(),
    // Ongo Vendor runs a restaurant and a store side by side; it asks for both
    // sessions from the one OTP. Older apps never send it and get the old shape.
    includeLinked: z.boolean().optional().default(false),
    platform: z.preprocess(
        (value) => normalizePlatform(value, { allowUndefined: true }),
        z.enum(['web', 'mobile']).optional().default('web')
    )
});

export const validateRestaurantOtpVerifyDto = (body) => {
    const result = schema.safeParse(body);
    if (!result.success) {
        throw new ValidationError(result.error.errors[0].message);
    }
    return result.data;
};
