import AppError from "../utils/AppError.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateRegister = (req, res, next) => {
  const body = req.body ?? {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  const errors = [];

  if (!name || name.length > 100) {
    errors.push({
      field: "name",
      message: "Name is required (max 100 characters)",
    });
  }
  if (!email || email.length > 255 || !EMAIL_REGEX.test(email)) {
    errors.push({ field: "email", message: "Email is invalid" });
  }
  // bcrypt only uses the first 72 bytes, so limit the input by byte length.
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    errors.push({
      field: "password",
      message: "Password must be 8-72 characters",
    });
  }

  if (errors.length > 0) {
    return next(new AppError("Validation failed", 400, errors));
  }

  req.body = { name, email, password };
  next();
};


export const validateLogin = (req, res, next) => {
  const body = req.body ?? {};
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  const errors = [];

  if (!email) {
    errors.push({ field: "email", message: "Email is required" });
  }
  if (!password) {
    errors.push({ field: "password", message: "Password is required" });
  }

  if (errors.length > 0) {
    return next(new AppError("Validation failed", 400, errors));
  }

  req.body = { email, password };
  next();
};


export const validateId = (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return next(
      new AppError("Invalid id", 400, [
        { field: "id", message: "Id must be a positive integer" },
      ]),
    );
  }
  req.params.id = id;
  next();
};

export const validateCategoryBody = (req, res, next) => {
  const body = req.body ?? {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const rawDescription = body.description;
  const errors = [];

  if (!name || name.length > 100) {
    errors.push({
      field: "name",
      message: !name
        ? "Category name is required"
        : "Category name must be at most 100 characters",
    });
  }

  let description = null;
  if (rawDescription !== undefined && rawDescription !== null) {
    if (
      typeof rawDescription !== "string" ||
      rawDescription.trim().length > 255
    ) {
      errors.push({
        field: "description",
        message: "Description must be at most 255 characters",
      });
    } else {
      description = rawDescription.trim() || null;
    }
  }

  if (errors.length > 0) {
    return next(new AppError("Validation failed", 400, errors));
  }

  // Keep only allowed fields: `code` and `is_deleted` from the client are ignored
  req.body = { name, description };
  next();
};

export const validateCategoryQuery = (req, res, next) => {
  const { is_deleted, page, limit } = req.query;
  const errors = [];

  if (is_deleted !== undefined && !["true", "false"].includes(is_deleted)) {
    errors.push({
      field: "is_deleted",
      message: "is_deleted must be true or false",
    });
  }

  if (page !== undefined) {
    const parsedPage = Number(page);
    if (!Number.isSafeInteger(parsedPage) || parsedPage < 1) {
      errors.push({
        field: "page",
        message: "page must be a positive integer",
      });
    }
  }

  if (limit !== undefined) {
    const parsedLimit = Number(limit);
    if (
      !Number.isSafeInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 100
    ) {
      errors.push({
        field: "limit",
        message: "limit must be an integer between 1 and 100",
      });
    }
  }

  if (errors.length > 0) {
    return next(new AppError("Validation failed", 400, errors));
  }

  next();
};