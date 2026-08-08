"use strict";

const LIMITS = Object.freeze({
  name: { min: 2, max: 80 },
  email: { max: 254 },
  subject: { min: 3, max: 120 },
  message: { min: 10, max: 2000 },
});

function normalizeString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function validateContact(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      isValid: false,
      errors: { body: "A valid request body is required." },
      value: null,
    };
  }

  const value = {
    name: normalizeString(input.name),
    email: normalizeString(input.email).toLowerCase(),
    subject: normalizeString(input.subject),
    message: normalizeString(input.message),
  };

  const errors = {};

  if (
    value.name.length < LIMITS.name.min ||
    value.name.length > LIMITS.name.max
  ) {
    errors.name = "Name must be between 2 and 80 characters.";
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (
    !emailPattern.test(value.email) ||
    value.email.length > LIMITS.email.max
  ) {
    errors.email = "Enter a valid email address.";
  }

  if (
    value.subject.length < LIMITS.subject.min ||
    value.subject.length > LIMITS.subject.max
  ) {
    errors.subject = "Subject must be between 3 and 120 characters.";
  }

  if (
    value.message.length < LIMITS.message.min ||
    value.message.length > LIMITS.message.max
  ) {
    errors.message = "Message must be between 10 and 2,000 characters.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}

module.exports = {
  LIMITS,
  validateContact,
};
