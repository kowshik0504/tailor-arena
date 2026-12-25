const DEFAULT_SLOTS = [
  '9:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '11:00 AM - 12:00 PM',
  '2:00 PM - 3:00 PM',
  '3:00 PM - 4:00 PM',
  '4:00 PM - 5:00 PM',
  '5:00 PM - 6:00 PM',
];

const DEFAULT_COMMISSION_RATE = 0.07;
const DEFAULT_REGISTRATION_FEE = 199;
const INACTIVE_SLOT_STATUSES = ['cancelled', 'completed', 'handed_over'];

const escapeRegex = (str) =>
  str == null ? '' : String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = {
  DEFAULT_SLOTS,
  DEFAULT_COMMISSION_RATE,
  DEFAULT_REGISTRATION_FEE,
  INACTIVE_SLOT_STATUSES,
  escapeRegex,
};
