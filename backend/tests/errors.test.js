const test = require("node:test");
const assert = require("node:assert/strict");
const { AppError, ValidationError } = require("../app/errors");

test("ValidationError inherits from AppError", () => {
    const error = new ValidationError("Invalid input");
    assert.ok(error instanceof AppError);
});

test("ValidationError preserves the error message", () => {
    const error = new ValidationError("Invalid input");
    assert.equal(error.message, "Invalid input");
});
