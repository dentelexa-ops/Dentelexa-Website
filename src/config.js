/**
 * Site-wide links. Change these in one place, then rebuild and redeploy.
 *
 * APP_URL is where the Dentelexa app is hosted (the APP_URL in the app's .env),
 * e.g. 'https://app.yourdomain.com'. While it is empty, "Start free trial" buttons
 * scroll to the demo form and "Sign in" buttons are hidden.
 */
export const APP_URL = '';
export const SIGNUP_URL = APP_URL ? `${APP_URL}/signup` : '#contact';
export const LOGIN_URL = APP_URL ? `${APP_URL}/` : '';
export const CONTACT_EMAIL = 'dentelexa@gmail.com';
/** Sales WhatsApp number in international format without "+", e.g. 919876543210. Leave empty to hide the button. */
export const WHATSAPP_NUMBER = '919539043484';
