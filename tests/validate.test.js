"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { validateContact } = require("../src/validate");

const validContact = {
  name: "Jordan Smith",
  email: "Jordan@example.com",
  subject: "Website project",
  message: "I would like to discuss a new website project.",
};

test("accepts and normalizes a valid contact submission", () => {
  const result = validateContact(validContact);

  assert.equal(result.isValid, true);
  assert.deepEqual(result.errors, {});
  assert.equal(result.value.email, "jordan@example.com");
});

test("rejects a missing email address", () => {
  const result = validateContact({
    ...validContact,
    email: "",
  });

  assert.equal(result.isValid, false);
  assert.equal(result.errors.email, "Enter a valid email address.");
});

test("rejects a message that is too short", () => {
  const result = validateContact({
    ...validContact,
    message: "Short",
  });

  assert.equal(result.isValid, false);
  assert.equal(
    result.errors.message,
    "Message must be between 10 and 2,000 characters."
  );
});

test("rejects a request without a valid object body", () => {
  const result = validateContact(null);

  assert.equal(result.isValid, false);
  assert.equal(result.value, null);
  assert.equal(result.errors.body, "A valid request body is required.");
});
