import test from "node:test";
import assert from "node:assert/strict";
import {
  formatInr,
  formatDate,
  formatTime,
  formatRelativeTime,
  normalizeBookingStatus,
  getBookingStatusLabel,
  getBookingStatusTint,
} from "../../src/lib/format.ts";

test("formatInr formats Indian rupee amounts safely", () => {
  assert.equal(formatInr(1500), "₹1,500");
  assert.equal(formatInr("0"), "₹0");
  assert.equal(formatInr(null), "₹0");
  assert.equal(formatInr("not-a-number"), "₹0");
});

test("formatDate and formatTime handle empty and invalid values", () => {
  assert.equal(formatDate(null), "—");
  assert.equal(formatDate("invalid"), "—");
  assert.equal(formatTime(null), "Recently");
  assert.equal(formatTime("invalid", "N/A"), "N/A");
  assert.equal(typeof formatDate("2026-12-25T10:00:00Z"), "string");
});

test("formatRelativeTime returns human-readable relative labels", () => {
  assert.equal(formatRelativeTime(new Date(Date.now() - 10_000)), "Just now");
  assert.equal(formatRelativeTime(new Date(Date.now() - 5 * 60_000)), "5m ago");
  assert.equal(formatRelativeTime(new Date(Date.now() - 2 * 3600_000)), "2h ago");
  assert.equal(formatRelativeTime(new Date(Date.now() - 3 * 86400_000)), "3d ago");
});

test("booking status helpers normalize labels and tints consistently", () => {
  assert.equal(normalizeBookingStatus("  Confirmed "), "confirmed");
  assert.equal(normalizeBookingStatus(undefined), "pending");
  assert.equal(getBookingStatusLabel("confirmed"), "Accepted");
  assert.equal(getBookingStatusLabel("in-progress"), "In Stitching");
  assert.equal(getBookingStatusLabel("handed_over"), "Handed Over");
  assert.equal(getBookingStatusTint("cancelled").includes("rose"), true);
  assert.equal(getBookingStatusTint("unknown_state").includes("secondary"), true);
});
