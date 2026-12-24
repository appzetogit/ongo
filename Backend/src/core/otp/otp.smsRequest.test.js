import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOtpSmsUrl, toMsisdn } from './otp.smsRequest.js';

test('adds the country code once, including for numbers that start with 91', () => {
    assert.equal(toMsisdn('9876543210'), '919876543210');
    assert.equal(toMsisdn('+91 98765 43210'), '919876543210');
    assert.equal(toMsisdn('9123456789'), '919123456789');
    assert.equal(toMsisdn('919123456789'), '919123456789');
    assert.equal(toMsisdn('09876543210'), '919876543210');
});

test('sends the documented parameters and leaves out unset ones', () => {
    const config = {
        smsApiKey: 'test-key', smsSenderId: 'BGADPL', smsRoute: '5',
        smsDltTemplateId: '1077104580057767222', smsPeId: '1001164203633432409',
    };
    const url = buildOtpSmsUrl(config, '9876543210', 'Your OTP 123456. ok');
    assert.equal(url.origin + url.pathname, 'https://cloud.smsindiahub.in/api/mt/SendSMS');
    assert.deepEqual(Object.fromEntries(url.searchParams), {
        APIKey: 'test-key', senderid: 'BGADPL', channel: 'Trans', DCS: '0', flashsms: '0',
        number: '919876543210', text: 'Your OTP 123456. ok', route: '5',
        DLTTemplateId: '1077104580057767222', PEId: '1001164203633432409',
    });
    assert.equal(buildOtpSmsUrl({ ...config, smsPeId: undefined }, '9876543210', 'x').searchParams.has('PEId'), false);
});
