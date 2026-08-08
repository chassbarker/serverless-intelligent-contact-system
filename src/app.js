"use strict";

const { randomUUID } = require("node:crypto");
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  PutCommand,
} = require("@aws-sdk/lib-dynamodb");

const { validateContact } = require("./validate");
const { classifyMessage } = require("./classify");

const baseClient = new DynamoDBClient({});
const documentClient = DynamoDBDocumentClient.from(baseClient);

function createResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  };
}

function getRequestMethod(event) {
  return event?.requestContext?.http?.method || event?.httpMethod || "";
}

function parseRequestBody(event) {
  if (!event || typeof event.body !== "string") {
    throw new SyntaxError("Request body must be a JSON string.");
  }

  const body = event.isBase64Encoded
    ? Buffer.from(event.body, "base64").toString("utf8")
    : event.body;

  return JSON.parse(body);
}

function createHandler({
  client = documentClient,
  tableName = process.env.TABLE_NAME,
  logger = console,
} = {}) {
  return async function handler(event) {
    if (getRequestMethod(event) !== "POST") {
      return createResponse(405, {
        success: false,
        message: "Method not allowed.",
      });
    }

    let requestBody;

    try {
      requestBody = parseRequestBody(event);
    } catch {
      return createResponse(400, {
        success: false,
        message: "A valid JSON request body is required.",
      });
    }

    const validation = validateContact(requestBody);

    if (!validation.isValid) {
      return createResponse(400, {
        success: false,
        message: "Please check the submitted fields.",
        errors: validation.errors,
      });
    }

    if (!tableName) {
      logger.error(
        JSON.stringify({
          level: "ERROR",
          event: "configuration_error",
        })
      );

      return createResponse(500, {
        success: false,
        message: "The message could not be submitted.",
      });
    }

    const messageId = randomUUID();
    const createdAt = new Date().toISOString();
    const category = classifyMessage(validation.value.message);

    const item = {
      messageId,
      createdAt,
      ...validation.value,
      category,
      status: "new",
    };

    try {
      await client.send(
        new PutCommand({
          TableName: tableName,
          Item: item,
          ConditionExpression: "attribute_not_exists(messageId)",
        })
      );

      logger.info(
        JSON.stringify({
          level: "INFO",
          event: "contact_created",
          messageId,
          category,
        })
      );

      return createResponse(201, {
        success: true,
        message: "Your message was submitted successfully.",
        category,
      });
    } catch (error) {
      logger.error(
        JSON.stringify({
          level: "ERROR",
          event: "contact_create_failed",
          errorName: error?.name || "UnknownError",
        })
      );

      return createResponse(500, {
        success: false,
        message: "The message could not be submitted.",
      });
    }
  };
}

const handler = createHandler();

module.exports = {
  createHandler,
  createResponse,
  getRequestMethod,
  parseRequestBody,
  handler,
};
