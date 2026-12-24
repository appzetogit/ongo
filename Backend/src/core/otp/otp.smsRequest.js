/**
 * Builds the SMS India Hub request for an OTP message.
 *
 * Uses the gateway's documented /api/mt/SendSMS endpoint. The older
 * /vendorsms/pushsms.aspx one rejected the approved Ongo template with
 * ErrorCode 006 while this one delivered the same text.
 */
const ENDPOINT = 'https://cloud.smsindiahub.in/api/mt/SendSMS';

/** 91-prefixed number. By length, because a 10-digit mobile can itself start with 91. */
export const toMsisdn = (phone) => {
    const digits = String(phone ?? '').replace(/\D/g, '');
    return digits.length > 10 && digits.startsWith('91') ? digits : `91${digits.slice(-10)}`;
};

export const buildOtpSmsUrl = (config, phone, message) => {
    const url = new URL(ENDPOINT);
    const params = {
        APIKey: config.smsApiKey,
        senderid: config.smsSenderId,
        channel: 'Trans',
        DCS: '0',
        flashsms: '0',
        number: toMsisdn(phone),
        text: message,
        route: config.smsRoute,
        DLTTemplateId: config.smsDltTemplateId,
        PEId: config.smsPeId,
    };
    for (const [name, value] of Object.entries(params)) {
        if (value) url.searchParams.set(name, value);
    }
    return url;
};
