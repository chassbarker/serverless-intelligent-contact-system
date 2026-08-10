"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { createHandler } = require("../src/app");

const validBody = {
  name: "Jordan Smith",
  email: "Jordan@example.com",
  subject: "Website project",
  message: "I would like a quote for a website project.",
};

function createEvent(body = validBody, method = "POST") {
  return {
    requestContext: {
      http: {
        method,
      },
    },
    body: JSON.stringify(body),
    isBase64Encoded: false,
  };
}

function createLogger() {
  return {
    info() {},
    error() {},
  };
}

test("stores and returns a valid contact submission", async () => {
  const commands = [];

  const client = {
    async send(command) {
      commands.push(command);
      return {};
    },
  };

  const handler = createHandler({
    client,
    tableName: "ContactMessages",
    logger: createLogger(),
  });

  const response = await handler(createEvent());
  const responseBody = JSON.parse(response.body);

  assert.equal(response.statusCode, 201);
  assert.equal(responseBody.success, true);
  assert.equal(responseBody.category, "project-inquiry");
  assert.equal(commands.length, 1);
  assert.equal(commands[0].input.TableName, "ContactMessages");
  assert.equal(commands[0].input.Item.email, "jordan@example.com");
  assert.equal(commands[0].input.Item.status, "new");
  assert.equal(
    commands[0].input.ConditionExpression,
    "attribute_not_exists(messageId)"
  );
});

test("rejects malformed JSON without writing to DynamoDB", async () => {
  let sendWasCalled = false;

  const handler = createHandler({
    client: {
      async send() {
        sendWasCalled = true;
      },
    },
    tableName: "ContactMessages",
    logger: createLogger(),
  });

  const response = await handler({
    requestContext: { http: { method: "POST" } },
    body: "{invalid-json",
  });

  assert.equal(response.statusCode, 400);
  assert.equal(sendWasCalled, false);
});

test("rejects invalid fields without writing to DynamoDB", async () => {
  let sendWasCalled = false;

  const handler = createHandler({
    client: {
      async send() {
        sendWasCalled = true;
      },
    },
    tableName: "ContactMessages",
    logger: createLogger(),
  });

  const response = await handler(
    createEvent({
      ...validBody,
      email: "not-an-email",
    })
  );

  assert.equal(response.statusCode, 400);
  assert.equal(sendWasCalled, false);
});

test("rejects unsupported HTTP methods", async () => {
  const handler = createHandler({
    tableName: "ContactMessages",
    logger: createLogger(),
  });

  const response = await handler(createEvent(validBody, "GET"));

  assert.equal(response.statusCode, 405);
});

test("returns a safe error when DynamoDB fails", async () => {
  const handler = createHandler({
    client: {
      async send() {
        const error = new Error("Internal database details");
        error.name = "DatabaseFailure";
        throw error;
      },
    },
    tableName: "ContactMessages",
    logger: createLogger(),
  });

  const response = await handler(createEvent());
  const responseBody = JSON.parse(response.body);

  assert.equal(response.statusCode, 500);
  assert.equal(responseBody.success, false);
  assert.equal(
    responseBody.message,
    "The message could not be submitted."
  );
  assert.equal(response.body.includes("Internal database details"), false);
});
