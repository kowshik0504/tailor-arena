const Booking = require('../models/Booking');
const TailorProfile = require('../models/TailorProfile');

/**
 * Loads the tailor profile for userId, fetches the booking by bookingId,
 * and verifies that the tailor owns the booking. Writes the HTTP error
 * response and returns null on any failure.
 */
exports.loadTailorOwnedBooking = async (bookingId, userId, res, options = {}) => {
  const profile = await TailorProfile.findOne({ user: userId });
  if (!profile) {
    res.status(404).json({ message: 'Tailor profile not found' });
    return null;
  }

  let query = Booking.findById(bookingId);
  if (options.populate) {
    const populates = Array.isArray(options.populate) ? options.populate : [options.populate];
    for (const p of populates) {
      query = Array.isArray(p) ? query.populate(...p) : query.populate(p);
    }
  }

  const booking = await query;
  if (!booking) {
    res.status(404).json({ message: 'Booking not found' });
    return null;
  }

  const bookingTailorId = (booking.tailor?._id || booking.tailor)?.toString();
  if (bookingTailorId !== profile._id.toString()) {
    res.status(403).json({ message: options.unauthorizedMessage || 'Not authorized' });
    return null;
  }

  return { profile, booking };
};

/**
 * Verifies that user is either the booking's customer, the booking's tailor user,
 * or (when allowAdmin is true) an admin. Writes 403 and returns false otherwise.
 */
exports.ensureBookingParticipant = async (booking, user, res, options = {}) => {
  const { allowAdmin = true, unauthorizedMessage = 'Not authorized' } = options;

  if (allowAdmin && user?.role === 'admin') {
    return true;
  }

  const userId = (user?._id || user?.id)?.toString();
  if (!userId) {
    res.status(403).json({ message: unauthorizedMessage });
    return false;
  }

  const customerId = (booking.customer?._id || booking.customer)?.toString();
  if (customerId === userId) {
    return true;
  }

  let tailorUserId = (booking.tailor?.user?._id || booking.tailor?.user)?.toString();
  if (!tailorUserId && booking.tailor) {
    const tailorId = booking.tailor?._id || booking.tailor;
    const profile = await TailorProfile.findById(tailorId).select('user');
    tailorUserId = profile?.user?.toString();
  }

  if (tailorUserId === userId) {
    return true;
  }

  res.status(403).json({ message: unauthorizedMessage });
  return false;
};
