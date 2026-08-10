"use strict";

const API_ENDPOINT =
  "https://1m0bc1il38.execute-api.us-east-1.amazonaws.com/dev/contact";

const form = document.querySelector("#contact-form");
const submitButton = document.querySelector("#submit-button");
const buttonLabel = submitButton.querySelector(".button-label");
const formStatus = document.querySelector("#form-status");
const messageInput = document.querySelector("#message");
const messageCount = document.querySelector("#message-count");

const fields = {
  name: {
    input: document.querySelector("#name"),
    error: document.querySelector("#name-error"),
  },
  email: {
    input: document.querySelector("#email"),
    error: document.querySelector("#email-error"),
  },
  subject: {
    input: document.querySelector("#subject"),
    error: document.querySelector("#subject-error"),
  },
  message: {
    input: messageInput,
    error: document.querySelector("#message-error"),
  },
};

function setFieldError(fieldName, message = "") {
  const field = fields[fieldName];

  if (!field) {
    return;
  }

  field.error.textContent = message;

  if (message) {
    field.input.setAttribute("aria-invalid", "true");
    field.input.setAttribute("aria-describedby", `${fieldName}-error`);
  } else {
    field.input.removeAttribute("aria-invalid");
    field.input.removeAttribute("aria-describedby");
  }
}

function clearErrors() {
  Object.keys(fields).forEach((fieldName) => {
    setFieldError(fieldName);
  });
}

function showStatus(message, type) {
  formStatus.textContent = message;
  formStatus.className = `form-status is-visible is-${type}`;
  formStatus.focus();
}

function clearStatus() {
  formStatus.textContent = "";
  formStatus.className = "form-status";
}

function getFormValues() {
  return {
    name: fields.name.input.value.trim(),
    email: fields.email.input.value.trim().toLowerCase(),
    subject: fields.subject.input.value.trim(),
    message: fields.message.input.value.trim(),
  };
}

function validateForm(values) {
  const errors = {};
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (values.name.length < 2 || values.name.length > 80) {
    errors.name = "Name must be between 2 and 80 characters.";
  }

  if (
    !emailPattern.test(values.email) ||
    values.email.length > 254
  ) {
    errors.email = "Enter a valid email address.";
  }

  if (values.subject.length < 3 || values.subject.length > 120) {
    errors.subject = "Subject must be between 3 and 120 characters.";
  }

  if (values.message.length < 10 || values.message.length > 2000) {
    errors.message = "Message must be between 10 and 2,000 characters.";
  }

  return errors;
}

function displayErrors(errors) {
  Object.entries(errors).forEach(([fieldName, message]) => {
    setFieldError(fieldName, message);
  });

  const firstInvalidField = Object.keys(errors)[0];

  if (firstInvalidField && fields[firstInvalidField]) {
    fields[firstInvalidField].input.focus();
  }
}

function setSubmitting(isSubmitting) {
  submitButton.disabled = isSubmitting;
  buttonLabel.textContent = isSubmitting
    ? "Sending..."
    : "Send message";
}

function isApiConfigured() {
  return (
    API_ENDPOINT.startsWith("https://") &&
    !API_ENDPOINT.includes("REPLACE_WITH")
  );
}

messageInput.addEventListener("input", () => {
  messageCount.textContent = String(messageInput.value.length);

  if (messageInput.getAttribute("aria-invalid") === "true") {
    setFieldError("message");
  }
});

Object.entries(fields).forEach(([fieldName, field]) => {
  field.input.addEventListener("input", () => {
    if (field.input.getAttribute("aria-invalid") === "true") {
      setFieldError(fieldName);
    }
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  clearErrors();
  clearStatus();

  const values = getFormValues();
  const errors = validateForm(values);

  if (Object.keys(errors).length > 0) {
    displayErrors(errors);
    showStatus("Please correct the highlighted fields.", "error");
    return;
  }

  if (!isApiConfigured()) {
    showStatus(
      "The AWS API endpoint has not been configured yet.",
      "error"
    );
    return;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 10000);

  setSubmitting(true);

  try {
    const response = await fetch(API_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(values),
      signal: controller.signal,
    });

    const responseBody = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (
        responseBody.errors &&
        typeof responseBody.errors === "object"
      ) {
        displayErrors(responseBody.errors);
      }

      throw new Error(
        responseBody.message || "The message could not be submitted."
      );
    }

    form.reset();
    messageCount.textContent = "0";

    showStatus(
      responseBody.message || "Your message was submitted successfully.",
      "success"
    );
  } catch (error) {
    const message =
      error.name === "AbortError"
        ? "The request timed out. Please try again."
        : error.message || "The message could not be submitted.";

    showStatus(message, "error");
  } finally {
    window.clearTimeout(timeoutId);
    setSubmitting(false);
  }
});
