"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { classifyMessage } = require("../src/classify");

test("classifies a support request", () => {
  assert.equal(
    classifyMessage("I need help with an error on the contact page."),
    "support"
  );
});

test("classifies a career inquiry", () => {
  assert.equal(
    classifyMessage("I would like to discuss a job opportunity."),
    "career"
  );
});

test("classifies a project inquiry", () => {
  assert.equal(
    classifyMessage("Can you provide a quote for a website project?"),
    "project-inquiry"
  );
});

test("uses general when no category matches", () => {
  assert.equal(
    classifyMessage("I enjoyed looking through your portfolio."),
    "general"
  );
});

test("uses general for missing message content", () => {
  assert.equal(classifyMessage(null), "general");
});

