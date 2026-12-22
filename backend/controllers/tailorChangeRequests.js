const TailorProfile = require("../models/TailorProfile");

exports.requestProfileChange = async (req, res) => {
  try {
    const profile = await TailorProfile.findOne({ user: req.user._id });
    if (!profile) return res.status(404).json({ message: "Profile not found" });

    const { shopName, address, phone, shopNumber, houseDetails, reason, documentUrl, rates, addons } = req.body;

    const currentPending = profile.pendingFields?.toObject
      ? profile.pendingFields.toObject()
      : (profile.pendingFields || {});

    const hasPending = Object.values(currentPending).some(
      (v) => v !== undefined && v !== null && v !== "" && (!Array.isArray(v) || v.length > 0)
    );

    if (hasPending) {
      return res.status(400).json({ message: "You already have a pending change request under review." });
    }

    const nextPending = {};
    if (shopName) nextPending.shopName = shopName;
    if (address) nextPending.address = address;
    if (phone) nextPending.phone = phone;
    if (shopNumber) nextPending.shopNumber = shopNumber;
    if (houseDetails) nextPending.houseDetails = houseDetails;
    if (documentUrl) nextPending.documentUrl = documentUrl;
    if (reason) nextPending.reason = reason;
    if (rates !== undefined) nextPending.rates = rates;
    if (addons !== undefined) nextPending.addons = addons;

    if (Object.keys(nextPending).length > 0) {
      profile.pendingFields = nextPending;
      profile.adminFeedback = "";
      await profile.save();
      res.json({ message: "Change request submitted to admin successfully.", pendingFields: profile.pendingFields });
    } else {
      res.status(400).json({ message: "No valid fields provided to change." });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to submit change request." });
  }
};
